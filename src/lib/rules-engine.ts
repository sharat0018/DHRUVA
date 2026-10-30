import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { recordAudit } from './audit';
import { RuleVersion, RuleStatus, RefundQuoteSnapshot, Deposit } from './types';

export interface SeedRuleDefinition {
  rule_key: string;
  value: any;
  unit?: string;
  scope?: string;
  edition: string;
  clause_reference?: string;
  page_reference?: string;
  status: RuleStatus;
  description: string;
}

export const INITIAL_SEED_RULES: SeedRuleDefinition[] = [
  {
    rule_key: 'penalty_late_submission_tier1',
    value: 10,
    unit: '%',
    scope: 'GLOBAL',
    edition: 'APH 2020-21',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: 'Initial late submission penalty tier for APH 2020-21',
  },
  {
    rule_key: 'penalty_late_submission_tier2',
    value: 50,
    unit: '%',
    scope: 'GLOBAL',
    edition: 'APH 2020-21',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: 'Secondary late submission penalty tier for APH 2020-21',
  },
  {
    rule_key: 'penalty_late_submission_tier1',
    value: 10,
    unit: '%',
    scope: 'GLOBAL',
    edition: 'APH 2024-27',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: 'Revised late submission penalty tier 1 for APH 2024-27',
  },
  {
    rule_key: 'penalty_late_submission_tier2',
    value: 20,
    unit: '%',
    scope: 'GLOBAL',
    edition: 'APH 2024-27',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: 'Revised late submission penalty tier 2 for APH 2024-27',
  },
  {
    rule_key: 'fdr_statutory_tenure_years',
    value: 10,
    unit: 'Years',
    scope: 'GLOBAL',
    edition: 'APH 2024-27',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: 'Statutory 10-year lock-in period for technical institute security deposit',
  },
  {
    rule_key: 'release_clearance_cells',
    value: ['Clearance cell A', 'Clearance cell B', 'Clearance cell C'],
    unit: 'List',
    scope: 'GLOBAL',
    edition: 'APH 2024-27',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: 'Mandatory clearance cells required before release request enters Cleared',
  },
  {
    rule_key: 'release_dual_approval_threshold_inr',
    value: 5000000,
    unit: 'INR',
    scope: 'GLOBAL',
    edition: 'Internal Demo Benchmark (Team-Chosen)',
    clause_reference: 'Team Specification Benchmark (Non-AICTE)',
    page_reference: 'N/A',
    status: 'pending_confirmation',
    description: 'Dual approval threshold: releases exceeding this amount require two distinct approvers',
  },
  {
    rule_key: 'reminder_window_days_tier1',
    value: 60,
    unit: 'Days',
    scope: 'GLOBAL',
    edition: 'AICTE Ops Manual',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: '60 days pre-maturity first notice window',
  },
  {
    rule_key: 'reminder_window_days_tier2',
    value: 30,
    unit: 'Days',
    scope: 'GLOBAL',
    edition: 'AICTE Ops Manual',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: '30 days pre-maturity second notice window',
  },
  {
    rule_key: 'reminder_window_days_tier3',
    value: 7,
    unit: 'Days',
    scope: 'GLOBAL',
    edition: 'AICTE Ops Manual',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: '7 days pre-maturity urgent final notice window',
  },
  {
    rule_key: 'alert_max_retry_attempts',
    value: 3,
    unit: 'Count',
    scope: 'GLOBAL',
    edition: 'AICTE IT Ops',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: 'Maximum delivery attempts before an alert escalates to Regional Officer',
  },
  {
    rule_key: 'early_release_penalty_pct',
    value: 0,
    unit: '%',
    scope: 'GLOBAL',
    edition: 'APH 2024-27',
    clause_reference: 'Pending Verification',
    page_reference: 'Pending',
    status: 'pending_confirmation',
    description: 'Early release deduction rate if encashed before lock-in expiry (Pending AICTE confirmation)',
  },
];

/**
 * Seeds the rule table with baseline entries (all marked pending_confirmation).
 */
