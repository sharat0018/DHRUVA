import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { recordAudit } from './audit';
import { Deposit, ReleaseRequest, RefundQuoteSnapshot } from './types';
import { transitionDepositState } from './state-machine';
import { calculateRefundQuote, getRuleVersion } from './rules-engine';

export interface PrerequisiteCheckResult {
  eligible: boolean;
  blockedReasons: string[];
  quotePreview?: RefundQuoteSnapshot;
}

export interface RecordClearanceParams {
  releaseRequestId: string;
  cellName: string;
  status: 'CLEARED' | 'REJECTED';
  decidedByUserId: string;
  note: string;
}

export interface ApproveReleaseParams {
  releaseRequestId: string;
  approverId: string;
  notes: string;
}

/**
 * Validates all release prerequisites and returns specific reasons for every blocked condition.
 */
export async function checkReleasePrerequisites(
  depositId: string,
  dbClient?: PGlite
): Promise<PrerequisiteCheckResult> {
  const db = dbClient || await getDb();
  const blockedReasons: string[] = [];

  // 1. Fetch deposit
  const depRes = await db.query<Deposit>(`
    SELECT * FROM deposits WHERE id = $1;
  `, [depositId]);

  if (depRes.rows.length === 0) {
    return { eligible: false, blockedReasons: [`Deposit ${depositId} not found.`] };
  }

  const deposit = depRes.rows[0];

  // A. Must be in Matured state
  if (deposit.current_state !== 'Matured') {
    blockedReasons.push(
      `Deposit must be in Matured state before requesting release (current state: ${deposit.current_state}).`
    );
  }

  // B. Verified NOC document must be uploaded
  const nocRes = await db.query<{ id: string; sha256_hash: string }>(`
    SELECT id, sha256_hash FROM deposit_documents 
    WHERE deposit_id = $1 AND document_type = 'NOC';
  `, [depositId]);

  if (nocRes.rows.length === 0) {
    blockedReasons.push('NOC document is required before requesting release. No verified NOC document found.');
  }

  // C. Zero open discrepancies
  const discRes = await db.query<{ count: string }>(`
    SELECT COUNT(*)::text as count FROM discrepancies 
    WHERE deposit_id = $1 AND status = 'open';
  `, [depositId]);

  const openCount = parseInt(discRes.rows[0]?.count || '0', 10);
  if (openCount > 0) {
    blockedReasons.push(`Cannot request release with open discrepancy on deposit (${openCount} unresolved).`);
  }

  // D. Zero unresolved escalated alerts
  const alertRes = await db.query<{ count: string }>(`
    SELECT COUNT(*)::text as count FROM alerts 
    WHERE deposit_id = $1 AND delivery_status = 'ESCALATED';
  `, [depositId]);

  const escalatedCount = parseInt(alertRes.rows[0]?.count || '0', 10);
  if (escalatedCount > 0) {
    blockedReasons.push(`Cannot request release with unresolved escalated delivery alert (${escalatedCount} overdue).`);
  }

  // E. Compute refund quote preview
  const quotePreview = await calculateRefundQuote(deposit, new Date(), db);

  return {
    eligible: blockedReasons.length === 0,
    blockedReasons,
    quotePreview,
  };
}

/**
 * Initiates a release request from Matured -> Release requested.
 * Enforces prerequisites, creates clearance cell records, and audits submission.
 */
