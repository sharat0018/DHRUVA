import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { recordAudit } from './audit';
import { Deposit } from './types';
import { transitionDepositState } from './state-machine';

export interface SubmitDepositParams {
  depositId: string;
  actorId: string;
  actorInstitutionId?: string;
  submissionNotes?: string;
}

export interface ResolveDiscrepancyParams {
  discrepancyId: string;
  depositId: string;
  resolverId: string;
  resolutionNote: string;
}

export interface VerifyDepositParams {
  depositId: string;
  officerId: string;
  notes: string;
}

/**
 * Submits an instrument from Demanded -> Furnished.
 * Validates mandatory fields, document attachment, and uploader authorization.
 */
export async function submitDepositInstrument(
  params: SubmitDepositParams,
  dbClient?: PGlite
): Promise<Deposit> {
  const db = dbClient || await getDb();

  // 1. Fetch deposit
  const depRes = await db.query<Deposit>(`
    SELECT * FROM deposits WHERE id = $1;
  `, [params.depositId]);

  if (depRes.rows.length === 0) {
    throw new Error(`Deposit not found: ${params.depositId}`);
  }

  const deposit = depRes.rows[0];

  // 2. Validate institutional authority
  if (params.actorInstitutionId && params.actorInstitutionId !== deposit.institution_id) {
    throw new Error('UNAUTHORIZED_SUBMISSION: You cannot submit deposits for another institution.');
  }

  // 3. Validate mandatory fields
  if (!deposit.reference_number || !deposit.bank_name || !deposit.branch) {
    throw new Error('MANDATORY_FIELDS_MISSING: Reference number, bank name, and branch are mandatory.');
  }

  if (Number(deposit.amount) <= 0) {
    throw new Error('INVALID_AMOUNT: Deposit amount must be greater than zero.');
  }

  if (!deposit.issue_date || !deposit.maturity_date || !deposit.lock_in_end_date) {
    throw new Error('MANDATORY_DATES_MISSING: Issue date, maturity date, and lock-in date are mandatory.');
  }

  // 4. Validate document attachment
  const docRes = await db.query<{ count: string }>(`
    SELECT COUNT(*)::text as count FROM deposit_documents WHERE deposit_id = $1;
  `, [params.depositId]);

  const docCount = parseInt(docRes.rows[0]?.count || '0', 10);
  if (docCount === 0) {
    throw new Error('DOCUMENT_REQUIRED: At least one instrument receipt document must be uploaded before submission.');
  }

  // 5. State transition: Demanded -> Furnished
  const updatedDeposit = await transitionDepositState({
    depositId: params.depositId,
    nextState: 'Furnished',
    actorId: params.actorId,
    reason: params.submissionNotes || 'Institution submitted FDR instrument with uploaded document',
    metadata: {
      submission_source: 'INSTITUTION_SUBMITTED',
      documents_attached: docCount,
    },
  }, db);

  // 6. Record audit entry
  await recordAudit({
    actorId: params.actorId,
    action: 'FDR_INSTRUMENT_SUBMITTED',
    entityType: 'deposit',
    entityId: params.depositId,
    afterState: {
      state: 'Furnished',
      amount: deposit.amount,
      bank: deposit.bank_name,
      ref: deposit.reference_number,
      documentCount: docCount,
      source: 'INSTITUTION_SUBMITTED',
    },
    reason: params.submissionNotes || 'FDR instrument submitted by institution',
  }, db);

  return updatedDeposit;
}

/**
 * Resolves an open discrepancy. Requires a documented note and authorized officer role.
 * If all discrepancies are resolved, transitions deposit back to Furnished.
 */
