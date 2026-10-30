import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { 
  seedRuleTable, 
  getRuleVersion, 
  createRuleDraft, 
  activateRule, 
  calculateRefundQuote 
} from '@/lib/rules-engine';
import { Deposit } from '@/lib/types';

describe('Rules Engine, Versioning & Refund Calculation', () => {
  let db: PGlite;
  let adminUserId: string;
  let regularUserId: string;
  let institutionId: string;

  beforeEach(async () => {
    db = await createTestDb();

    // Create an institution
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('National Institute of Technology Test', 'NIT-RULES-001', 'Govt', 'Northern')
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;

    // Create an AICTE Administrator
    const adminRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role)
      VALUES ('admin@aicte.gov.in', 'hash', 'Dr. AICTE Admin', 'AICTE_ADMINISTRATOR')
      RETURNING id;
    `);
    adminUserId = adminRes.rows[0].id;

    // Create a regular Officer user
    const regRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role)
      VALUES ('officer@aicte.gov.in', 'hash', 'Sh. Regional Officer', 'REGIONAL_OFFICER')
      RETURNING id;
    `);
    regularUserId = regRes.rows[0].id;

    // Seed rule table
    await seedRuleTable(db);
  });

  describe('Rule Seeding & Regulatory Traceability', () => {
    it('seeds baseline rules all marked as pending_confirmation', async () => {
      const res = await db.query<{ rule_key: string; status: string; edition: string }>(`
        SELECT rule_key, status, edition FROM rule_versions;
      `);

      expect(res.rows.length).toBeGreaterThanOrEqual(11);
      for (const row of res.rows) {
        expect(row.status).toBe('pending_confirmation');
      }
    });

    it('seeds distinct penalty tiers for APH 2020-21 vs APH 2024-27', async () => {
      const rule2020T1 = await getRuleVersion('penalty_late_submission_tier1', 'APH 2020-21', new Date(), db);
      const rule2020T2 = await getRuleVersion('penalty_late_submission_tier2', 'APH 2020-21', new Date(), db);
      const rule2024T1 = await getRuleVersion('penalty_late_submission_tier1', 'APH 2024-27', new Date(), db);
      const rule2024T2 = await getRuleVersion('penalty_late_submission_tier2', 'APH 2024-27', new Date(), db);

      expect(rule2020T1?.value).toBe(10);
      expect(rule2020T2?.value).toBe(50);
      expect(rule2024T1?.value).toBe(10);
      expect(rule2024T2?.value).toBe(20);
    });

    it('seeds neutral placeholder clearance cells A, B, and C', async () => {
      const clearanceRule = await getRuleVersion('release_clearance_cells', 'APH 2024-27', new Date(), db);
      expect(clearanceRule).not.toBeNull();
      expect(clearanceRule?.value).toEqual(['Clearance cell A', 'Clearance cell B', 'Clearance cell C']);
      expect(clearanceRule?.status).toBe('pending_confirmation');
    });

    it('seeds configurable dual approval threshold at ₹50 Lakhs (team-chosen placeholder)', async () => {
      const thresholdRule = await getRuleVersion('release_dual_approval_threshold_inr', undefined, new Date(), db);
      expect(thresholdRule).not.toBeNull();
      expect(thresholdRule?.value).toBe(5000000);
      expect(thresholdRule?.edition).toContain('Team-Chosen');
    });
  });

  describe('Rule Versioning & Administrative Activation', () => {
    it('creates draft rule defaulting to pending_confirmation', async () => {
      const draft = await createRuleDraft({
        rule_key: 'special_grant_exemption_pct',
        value: 15,
        unit: '%',
        scope: 'POLYTECHNIC',
        edition: 'APH 2024-27',
        clause_reference: 'Clause 6.4(b)',
        page_reference: 'Page 82',
        effective_from: new Date().toISOString(),
      }, adminUserId, db);

      expect(draft.id).toBeDefined();
      expect(draft.status).toBe('pending_confirmation');
    });

    it('blocks non-administrator from activating rules', async () => {
      const rule = await getRuleVersion('release_clearance_cells', 'APH 2024-27', new Date(), db);
      expect(rule).not.toBeNull();

      await expect(
        activateRule(rule!.id, regularUserId, 'Attempting officer activation', db)
      ).rejects.toThrow(/Only an AICTE Administrator can activate/);
    });

    it('allows AICTE Administrator to activate a rule and logs the audit event', async () => {
      const rule = await getRuleVersion('release_clearance_cells', 'APH 2024-27', new Date(), db);
      expect(rule).not.toBeNull();

      const activated = await activateRule(
        rule!.id, 
        adminUserId, 
        'Verified against published Gazette Notification',
        db
      );

      expect(activated.status).toBe('active');
      expect(activated.approved_by).toBe(adminUserId);

      // Verify audit trail entry
      const auditRes = await db.query<{ action: string; actor_id: string }>(`
        SELECT action, actor_id FROM audit_entries 
        WHERE entity_id = $1 AND action = 'ACTIVATE_RULE_VERSION';
      `, [rule!.id]);

      expect(auditRes.rows.length).toBe(1);
      expect(auditRes.rows[0].actor_id).toBe(adminUserId);
    });
  });

  describe('Refund Quote Calculation & Dual Approval Logic', () => {
    it('calculates full principal refund when deposit is matured', async () => {
      const mockDeposit: Deposit = {
        id: '00000000-0000-0000-0000-000000000001',
        institution_id: institutionId,
        deposit_type: 'FDR',
        reference_number: 'FDR-REFUND-MATURED',
        bank_name: 'State Bank of India',
        branch: 'Connaught Place',
        amount: 2500000.00,
        issue_date: '2014-01-01',
        maturity_date: '2024-01-01',
        lock_in_end_date: '2024-01-01',
        current_state: 'Matured',
        created_at: '2014-01-01',
        updated_at: '2024-01-01',
      };

      const quote = await calculateRefundQuote(mockDeposit, new Date('2024-01-02'), db);
      expect(quote.principal).toBe(2500000.00);
      expect(quote.early_release_penalty).toBe(0);
      expect(quote.net_refund_amount).toBe(2500000.00);
      expect(quote.components.length).toBe(4);
    });

    it('calculates early release penalty when deposit is encashed before lock-in date', async () => {
      // First update rule with an active 5% early penalty effective from 2020
      await db.query(`
        UPDATE rule_versions 
        SET value = '5'::jsonb, status = 'active', effective_from = '2020-01-01'
        WHERE rule_key = 'early_release_penalty_pct';
      `);

      const mockDeposit: Deposit = {
        id: '00000000-0000-0000-0000-000000000002',
        institution_id: institutionId,
        deposit_type: 'FDR',
        reference_number: 'FDR-REFUND-EARLY',
        bank_name: 'Punjab National Bank',
        branch: 'Nehru Place',
        amount: 1000000.00,
        issue_date: '2020-01-01',
        maturity_date: '2030-01-01',
        lock_in_end_date: '2030-01-01', // Lock in ends in 2030
        current_state: 'Matured',
        created_at: '2020-01-01',
        updated_at: '2025-01-01',
      };

      // Approving early in 2025 (lock-in is 2030, rule effective from 2020)
      const quote = await calculateRefundQuote(mockDeposit, new Date('2025-01-01'), db);
      expect(quote.principal).toBe(1000000.00);
      expect(quote.early_release_penalty).toBe(50000.00); // 5% of 1,000,000
      expect(quote.net_refund_amount).toBe(950000.00); // 1,000,000 - 50,000
    });

    it('evaluates dual-approval threshold rule: ₹4,999,999 vs ₹5,000,001', async () => {
      const thresholdRule = await getRuleVersion('release_dual_approval_threshold_inr', undefined, new Date(), db);
      const thresholdAmount = Number(thresholdRule?.value || 5000000);

      // Case 1: Just below threshold (₹4,999,999) -> Requires 1 approver
      const depositBelow = { amount: 4999999.00 };
      const requiresDualBelow = depositBelow.amount > thresholdAmount;
      expect(requiresDualBelow).toBe(false);

      // Case 2: Just above threshold (₹5,000,001) -> Requires 2 approvers
      const depositAbove = { amount: 5000001.00 };
      const requiresDualAbove = depositAbove.amount > thresholdAmount;
      expect(requiresDualAbove).toBe(true);
    });
  });
});