export async function requestDepositRelease(
  depositId: string,
  requestedByUserId: string,
  dbClient?: PGlite
): Promise<ReleaseRequest> {
  const db = dbClient || await getDb();

  // 1. Verify prerequisites
  const check = await checkReleasePrerequisites(depositId, db);
  if (!check.eligible) {
    throw new Error(
      `RELEASE_PREREQUISITES_NOT_MET: Release request blocked due to unmet conditions: ${check.blockedReasons.join('; ')}`
    );
  }

  // 2. Transition deposit: Matured -> Release requested
  await transitionDepositState({
    depositId,
    nextState: 'Release requested',
    actorId: requestedByUserId,
    reason: 'Institution formally requested deposit release with verified NOC and clearances',
  }, db);

  // 3. Create release_requests entry
  const reqRes = await db.query<ReleaseRequest>(`
    INSERT INTO release_requests (
      deposit_id, requested_by, status, quote_snapshot
    ) VALUES (
      $1, $2, 'REQUESTED', $3
    ) RETURNING *;
  `, [depositId, requestedByUserId, check.quotePreview ? JSON.stringify(check.quotePreview) : null]);

  const releaseReq = reqRes.rows[0];

  // 4. Fetch required clearance cells from rule table
  const cellsRule = await getRuleVersion('release_clearance_cells', undefined, new Date(), db);
  const requiredCells: string[] = Array.isArray(cellsRule?.value) 
    ? cellsRule.value 
    : ['Clearance cell A', 'Clearance cell B', 'Clearance cell C'];

  for (const cell of requiredCells) {
    await db.query(`
      INSERT INTO clearance_records (
        release_request_id, cell_name, status, note
      ) VALUES (
        $1, $2, 'PENDING', 'Awaiting formal clearance decision'
      );
    `, [releaseReq.id, cell]);
  }

  // 5. Audit entry
  await recordAudit({
    actorId: requestedByUserId,
    action: 'RELEASE_REQUEST_SUBMITTED',
    entityType: 'release_request',
    entityId: releaseReq.id,
    afterState: {
      depositId,
      status: 'REQUESTED',
      clearanceCells: requiredCells,
    },
    reason: 'Release request initiated with all clearance cells initialized to PENDING',
  }, db);

  return releaseReq;
}

/**
 * Records a clearance cell decision.
 * All cells must be CLEARED to transition to Cleared. Any REJECTED rejects the entire request.
 */
export async function recordClearanceDecision(
  params: RecordClearanceParams,
  dbClient?: PGlite
): Promise<{ releaseRequest: ReleaseRequest; cellStatus: string }> {
  const db = dbClient || await getDb();

  // 1. Fetch release request and deposit
  const reqRes = await db.query<ReleaseRequest & { deposit_id: string }>(`
    SELECT * FROM release_requests WHERE id = $1;
  `, [params.releaseRequestId]);

  if (reqRes.rows.length === 0) {
    throw new Error(`Release request not found: ${params.releaseRequestId}`);
  }

  const releaseReq = reqRes.rows[0];

  // 2. Separation of duties: decider cannot be the requester
  if (params.decidedByUserId === releaseReq.requested_by) {
    throw new Error('DECIDER_CANNOT_BE_REQUESTER: The clearance cell decider cannot be the user who requested the release.');
  }

  // 3. Update clearance record
  await db.query(`
    UPDATE clearance_records 
    SET status = $1, decided_by = $2, decided_at = CURRENT_TIMESTAMP, note = $3
    WHERE release_request_id = $4 AND cell_name = $5;
  `, [
    params.status,
    params.decidedByUserId,
    params.note,
    params.releaseRequestId,
    params.cellName,
  ]);

  // 4. Audit clearance decision
  await recordAudit({
    actorId: params.decidedByUserId,
    action: 'CLEARANCE_DECISION_RECORDED',
    entityType: 'clearance_record',
    entityId: `${params.releaseRequestId}:${params.cellName}`,
    afterState: { cell: params.cellName, status: params.status, note: params.note },
    reason: `${params.cellName} marked as ${params.status}: ${params.note}`,
  }, db);

  // 5. Handle Rejection
  if (params.status === 'REJECTED') {
    const rejectionReason = `${params.cellName} rejected: ${params.note}`;
    
    // Update release request
    const updateReq = await db.query<ReleaseRequest>(`
      UPDATE release_requests 
      SET status = 'REJECTED', rejection_reason = $1, rejected_by = $2, rejected_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *;
    `, [rejectionReason, params.decidedByUserId, params.releaseRequestId]);

    // Transition deposit to Rejected
    await transitionDepositState({
      depositId: releaseReq.deposit_id,
      nextState: 'Rejected',
      actorId: params.decidedByUserId,
      reason: rejectionReason,
    }, db);

    return { releaseRequest: updateReq.rows[0], cellStatus: 'REJECTED' };
  }

  // 6. Handle Clearance (Check if 100% of cells are CLEARED)
  const pendingCells = await db.query<{ count: string }>(`
    SELECT COUNT(*)::text as count FROM clearance_records 
    WHERE release_request_id = $1 AND status <> 'CLEARED';
  `, [params.releaseRequestId]);

  const remainingNonCleared = parseInt(pendingCells.rows[0]?.count || '0', 10);

  if (remainingNonCleared === 0) {
    // All clearance cells satisfied! Move Release requested -> Cleared
    const updateReq = await db.query<ReleaseRequest>(`
      UPDATE release_requests 
      SET status = 'CLEARED'
      WHERE id = $1
      RETURNING *;
    `, [params.releaseRequestId]);

    await transitionDepositState({
      depositId: releaseReq.deposit_id,
      nextState: 'Cleared',
      actorId: params.decidedByUserId,
      reason: 'All mandatory clearance cells satisfied with affirmative decisions',
    }, db);

    await recordAudit({
      actorId: params.decidedByUserId,
      action: 'ALL_CLEARANCES_SATISFIED',
      entityType: 'release_request',
      entityId: params.releaseRequestId,
      afterState: { status: 'CLEARED' },
      reason: 'All clearance cells verified affirmative. Ready for formal approval.',
    }, db);

    return { releaseRequest: updateReq.rows[0], cellStatus: 'CLEARED' };
  }

  return { releaseRequest: releaseReq, cellStatus: params.status };
}

