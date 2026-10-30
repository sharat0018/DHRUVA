import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { seedRuleTable } from '@/lib/rules-engine';
import { 
  runDailyCheck, 
  processPendingAlerts, 
  MockAlertTransport 
} from '@/lib/alerts-service';
import { 
  initiateRenewal, 
  completeRenewalVerification 
} from '@/lib/deposit-service';
import { storeDocument } from '@/lib/storage';

describe('End-to-End Scenarios PS-2, PS-3, PS-4 (e2e-scenarios / M4 Gate)', () => {
  let db: PGlite;
  let institutionId: string;
  let institutionUserId: string;
  let verificationOfficerId: string;

  beforeEach(async () => {
    db = await createTestDb();
    await seedRuleTable(db);

    // Create Institution
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region, is_synthetic)
      VALUES ('Malaviya National Institute of Technology (SYNTHETIC)', 'MNIT-SYN-001', 'Govt', 'Northern', true)
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;

    // Create Institution User
    const userRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, institution_id, is_synthetic)
      VALUES ('registrar@mnit.ac.in', 'hash', 'Registrar MNIT', 'INSTITUTION_USER', $1, true)
      RETURNING id;
    `, [institutionId]);
    institutionUserId = userRes.rows[0].id;

    // Create Verification Officer
    const officerRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('verifier.north@aicte.gov.in', 'hash', 'Officer North', 'VERIFICATION_OFFICER', true)
      RETURNING id;
    `);
    verificationOfficerId = officerRes.rows[0].id;
  });

  describe('Scenario PS-2: Validity Tracking with Tiered Reminder Windows', () => {
    it('Active deposit inside 60-day window becomes Expiring and generates 60d alert; Day 30 generates 30d alert', async () => {
      // Maturity date: 2024-06-30
      const depRes = await db.query<{ id: string }>(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state, is_synthetic
        ) VALUES (
          $1, 'FDR', 'FDR-PS2-VALIDITY-001', 'State Bank of India', 'Jaipur Central',
          1500000.00, '2014-06-30', '2024-06-30', '2024-06-30', 'Active', true
        ) RETURNING id;
      `, [institutionId]);
      const depositId = depRes.rows[0].id;

      // Date 1: 2024-05-10 (51 days before maturity -> inside 60-day window)
      const dateDay51 = new Date('2024-05-10');
      const check1 = await runDailyCheck({ today: dateDay51 }, db);

      expect(check1.transitionsToExpiring).toContain(depositId);
      expect(check1.alertsCreated).toBe(1);

      // Verify deposit is now Expiring
      const state1 = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
      expect(state1.rows[0].current_state).toBe('Expiring');

      // Verify 60d alert exists
      const alert60 = await db.query<{ alert_type: string }>(`
        SELECT alert_type FROM alerts WHERE deposit_id = $1 AND alert_type = 'EXPIRING_REMINDER_60';
      `, [depositId]);
      expect(alert60.rows.length).toBe(1);

      // Date 2: Advance to 2024-06-10 (20 days before maturity -> inside 30-day window)
      const dateDay20 = new Date('2024-06-10');
      const check2 = await runDailyCheck({ today: dateDay20 }, db);

      expect(check2.alertsCreated).toBe(1);

      // Verify 30d alert generated without duplicating 60d alert
      const allAlerts = await db.query<{ alert_type: string }>(`
        SELECT alert_type FROM alerts WHERE deposit_id = $1 ORDER BY scheduled_for ASC;
      `, [depositId]);

      const types = allAlerts.rows.map(a => a.alert_type);
      expect(types).toContain('EXPIRING_REMINDER_60');
      expect(types).toContain('EXPIRING_REMINDER_30');
      expect(allAlerts.rows.length).toBe(2);
    });
  });

  describe('Scenario PS-3: Approaching Maturity & Alert Escalation', () => {
    it('Deposit at 7 days generates alert, delivery failure escalates to RO dashboard, matures on maturity date', async () => {
      // Maturity date: 2024-06-30
      const depRes = await db.query<{ id: string }>(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state, is_synthetic
        ) VALUES (
          $1, 'FDR', 'FDR-PS3-ESCALATE-002', 'Bank of Baroda', 'Jaipur',
          2000000.00, '2014-06-30', '2024-06-30', '2024-06-30', 'Expiring', true
        ) RETURNING id;
      `, [institutionId]);
      const depositId = depRes.rows[0].id;

      // Date 1: 2024-06-25 (5 days before maturity -> inside 7-day window)
      const dateDay5 = new Date('2024-06-25');
      const check = await runDailyCheck({ today: dateDay5 }, db);
      expect(check.alertsCreated).toBe(1);

      const alertRes = await db.query<{ id: string }>(`
        SELECT id FROM alerts WHERE deposit_id = $1 AND alert_type = 'EXPIRING_REMINDER_7';
      `, [depositId]);
      expect(alertRes.rows.length).toBe(1);
      const alertId = alertRes.rows[0].id;

      // Transport consistently fails to trigger escalation
      const failingTransport = new MockAlertTransport({ failTimes: 99 });
      await processPendingAlerts(failingTransport, db); // attempt 1
      await processPendingAlerts(failingTransport, db); // attempt 2
      await processPendingAlerts(failingTransport, db); // attempt 3 -> escalation

      const alertCheck = await db.query<{ delivery_status: string; attempts: number }>(`
        SELECT delivery_status, attempts FROM alerts WHERE id = $1;
      `, [alertId]);
      expect(alertCheck.rows[0].attempts).toBe(3);
      expect(alertCheck.rows[0].delivery_status).toBe('ESCALATED');

      // Date 2: Advance to maturity date (2024-06-30)
      const dateMaturity = new Date('2024-06-30');
      const maturityCheck = await runDailyCheck({ today: dateMaturity }, db);

      expect(maturityCheck.transitionsToMatured).toContain(depositId);

      const stateFinal = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
      expect(stateFinal.rows[0].current_state).toBe('Matured');
    });
  });

  describe('Scenario PS-4: Renewal with Replacement Linked to Parent FDR', () => {
    it('Initiates renewal, links replacement via parent_deposit_id, supersedes parent upon replacement verification', async () => {
      // Step 1: Mature deposit
      const parentRes = await db.query<{ id: string }>(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state, is_synthetic
        ) VALUES (
          $1, 'FDR', 'FDR-PS4-PARENT-ORIGINAL', 'Punjab National Bank', 'Jaipur',
          1000000.00, '2014-01-01', '2024-01-01', '2024-01-01', 'Matured', true
        ) RETURNING id;
      `, [institutionId]);
      const parentId = parentRes.rows[0].id;

      // Step 2: Institution initiates renewal
      const { parentDeposit, replacementDeposit } = await initiateRenewal({
        parentDepositId: parentId,
        actorId: institutionUserId,
        replacementDetails: {
          depositType: 'FDR',
          referenceNumber: 'FDR-PS4-REPLACEMENT-RENEWED',
          bankName: 'Punjab National Bank',
          branch: 'Jaipur',
          amount: 1000000.00,
          issueDate: '2024-01-01',
          maturityDate: '2034-01-01',
          lockInEndDate: '2034-01-01',
        },
      }, db);

      expect(parentDeposit.current_state).toBe('Renewal pending');
      expect(replacementDeposit.current_state).toBe('Furnished');
      expect(replacementDeposit.parent_deposit_id).toBe(parentId);

      // Upload replacement document
      await storeDocument({
        depositId: replacementDeposit.id,
        documentType: 'FDR_RECEIPT',
        fileName: 'PNB_Renewed_FDR.pdf',
        fileBuffer: Buffer.from('%PDF-1.4\nRenewed 10-Year Replacement FDR Scan\n%%EOF'),
        uploaderId: institutionUserId,
      }, db);

      // Step 3: Verification Officer verifies replacement deposit
      const result = await completeRenewalVerification({
        replacementDepositId: replacementDeposit.id,
        officerId: verificationOfficerId,
        notes: 'Replacement FDR verified and linked to parent record',
      }, db);

      expect(result.replacementDeposit.current_state).toBe('Verified');
      expect(result.parentDeposit.current_state).toBe('Superseded');

      // Verify audit entries exist for both records
      const parentAudits = await db.query<{ action: string }>(`
        SELECT action FROM audit_entries WHERE entity_id = $1;
      `, [parentId]);
      const parentActions = parentAudits.rows.map(a => a.action);
      expect(parentActions).toContain('RENEWAL_INITIATED');
      expect(parentActions).toContain('PARENT_DEPOSIT_SUPERSEDED');
    });
  });
});
