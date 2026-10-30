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

describe('Scenario PS-6: Authorized Release with Prerequisites & Dual Approvals (e2e-scenarios / M5 Gate)', () => {
  let db: PGlite;
  let institutionId: string;
  let institutionUserId: string;
  let verifierUserId: string;
  let approver1UserId: string;
  let approver2UserId: string;
  let cellDeciderUserId: string;

  beforeEach(async () => {
    db = await createTestDb();
    await seedRuleTable(db);

    // 1. Institution
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region, is_synthetic)
      VALUES ('PSG College of Technology (SYNTHETIC)', 'PSG-SYN-001', 'Private-Self Financed', 'Southern', true)
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;

    // 2. Institution User
    const userRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, institution_id, is_synthetic)
      VALUES ('principal@psgtech.edu', 'hash', 'Principal PSG', 'INSTITUTION_USER', $1, true)
      RETURNING id;
    `, [institutionId]);
    institutionUserId = userRes.rows[0].id;

    // 3. Verification Officer
    const verRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('verifier@aicte.gov.in', 'hash', 'Officer Verifier South', 'VERIFICATION_OFFICER', true)
      RETURNING id;
    `);
    verifierUserId = verRes.rows[0].id;

    // 4. Release Approver 1
    const app1Res = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('approver1@aicte.gov.in', 'hash', 'Approval Bureau Chief', 'RELEASE_APPROVER', true)
      RETURNING id;
    `);
    approver1UserId = app1Res.rows[0].id;

    // 5. Release Approver 2
    const app2Res = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('approver2@aicte.gov.in', 'hash', 'Member Secretary AICTE', 'RELEASE_APPROVER', true)
      RETURNING id;
    `);
    approver2UserId = app2Res.rows[0].id;

    // 6. Clearance Cell Decider
    const cellRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('clearance.officer@aicte.gov.in', 'hash', 'Regional Directorate Scrutiny', 'REGIONAL_OFFICER', true)
      RETURNING id;
    `);
    cellDeciderUserId = cellRes.rows[0].id;
  });

  it('PS-6 Complete Flow: Blocked release with reasons -> Unblock -> Clearances -> Separation of duties -> Dual Approval -> Released', async () => {
    // -------------------------------------------------------------
    // Phase 1: Blocked Release (Prerequisites not met)
    // -------------------------------------------------------------
    const depRes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state, is_synthetic
      ) VALUES (
        $1, 'FDR', 'FDR-PS6-DUAL-HIGHVALUE-001', 'Indian Bank', 'Peelamedu',
        6000000.00, '2014-01-01', '2024-01-01', '2024-01-01', 'Active', true
      ) RETURNING id;
    `, [institutionId]);
    const depositId = depRes.rows[0].id;

    // Record verification record by verifierUserId
    await db.query(`
      INSERT INTO verification_records (deposit_id, method, result, evidence_reference, verified_by)
      VALUES ($1, 'manual_review', 'confirmed', 'evidence-ps6', $2);
    `, [depositId, verifierUserId]);

    // Attempting to request release while in Active (not Matured) and with no NOC
    const preCheck = await checkReleasePrerequisites(depositId, db);
    expect(preCheck.eligible).toBe(false);
    expect(preCheck.blockedReasons.some(r => r.includes('Matured'))).toBe(true);
    expect(preCheck.blockedReasons.some(r => r.includes('NOC document is required'))).toBe(true);

    await expect(
      requestDepositRelease(depositId, institutionUserId, db)
    ).rejects.toThrow(/RELEASE_PREREQUISITES_NOT_MET/);

    // -------------------------------------------------------------
    // Phase 2: Unblock Prerequisites
    // -------------------------------------------------------------
    // Advance to Expiring then to Matured (governed lifecycle progression)
    await db.query(`UPDATE deposits SET current_state = 'Expiring' WHERE id = $1;`, [depositId]);
    await db.query(`UPDATE deposits SET current_state = 'Matured' WHERE id = $1;`, [depositId]);

    // Upload certified NOC document with SHA-256
    await storeDocument({
      depositId,
      documentType: 'NOC',
      fileName: 'AICTE_Statutory_Release_NOC.pdf',
      fileBuffer: Buffer.from('%PDF-1.4\nAICTE Headquarters Southern Bureau Formal NOC\n%%EOF'),
      uploaderId: institutionUserId,
    }, db);

    // Verify prerequisites now pass
    const passCheck = await checkReleasePrerequisites(depositId, db);
    expect(passCheck.eligible).toBe(true);
    expect(passCheck.blockedReasons.length).toBe(0);

    // -------------------------------------------------------------
    // Phase 3: Initiate Release Request (Matured -> Release requested)
    // -------------------------------------------------------------
    const releaseReq = await requestDepositRelease(depositId, institutionUserId, db);
    expect(releaseReq.status).toBe('REQUESTED');

    const depState1 = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(depState1.rows[0].current_state).toBe('Release requested');

    // -------------------------------------------------------------
    // Phase 4: Process Clearances (All 3 cells A, B, C)
    // -------------------------------------------------------------
    for (const cell of ['Clearance cell A', 'Clearance cell B', 'Clearance cell C']) {
      await recordClearanceDecision({
        releaseRequestId: releaseReq.id,
        cellName: cell,
        status: 'CLEARED',
        decidedByUserId: cellDeciderUserId,
        note: `Formal inspection clearance granted for ${cell}`,
      }, db);
    }

    // Verify request moved to CLEARED
    const depState2 = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(depState2.rows[0].current_state).toBe('Cleared');

    // -------------------------------------------------------------
    // Phase 5: Separation of Duties & Dual Approval Enforcement (> ₹50L)
    // -------------------------------------------------------------
    // Amount is ₹60 Lakhs (> ₹50L dual-approval threshold)

    // A. Verifier attempts release approval -> BLOCKED
    await expect(
      approveRelease({
        releaseRequestId: releaseReq.id,
        approverId: verifierUserId,
        notes: 'Attempted self-approval by verifier',
      }, db)
    ).rejects.toThrow(/APPROVER_IS_VERIFIER/);

    // B. Approver 1 grants first approval -> Records approval 1, still CLEARED
    const pendingSecond = await approveRelease({
      releaseRequestId: releaseReq.id,
      approverId: approver1UserId,
      notes: 'Initial formal bureau approval',
    }, db);

    expect(pendingSecond.status).toBe('CLEARED');
    expect(pendingSecond.approver1_id).toBe(approver1UserId);
    expect(pendingSecond.approver2_id).toBeNull();

    // C. Approver 1 attempts to grant second approval as well -> BLOCKED
    await expect(
      approveRelease({
        releaseRequestId: releaseReq.id,
        approverId: approver1UserId,
        notes: 'Attempted dual-approval by same actor',
      }, db)
    ).rejects.toThrow(/DUAL_APPROVAL_SAME_ACTOR/);

    // D. Approver 2 grants second distinct approval -> APPROVED & QUOTE FROZEN
    const finalApproval = await approveRelease({
      releaseRequestId: releaseReq.id,
      approverId: approver2UserId,
      notes: 'Final statutory executive approval granted',
    }, db);

    expect(finalApproval.status).toBe('APPROVED');
    expect(finalApproval.approver1_id).toBe(approver1UserId);
    expect(finalApproval.approver2_id).toBe(approver2UserId);
    expect(finalApproval.quote_snapshot).toBeDefined();
    expect(finalApproval.quote_snapshot?.net_refund_amount).toBe(6000000.00);

    const depState3 = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(depState3.rows[0].current_state).toBe('Approved');

    // -------------------------------------------------------------
    // Phase 6: Release Completion (Approved -> Released)
    // -------------------------------------------------------------
    const completedRelease = await completeRelease(releaseReq.id, approver1UserId, db);
    expect(completedRelease.status).toBe('RELEASED');
    expect(completedRelease.completed_at).toBeDefined();

    const depStateFinal = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(depStateFinal.rows[0].current_state).toBe('Released');

    // -------------------------------------------------------------
    // Phase 7: Full Audit Trail Verification
    // -------------------------------------------------------------
    const audits = await db.query<{ action: string }>(`
      SELECT action FROM audit_entries WHERE entity_id IN ($1, $2) ORDER BY created_at ASC;
    `, [depositId, releaseReq.id]);
    const actions = audits.rows.map(a => a.action);

    expect(actions).toContain('RELEASE_REQUEST_SUBMITTED');
    expect(actions).toContain('TRANSITION_RELEASE_REQUESTED_TO_CLEARED');
    expect(actions).toContain('RELEASE_APPROVED');
    expect(actions).toContain('TRANSITION_CLEARED_TO_APPROVED');
    expect(actions).toContain('TRANSITION_APPROVED_TO_RELEASED');
  });
});