/**
 * Approves a cleared release request.
 * Enforces separation of duties (approver != verifier, approver2 != approver1),
 * applies dual approval threshold (> 50L INR), and freezes the refund quote snapshot permanently.
 */
export async function approveRelease(
  params: ApproveReleaseParams,
  dbClient?: PGlite
): Promise<ReleaseRequest> {
  const db = dbClient || await getDb();

  // 1. Fetch release request and deposit
  const reqRes = await db.query<ReleaseRequest & { deposit_amount: string; deposit_id: string }>(`
    SELECT r.*, d.amount as deposit_amount, d.id as deposit_id, d.current_state as deposit_state
    FROM release_requests r
    JOIN deposits d ON d.id = r.deposit_id
    WHERE r.id = $1;
  `, [params.releaseRequestId]);

  if (reqRes.rows.length === 0) {
    throw new Error(`Release request not found: ${params.releaseRequestId}`);
  }

  const releaseReq = reqRes.rows[0];
  const depositId = releaseReq.deposit_id;
  const depositAmount = Number(releaseReq.deposit_amount);

  // 2. Separation of duties: Approver cannot be the officer who verified this deposit
  const verifierRes = await db.query<{ verified_by: string }>(`
    SELECT verified_by FROM verification_records 
    WHERE deposit_id = $1 AND verified_by IS NOT NULL 
    LIMIT 1;
  `, [depositId]);

  const depositVerifierId = verifierRes.rows[0]?.verified_by;
  if (depositVerifierId && params.approverId === depositVerifierId) {
    throw new Error(
      'APPROVER_IS_VERIFIER: Separation of duties violation: The release approver cannot be the officer who verified this deposit.'
    );
  }

  // 3. Fetch dual-approval threshold rule (default: 5,000,000 INR)
  const thresholdRule = await getRuleVersion('release_dual_approval_threshold_inr', undefined, new Date(), db);
  const thresholdAmount = Number(thresholdRule?.value || 5000000);

  const requiresDualApproval = depositAmount > thresholdAmount;

  // 4. Handle Dual Approval Logic
  if (requiresDualApproval) {
    if (!releaseReq.approver1_id) {
      // First approval recorded
      const updateRes = await db.query<ReleaseRequest>(`
        UPDATE release_requests 
        SET approver1_id = $1, approved1_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *;
      `, [params.approverId, params.releaseRequestId]);

      await recordAudit({
        actorId: params.approverId,
        action: 'RELEASE_FIRST_APPROVAL_RECORDED',
        entityType: 'release_request',
        entityId: params.releaseRequestId,
        afterState: { approver1_id: params.approverId, status: 'CLEARED' },
        reason: `First approval granted. Dual approval required for deposit exceeding ₹${thresholdAmount.toLocaleString('en-IN')}. Awaiting second distinct approver.`,
      }, db);

      return updateRes.rows[0];
    } else {
      // Second approval
      if (params.approverId === releaseReq.approver1_id) {
        throw new Error(
          'DUAL_APPROVAL_SAME_ACTOR: Separation of duties violation: The second release approver must be different from the first approver.'
        );
      }

      // Freeze quote snapshot dynamically
      const depRecordRes = await db.query<Deposit>(`SELECT * FROM deposits WHERE id = $1;`, [depositId]);
      const frozenQuote = await calculateRefundQuote(depRecordRes.rows[0], new Date(), db);

      // Transition deposit Cleared -> Approved
      await transitionDepositState({
        depositId,
        nextState: 'Approved',
        actorId: params.approverId,
        reason: 'Dual approval satisfied by two distinct release approvers. Refund quote permanently frozen.',
      }, db);

      const updateRes = await db.query<ReleaseRequest>(`
        UPDATE release_requests 
        SET approver2_id = $1, approved2_at = CURRENT_TIMESTAMP, status = 'APPROVED', quote_snapshot = $2
        WHERE id = $3
        RETURNING *;
      `, [params.approverId, JSON.stringify(frozenQuote), params.releaseRequestId]);

      await recordAudit({
        actorId: params.approverId,
        action: 'RELEASE_APPROVED',
        entityType: 'release_request',
        entityId: params.releaseRequestId,
        afterState: {
          status: 'APPROVED',
          approver1_id: releaseReq.approver1_id,
          approver2_id: params.approverId,
          quoteSnapshot: frozenQuote,
        },
        reason: 'Dual approval completed. Refund quote frozen.',
      }, db);

      return updateRes.rows[0];
    }
  } else {
    // Single approval suffices
    const depRecordRes = await db.query<Deposit>(`SELECT * FROM deposits WHERE id = $1;`, [depositId]);
    const frozenQuote = await calculateRefundQuote(depRecordRes.rows[0], new Date(), db);

    await transitionDepositState({
      depositId,
      nextState: 'Approved',
      actorId: params.approverId,
      reason: 'Release approval granted by designated approver. Refund quote permanently frozen.',
    }, db);

    const updateRes = await db.query<ReleaseRequest>(`
      UPDATE release_requests 
      SET approver1_id = $1, approved1_at = CURRENT_TIMESTAMP, status = 'APPROVED', quote_snapshot = $2
      WHERE id = $3
      RETURNING *;
    `, [params.approverId, JSON.stringify(frozenQuote), params.releaseRequestId]);

    await recordAudit({
      actorId: params.approverId,
      action: 'RELEASE_APPROVED',
      entityType: 'release_request',
      entityId: params.releaseRequestId,
      afterState: {
        status: 'APPROVED',
        approver1_id: params.approverId,
        quoteSnapshot: frozenQuote,
      },
      reason: 'Release approved. Refund quote permanently frozen.',
    }, db);

    return updateRes.rows[0];
  }
}