export async function resolveDiscrepancy(
  params: ResolveDiscrepancyParams,
  dbClient?: PGlite
): Promise<{ id: string; status: string; resolution_note: string }> {
  const db = dbClient || await getDb();

  // 1. Verify user role
  const userRes = await db.query<{ role: string }>(`
    SELECT role FROM users WHERE id = $1;
  `, [params.resolverId]);

  if (userRes.rows.length === 0) {
    throw new Error(`User not found: ${params.resolverId}`);
  }

  const role = userRes.rows[0].role;
  const authorizedRoles = ['REGIONAL_OFFICER', 'VERIFICATION_OFFICER', 'AICTE_ADMINISTRATOR'];
  if (!authorizedRoles.includes(role)) {
    throw new Error('UNAUTHORIZED_RESOLVER: Discrepancies can only be resolved by authorized AICTE officers.');
  }

  if (!params.resolutionNote || params.resolutionNote.trim().length === 0) {
    throw new Error('RESOLUTION_NOTE_REQUIRED: A formal explanation note is mandatory to resolve a discrepancy.');
  }

  // 2. Fetch and update discrepancy
  const discRes = await db.query<{ id: string; field_name: string; submitted_value: string; confirmed_value: string }>(`
    SELECT id, field_name, submitted_value, confirmed_value FROM discrepancies 
    WHERE id = $1 AND deposit_id = $2;
  `, [params.discrepancyId, params.depositId]);

  if (discRes.rows.length === 0) {
    throw new Error(`Discrepancy record not found: ${params.discrepancyId}`);
  }

  const disc = discRes.rows[0];

  const updateRes = await db.query<{ id: string; status: string; resolution_note: string }>(`
    UPDATE discrepancies 
    SET status = 'resolved', resolution_note = $1, resolved_by = $2, resolved_at = CURRENT_TIMESTAMP
    WHERE id = $3
    RETURNING id, status, resolution_note;
  `, [params.resolutionNote, params.resolverId, params.discrepancyId]);

  // 3. Record audit entry
  await recordAudit({
    actorId: params.resolverId,
    action: 'DISCREPANCY_RESOLVED',
    entityType: 'discrepancy',
    entityId: params.discrepancyId,
    beforeState: { status: 'open', field: disc.field_name },
    afterState: { status: 'resolved', note: params.resolutionNote },
    reason: `Discrepancy on ${disc.field_name} resolved by ${role}: ${params.resolutionNote}`,
  }, db);

  // 4. Check if all discrepancies on the deposit are now resolved
  const openCountRes = await db.query<{ count: string }>(`
    SELECT COUNT(*)::text as count FROM discrepancies 
    WHERE deposit_id = $1 AND status = 'open';
  `, [params.depositId]);

  const remainingOpen = parseInt(openCountRes.rows[0]?.count || '0', 10);
  if (remainingOpen === 0) {
    // Transition Discrepancy -> Furnished
    await transitionDepositState({
      depositId: params.depositId,
      nextState: 'Furnished',
      actorId: params.resolverId,
      reason: `All open discrepancies resolved. Returning to Furnished state for verification review.`,
    }, db);
  }

  return updateRes.rows[0];
}

/**
 * Transitions deposit Furnished -> Verified.
 * Validates that zero open discrepancies exist.
 */
export async function verifyDeposit(
  params: VerifyDepositParams,
  dbClient?: PGlite
): Promise<Deposit> {
  const db = dbClient || await getDb();

  // 1. Verify user role
  const userRes = await db.query<{ role: string }>(`
    SELECT role FROM users WHERE id = $1;
  `, [params.officerId]);

  if (userRes.rows.length === 0) {
    throw new Error(`Officer not found: ${params.officerId}`);
  }

  const role = userRes.rows[0].role;
  const authorizedRoles = ['VERIFICATION_OFFICER', 'REGIONAL_OFFICER', 'AICTE_ADMINISTRATOR'];
  if (!authorizedRoles.includes(role)) {
    throw new Error('UNAUTHORIZED_VERIFIER: Only Verification Officers, Regional Officers or Administrators can verify deposits.');
  }

  // 2. Execute state transition: Furnished -> Verified
  const verifiedDeposit = await transitionDepositState({
    depositId: params.depositId,
    nextState: 'Verified',
    actorId: params.officerId,
    reason: params.notes,
  }, db);

  // 3. Record audit entry
  await recordAudit({
    actorId: params.officerId,
    action: 'DEPOSIT_VERIFIED',
    entityType: 'deposit',
    entityId: params.depositId,
    afterState: {
      state: 'Verified',
      verifiedBy: params.officerId,
      verifierRole: role,
    },
    reason: params.notes,
  }, db);

  return verifiedDeposit;
}
