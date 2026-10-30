import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { seedRuleTable } from '@/lib/rules-engine';
import { 
  checkReleasePrerequisites, 
  requestDepositRelease, 
  recordClearanceDecision, 
  approveRelease, 
  completeRelease 
} from '@/lib/release-service';
import { storeDocument } from '@/lib/storage';

describe('Release Workflow, Clearances & Separation of Duties (release-workflow)', () => {
  let db: PGlite;
  let institutionId: string;
  let institutionUserId: string;
  let verifierUserId: string;
  let approver1UserId: string;
  let approver2UserId: string;

  beforeEach(async () => {
    db = await createTestDb();
    await seedRuleTable(db);

    // 1. Institution
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region, is_synthetic)
      VALUES ('National Institute of Technology Surathkal (SYNTHETIC)', 'NITK-SYN-001', 'Govt', 'Southern', true)
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;

    // 2. Institution User
    const userRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, institution_id, is_synthetic)
      VALUES ('registrar@nitk.edu', 'hash', 'Registrar NITK', 'INSTITUTION_USER', $1, true)
      RETURNING id;
    `, [institutionId]);
    institutionUserId = userRes.rows[0].id;

    // 3. Verification Officer
    const verRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('verifier@aicte.gov.in', 'hash', 'Officer Verifier', 'VERIFICATION_OFFICER', true)
      RETURNING id;
    `);
    verifierUserId = verRes.rows[0].id;

    // 4. Release Approver 1
    const app1Res = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('approver1@aicte.gov.in', 'hash', 'Advisor Release 1', 'RELEASE_APPROVER', true)
      RETURNING id;
    `);
    approver1UserId = app1Res.rows[0].id;

    // 5. Release Approver 2
    const app2Res = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('approver2@aicte.gov.in', 'hash', 'Advisor Release 2', 'RELEASE_APPROVER', true)
      RETURNING id;
    `);
    approver2UserId = app2Res.rows[0].id;
  });

  async function createMaturedDepositWithNOC(amount: number = 2500000.00): Promise<string> {
    const depRes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state, is_synthetic
      ) VALUES (
        $1, 'FDR', 'FDR-REL-${crypto.randomUUID()}', 'Canara Bank', 'Surathkal',
        $2, '2014-01-01', '2024-01-01', '2024-01-01', 'Matured', true
      ) RETURNING id;
    `, [institutionId, amount]);
    const depositId = depRes.rows[0].id;

    // Upload verified NOC document
    await storeDocument({
      depositId,
      documentType: 'NOC',
      fileName: 'AICTE_Regional_Office_NOC.pdf',
      fileBuffer: Buffer.from('%PDF-1.4\nNo Objection Certificate Issued by Regional Directorate\n%%EOF'),
      uploaderId: institutionUserId,
    }, db);

    // Record verification record by verifierUserId
    await db.query(`
      INSERT INTO verification_records (deposit_id, method, result, evidence_reference, verified_by)
      VALUES ($1, 'manual_review', 'confirmed', 'evidence-ref-1', $2);
    `, [depositId, verifierUserId]);

    return depositId;
  }

  it('1. Returns specific block reasons for each unmet prerequisite', async () => {
    // Deposit in 'Active' state (not Matured), NO NOC uploaded, and open discrepancy
    const depRes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state, is_synthetic
      ) VALUES (
        $1, 'FDR', 'FDR-PRE-BLOCKED', 'Canara Bank', 'Surathkal',
        2500000.00, '2020-01-01', '2030-01-01', '2030-01-01', 'Active', true
      ) RETURNING id;
    `, [institutionId]);
    const depId = depRes.rows[0].id;

    // Add open discrepancy
    await db.query(`
      INSERT INTO discrepancies (deposit_id, field_name, submitted_value, confirmed_value, status)
      VALUES ($1, 'amount', '2500000', '2000000', 'open');
    `, [depId]);

    const check = await checkReleasePrerequisites(depId, db);
    expect(check.eligible).toBe(false);
    expect(check.blockedReasons.some(r => r.includes('Deposit must be in Matured state'))).toBe(true);
    expect(check.blockedReasons.some(r => r.includes('NOC document is required'))).toBe(true);
    expect(check.blockedReasons.some(r => r.includes('open discrepancy'))).toBe(true);
  });

  it('2. Cleared requires all three clearance cells; any rejection rejects the request', async () => {
    const depositId = await createMaturedDepositWithNOC();
    const releaseReq = await requestDepositRelease(depositId, institutionUserId, db);

    expect(releaseReq.status).toBe('REQUESTED');

    // Clearance Cell A: CLEARED
    await recordClearanceDecision({
      releaseRequestId: releaseReq.id,
      cellName: 'Clearance cell A',
      status: 'CLEARED',
      decidedByUserId: approver1UserId,
      note: 'Regional inspection satisfactory',
    }, db);

    // Clearance Cell B: REJECTED (e.g. pending audit recovery)
    await recordClearanceDecision({
      releaseRequestId: releaseReq.id,
      cellName: 'Clearance cell B',
      status: 'REJECTED',
      decidedByUserId: approver2UserId,
      note: 'Audit recovery pending of ₹25,000 under inspection note',
    }, db);

    // Check release request and deposit both transitioned to Rejected
    const reqCheck = await db.query<{ status: string; rejection_reason: string }>(`
      SELECT status, rejection_reason FROM release_requests WHERE id = $1;
    `, [releaseReq.id]);
    expect(reqCheck.rows[0].status).toBe('REJECTED');
    expect(reqCheck.rows[0].rejection_reason).toContain('Clearance cell B rejected');

    const depCheck = await db.query<{ current_state: string }>(`
      SELECT current_state FROM deposits WHERE id = $1;
    `, [depositId]);
    expect(depCheck.rows[0].current_state).toBe('Rejected');
  });

  it('3. Frozen refund quote snapshot survives subsequent rule changes', async () => {
    const depositId = await createMaturedDepositWithNOC(2500000.00);
    const releaseReq = await requestDepositRelease(depositId, institutionUserId, db);

    // Clear all 3 clearance cells
    for (const cell of ['Clearance cell A', 'Clearance cell B', 'Clearance cell C']) {
      await recordClearanceDecision({
        releaseRequestId: releaseReq.id,
        cellName: cell,
        status: 'CLEARED',
        decidedByUserId: approver1UserId,
        note: `${cell} cleared`,
      }, db);
    }

    // Approve release (amount ₹25L <= ₹50L threshold, so 1 approval suffices)
    const approved = await approveRelease({
      releaseRequestId: releaseReq.id,
      approverId: approver1UserId,
      notes: 'Initial formal approval',
    }, db);

    expect(approved.status).toBe('APPROVED');
    expect(approved.quote_snapshot).toBeDefined();
    const frozenQuote = approved.quote_snapshot;
    expect(frozenQuote?.net_refund_amount).toBe(2500000.00);

    // Subsequent rule change: Modify penalty or deductions in rule table
    await db.query(`
      UPDATE rule_versions 
      SET value = '50'::jsonb 
      WHERE rule_key = 'penalty_late_submission_tier1';
    `);

    // Verify frozen quote remains unchanged in database
    const postChangeReq = await db.query<{ quote_snapshot: any }>(`
      SELECT quote_snapshot FROM release_requests WHERE id = $1;
    `, [releaseReq.id]);

    const retrievedSnapshot = postChangeReq.rows[0].quote_snapshot;
    expect(retrievedSnapshot.net_refund_amount).toBe(2500000.00);
  });

  it('4. Dual approval threshold boundary: ₹5,000,000 requires 1 approval; ₹5,000,001 requires 2 distinct approvals', async () => {
    // Case A: Exactly ₹5,000,000 (at threshold) -> 1 approver suffices
    const depAtThreshold = await createMaturedDepositWithNOC(5000000.00);
    const reqA = await requestDepositRelease(depAtThreshold, institutionUserId, db);

    for (const cell of ['Clearance cell A', 'Clearance cell B', 'Clearance cell C']) {
      await recordClearanceDecision({
        releaseRequestId: reqA.id,
        cellName: cell,
        status: 'CLEARED',
        decidedByUserId: approver1UserId,
        note: 'Cleared',
      }, db);
    }

    const approvedA = await approveRelease({
      releaseRequestId: reqA.id,
      approverId: approver1UserId,
      notes: 'Single approval sufficient at boundary',
    }, db);
    expect(approvedA.status).toBe('APPROVED');

    // Case B: ₹5,000,001 (threshold + 1 INR) -> Strictly requires 2 distinct approvers
    const depAboveThreshold = await createMaturedDepositWithNOC(5000001.00);
    const reqB = await requestDepositRelease(depAboveThreshold, institutionUserId, db);

    for (const cell of ['Clearance cell A', 'Clearance cell B', 'Clearance cell C']) {
      await recordClearanceDecision({
        releaseRequestId: reqB.id,
        cellName: cell,
        status: 'CLEARED',
        decidedByUserId: approver1UserId,
        note: 'Cleared',
      }, db);
    }

    // 1st approval: Should remain in CLEARED (awaiting second approval)
    const pendingDual = await approveRelease({
      releaseRequestId: reqB.id,
      approverId: approver1UserId,
      notes: 'First approval recorded, awaiting second',
    }, db);
    expect(pendingDual.status).toBe('CLEARED');
    expect(pendingDual.approver1_id).toBe(approver1UserId);
    expect(pendingDual.approver2_id).toBeNull();

    // 2nd approval by distinct approver: transitions to APPROVED
    const finalApproved = await approveRelease({
      releaseRequestId: reqB.id,
      approverId: approver2UserId,
      notes: 'Second distinct approval granted',
    }, db);
    expect(finalApproved.status).toBe('APPROVED');
    expect(finalApproved.approver2_id).toBe(approver2UserId);
  });

  it('5. Separation of duties: Verifier cannot approve release, and same approver cannot give both approvals', async () => {
    const depositId = await createMaturedDepositWithNOC(7500000.00);
    const releaseReq = await requestDepositRelease(depositId, institutionUserId, db);

    for (const cell of ['Clearance cell A', 'Clearance cell B', 'Clearance cell C']) {
      await recordClearanceDecision({
        releaseRequestId: releaseReq.id,
        cellName: cell,
        status: 'CLEARED',
        decidedByUserId: approver1UserId,
        note: 'Cleared',
      }, db);
    }

    // Attempt 1: The officer who verified the deposit (verifierUserId) attempts to approve release
    await expect(
      approveRelease({
        releaseRequestId: releaseReq.id,
        approverId: verifierUserId,
        notes: 'Illegal self-approval attempt',
      }, db)
    ).rejects.toThrow(/APPROVER_IS_VERIFIER/);

    // Attempt 2: Approver 1 grants first approval
    await approveRelease({
      releaseRequestId: releaseReq.id,
      approverId: approver1UserId,
      notes: 'Valid first approval',
    }, db);

    // Attempt 3: Approver 1 attempts to provide the second approval as well
    await expect(
      approveRelease({
        releaseRequestId: releaseReq.id,
        approverId: approver1UserId,
        notes: 'Illegal duplicate approval attempt',
      }, db)
    ).rejects.toThrow(/DUAL_APPROVAL_SAME_ACTOR/);
  });
});