export async function seedRuleTable(dbClient?: PGlite): Promise<void> {
  const db = dbClient || await getDb();

  for (const rule of INITIAL_SEED_RULES) {
    // Check if already seeded for this key and edition
    const existing = await db.query(`
      SELECT id FROM rule_versions 
      WHERE rule_key = $1 AND edition = $2;
    `, [rule.rule_key, rule.edition]);

    if (existing.rows.length === 0) {
      await db.query(`
        INSERT INTO rule_versions (
          rule_key, value, unit, scope, edition, clause_reference, page_reference, status
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8
        );
      `, [
        rule.rule_key,
        JSON.stringify(rule.value),
        rule.unit || null,
        rule.scope || 'GLOBAL',
        rule.edition,
        rule.clause_reference || null,
        rule.page_reference || null,
        rule.status,
      ]);
    }
  }
}

/**
 * Retrieves the effective rule version for a key, edition, and date.
 */
export async function getRuleVersion(
  ruleKey: string,
  edition?: string,
  effectiveDate: Date = new Date(),
  dbClient?: PGlite
): Promise<RuleVersion | null> {
  const db = dbClient || await getDb();
  const dateStr = effectiveDate.toISOString();

  let sql = `
    SELECT * FROM rule_versions
    WHERE rule_key = $1
    AND effective_from <= $2
    AND (effective_to IS NULL OR effective_to >= $2)
  `;
  const params: any[] = [ruleKey, dateStr];

  if (edition) {
    sql += ` AND edition = $3`;
    params.push(edition);
  }

  sql += ` ORDER BY effective_from DESC, created_at DESC LIMIT 1;`;

  const res = await db.query<RuleVersion>(sql, params);
  if (res.rows.length === 0) {
    return null;
  }

  const r = res.rows[0];
  // Parse JSON value if returned as string
  if (typeof r.value === 'string') {
    try {
      r.value = JSON.parse(r.value);
    } catch {
      // already primitive
    }
  }
  return r;
}

/**
 * Creates a new rule version draft (always defaults to pending_confirmation).
 */
export async function createRuleDraft(
  rule: Omit<RuleVersion, 'id' | 'status' | 'created_at'>,
  actorId: string,
  dbClient?: PGlite
): Promise<RuleVersion> {
  const db = dbClient || await getDb();

  const res = await db.query<RuleVersion>(`
    INSERT INTO rule_versions (
      rule_key, value, unit, scope, edition, clause_reference, page_reference,
      effective_from, effective_to, status
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending_confirmation'
    ) RETURNING *;
  `, [
    rule.rule_key,
    JSON.stringify(rule.value),
    rule.unit || null,
    rule.scope || 'GLOBAL',
    rule.edition,
    rule.clause_reference || null,
    rule.page_reference || null,
    rule.effective_from || new Date().toISOString(),
    rule.effective_to || null,
  ]);

  const created = res.rows[0];

  await recordAudit({
    actorId,
    action: 'CREATE_RULE_DRAFT',
    entityType: 'rule_version',
    entityId: created.id,
    afterState: created,
    reason: `Created draft rule version for ${rule.rule_key} (${rule.edition})`,
  }, db);

  return created;
}

/**
 * Activates a rule version. Only an AICTE_ADMINISTRATOR can execute this.
 * Audits the action and records the signoff.
 */
