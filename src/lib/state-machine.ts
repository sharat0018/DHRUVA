import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { recordAudit } from './audit';
import { Deposit, DepositState } from './types';

// Strict matrix of allowed transitions defined by Specification Section 4
export const ALLOWED_TRANSITIONS: Record<DepositState, DepositState[]> = {
  'Demanded': ['Furnished'],
  'Furnished': ['Discrepancy', 'Verified', 'Rejected'],
  'Discrepancy': ['Furnished'],
  'Verified': ['Active', 'Superseded'],
  'Active': ['Expiring', 'Renewal pending', 'Superseded'],
  'Expiring': ['Matured', 'Renewal pending'],
  'Matured': ['Renewal pending', 'Release requested'],
  'Renewal pending': ['Verified', 'Superseded'],
  'Superseded': [], // Terminal state for replaced deposits
  'Release requested': ['Cleared', 'Rejected'],
  'Cleared': ['Approved'],
  'Approved': ['Released'],
  'Released': [], // Terminal state
  'Rejected': ['Demanded'], // Resubmission path
};

/**
 * Checks whether a given transition is permitted by the state machine.
 */
export function isAllowedTransition(from: DepositState, to: DepositState): boolean {
  const allowedNext = ALLOWED_TRANSITIONS[from];
  return Array.isArray(allowedNext) && allowedNext.includes(to);
}

/**
 * Returns all valid next states for a given state.
 */
export function getAllowedNextStates(current: DepositState): DepositState[] {
  return ALLOWED_TRANSITIONS[current] || [];
}

export interface TransitionDepositParams {
  depositId: string;
  nextState: DepositState;
  actorId?: string | null;
  actorRole?: string | null;
  reason: string;
  metadata?: Record<string, any>;
  skipDiscrepancyCheck?: boolean; // Only for system migrations
}

/**
 * Executes a governed state transition on a deposit.
 * Validates the transition, checks domain conditions, updates the record, and records audit trail.
 */
export async function transitionDepositState(
  params: TransitionDepositParams,
  dbClient?: PGlite
): Promise<Deposit> {
  const db = dbClient || await getDb();

  // Fetch current deposit state
  const depositRes = await db.query<Deposit>(`
    SELECT * FROM deposits WHERE id = $1;
  `, [params.depositId]);

  if (depositRes.rows.length === 0) {
    throw new Error(`Deposit not found: ${params.depositId}`);
  }

  const deposit = depositRes.rows[0];
  const currentState = deposit.current_state;
  const targetState = params.nextState;

  // 1. Validate State Machine Transition
  if (!isAllowedTransition(currentState, targetState)) {
    // Audit unauthorized attempt immediately
    await recordAudit({
      actorId: params.actorId,
      action: 'UNAUTHORIZED_STATE_TRANSITION_ATTEMPT',
      entityType: 'deposit',
      entityId: params.depositId,
      beforeState: { state: currentState },
      afterState: { attemptedState: targetState },
      reason: `Blocked transition attempt from ${currentState} to ${targetState}: ${params.reason}`,
    }, db);

    throw new Error(
      `Illegal deposit state transition from '${currentState}' to '${targetState}'. This attempt has been logged.`
    );
  }

  // 2. Validate Domain Pre-conditions

  // When moving to 'Verified', ensure zero open discrepancies exist
  if (targetState === 'Verified' && !params.skipDiscrepancyCheck) {
    const discRes = await db.query<{ count: string }>(`
      SELECT COUNT(*)::text as count FROM discrepancies 
      WHERE deposit_id = $1 AND status = 'open';
    `, [params.depositId]);

    const openCount = parseInt(discRes.rows[0]?.count || '0', 10);
    if (openCount > 0) {
      throw new Error(
        `Cannot verify deposit with ${openCount} open discrepancy/discrepancies. All discrepancies must be resolved first.`
      );
    }
  }

  // 3. Execute State Update
  const updateRes = await db.query<Deposit>(`
    UPDATE deposits 
    SET current_state = $1, updated_at = CURRENT_TIMESTAMP
    WHERE id = $2
    RETURNING *;
  `, [targetState, params.depositId]);

  const updatedDeposit = updateRes.rows[0];

  // 4. Record Audit Entry
  await recordAudit({
    actorId: params.actorId,
    action: `TRANSITION_${currentState.toUpperCase().replace(/\s+/g, '_')}_TO_${targetState.toUpperCase().replace(/\s+/g, '_')}`,
    entityType: 'deposit',
    entityId: params.depositId,
    beforeState: { state: currentState },
    afterState: { state: targetState, ...params.metadata },
    reason: params.reason,
  }, db);

  return updatedDeposit;
}