/**
 * Completes the release: Approved -> Released.
 * Records formal completion of the statutory deposit lifecycle. Does not transfer money.
 */
export async function completeRelease(
  releaseRequestId: string,
  officerId: string,
  dbClient?: PGlite
): Promise<ReleaseRequest> {
  const db = dbClient || await getDb();

  const reqRes = await db.query<ReleaseRequest & { deposit_id: string }>(`
    SELECT * FROM release_requests WHERE id = $1;
  `, [releaseRequestId]);

  if (reqRes.rows.length === 0) {
    throw new Error(`Release request not found: ${releaseRequestId}`);
  }

  const req = reqRes.rows[0];

  // Transition deposit Approved -> Released
  await transitionDepositState({
    depositId: req.deposit_id,
    nextState: 'Released',
    actorId: officerId,
    reason: 'Formal release recorded as completed. Security deposit statutory obligation discharged.',
  }, db);

  const updateRes = await db.query<ReleaseRequest>(`
    UPDATE release_requests 
    SET status = 'RELEASED', completed_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING *;
  `, [releaseRequestId]);

  await recordAudit({
    actorId: officerId,
    action: 'RELEASE_COMPLETED',
    entityType: 'release_request',
    entityId: releaseRequestId,
    afterState: { status: 'RELEASED' },
    reason: 'Statutory deposit lifecycle completed. Obligation discharged.',
  }, db);

  return updateRes.rows[0];
}