export async function activateRule(
  ruleId: string,
  adminUserId: string,
  reason: string,
  dbClient?: PGlite
): Promise<RuleVersion> {
  const db = dbClient || await getDb();

  // Verify that the user is an AICTE_ADMINISTRATOR
  const userRes = await db.query<{ role: string }>(`
    SELECT role FROM users WHERE id = $1;
  `, [adminUserId]);

  if (userRes.rows.length === 0 || userRes.rows[0].role !== 'AICTE_ADMINISTRATOR') {
    throw new Error('Unauthorized: Only an AICTE Administrator can activate rule versions.');
  }

  // Fetch target rule
  const ruleRes = await db.query<RuleVersion>(`
    SELECT * FROM rule_versions WHERE id = $1;
  `, [ruleId]);

  if (ruleRes.rows.length === 0) {
    throw new Error(`Rule version not found: ${ruleId}`);
  }

  const rule = ruleRes.rows[0];

  // Retire any previously active rule with the same rule_key and edition
  await db.query(`
    UPDATE rule_versions
    SET status = 'retired', effective_to = CURRENT_TIMESTAMP
    WHERE rule_key = $1 AND edition = $2 AND status = 'active' AND id <> $3;
  `, [rule.rule_key, rule.edition, ruleId]);

  // Activate the rule
  const updateRes = await db.query<RuleVersion>(`
    UPDATE rule_versions
    SET status = 'active', approved_by = $1
    WHERE id = $2
    RETURNING *;
  `, [adminUserId, ruleId]);

  const activated = updateRes.rows[0];

  // Record audit entry
  await recordAudit({
    actorId: adminUserId,
    action: 'ACTIVATE_RULE_VERSION',
    entityType: 'rule_version',
    entityId: ruleId,
    beforeState: { status: rule.status },
    afterState: { status: 'active', approved_by: adminUserId },
    reason,
  }, db);

  return activated;
}

/**
 * Calculates the refund quote dynamically from the rule inputs at approval.
 * Formula: Net Refund = Principal + Accrued Interest - Statutory Deductions - Early Release Penalty.
 */
export async function calculateRefundQuote(
  deposit: Deposit,
  approvalDate: Date = new Date(),
  dbClient?: PGlite
): Promise<RefundQuoteSnapshot> {
  const db = dbClient || await getDb();
  const principal = Number(deposit.amount);

  // 1. Fetch early release penalty rate from rule table
  const earlyPenaltyRule = await getRuleVersion('early_release_penalty_pct', undefined, approvalDate, db);
  let earlyPenaltyRatePct = 0;
  if (earlyPenaltyRule && typeof earlyPenaltyRule.value === 'number') {
    earlyPenaltyRatePct = earlyPenaltyRule.value;
  }

  // Check if deposit is maturing early (before lock_in_end_date)
  const isEarly = new Date(deposit.lock_in_end_date) > approvalDate;
  const earlyPenaltyAmount = isEarly ? (principal * (earlyPenaltyRatePct / 100)) : 0;

  // 2. Accrued interest (held by AICTE if applicable, default 0 for direct bank-held deposits)
  const accruedInterest = 0;

  // 3. Statutory deductions (regulatory levies, default 0 unless specific deduction recorded)
  const statutoryDeductions = 0;

  const netRefundAmount = principal + accruedInterest - statutoryDeductions - earlyPenaltyAmount;

  const snapshot: RefundQuoteSnapshot = {
    calculated_at: approvalDate.toISOString(),
    deposit_id: deposit.id,
    rule_version_edition: earlyPenaltyRule?.edition || 'APH 2024-27',
    principal,
    accrued_interest: accruedInterest,
    statutory_deductions: statutoryDeductions,
    early_release_penalty: earlyPenaltyAmount,
    net_refund_amount: netRefundAmount,
    components: [
      {
        rule_key: 'principal_base',
        description: 'Verified Principal Face Value of Security Deposit',
        amount: principal,
        status: 'active',
      },
      {
        rule_key: 'accrued_interest_component',
        description: 'Accrued Interest Component (Disbursed directly by Bank to Institution)',
        amount: accruedInterest,
        status: 'active',
      },
      {
        rule_key: 'statutory_deductions',
        description: 'Regulatory Deductions under AICTE statutory orders',
        amount: statutoryDeductions,
        status: 'active',
      },
      {
        rule_key: 'early_release_penalty_pct',
        description: isEarly 
          ? `Early release penalty (${earlyPenaltyRatePct}%) applied prior to lock-in expiry`
          : 'Zero early-release penalty (Lock-in/Maturity satisfied)',
        amount: earlyPenaltyAmount,
        status: earlyPenaltyRule?.status || 'pending_confirmation',
        clause: earlyPenaltyRule?.clause_reference || undefined,
      },
    ],
  };

  return snapshot;
}

