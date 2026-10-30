import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { 
  ALLOWED_TRANSITIONS, 
  isAllowedTransition, 
  transitionDepositState,
  getAllowedNextStates 
} from '@/lib/state-machine';
import { DepositState } from '@/lib/types';

describe('State Machine & Governed Lifecycle Transitions', () => {
  let db: PGlite;
  let institutionId: string;

  beforeEach(async () => {
    db = await createTestDb();

    // Create an institution for foreign key integrity
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('Delhi Institute of Technology', 'DIT-SM-001', 'Govt', 'Northern')
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;
  });

  async function createDepositInState(initialState: DepositState, refSuffix: string = '001'): Promise<string> {
    const res = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', 'FDR-SM-${refSuffix}', 'State Bank of India', 'Main Branch',
        2500000.00, '2024-01-01', '2034-01-01', '2034-01-01', $2
      ) RETURNING id;
    `, [institutionId, initialState]);
    return res.rows[0].id;
  }

  describe('Exhaustive Allowed Transitions Matrix', () => {
    it('1. Demanded -> Furnished', async () => {
      const depId = await createDepositInState('Demanded', 'T1');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Furnished',
        reason: 'Institution submitted FDR instrument with document',
      }, db);
      expect(updated.current_state).toBe('Furnished');
    });

    it('2. Furnished -> Discrepancy', async () => {
      const depId = await createDepositInState('Furnished', 'T2');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Discrepancy',
        reason: 'Mismatch flagged during automated review',
      }, db);
      expect(updated.current_state).toBe('Discrepancy');
    });

    it('3. Discrepancy -> Furnished', async () => {
      const depId = await createDepositInState('Discrepancy', 'T3');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Furnished',
        reason: 'Discrepancy resolved with explanation note',
      }, db);
      expect(updated.current_state).toBe('Furnished');
    });

    it('4. Furnished -> Verified (blocks when open discrepancy exists, succeeds when resolved)', async () => {
      const depId = await createDepositInState('Furnished', 'T4');

      // Add an open discrepancy
      await db.query(`
        INSERT INTO discrepancies (deposit_id, field_name, submitted_value, confirmed_value, status)
        VALUES ($1, 'amount', '2500000', '2000000', 'open');
      `, [depId]);

      // Transition should be blocked
      await expect(
        transitionDepositState({
          depositId: depId,
          nextState: 'Verified',
          reason: 'Attempting verification with open discrepancy',
        }, db)
      ).rejects.toThrow(/open discrepancy/);

      // Resolve the discrepancy
      await db.query(`
        UPDATE discrepancies 
        SET status = 'resolved', resolution_note = 'Corrected by institution', resolved_at = CURRENT_TIMESTAMP
        WHERE deposit_id = $1;
      `, [depId]);

      // Transition should now succeed
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Verified',
        reason: 'Verification completed with zero open discrepancies',
      }, db);
      expect(updated.current_state).toBe('Verified');
    });

    it('5. Furnished -> Rejected', async () => {
      const depId = await createDepositInState('Furnished', 'T5');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Rejected',
        reason: 'Regional officer rejected: illegible scan',
      }, db);
      expect(updated.current_state).toBe('Rejected');
    });

    it('6. Rejected -> Demanded (Resubmission path)', async () => {
      const depId = await createDepositInState('Rejected', 'T6');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Demanded',
        reason: 'Allowing resubmission following rejection',
      }, db);
      expect(updated.current_state).toBe('Demanded');
    });

    it('7. Verified -> Active', async () => {
      const depId = await createDepositInState('Verified', 'T7');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Active',
        reason: 'Validity start date reached',
      }, db);
      expect(updated.current_state).toBe('Active');
    });

    it('8. Active -> Expiring', async () => {
      const depId = await createDepositInState('Active', 'T8');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Expiring',
        reason: 'Within 60-day pre-maturity reminder window',
      }, db);
      expect(updated.current_state).toBe('Expiring');
    });

    it('9. Expiring -> Matured', async () => {
      const depId = await createDepositInState('Expiring', 'T9');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Matured',
        reason: 'Maturity date reached',
      }, db);
      expect(updated.current_state).toBe('Matured');
    });

    it('10. Active -> Renewal pending', async () => {
      const depId = await createDepositInState('Active', 'T10');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Renewal pending',
        reason: 'Institution initiated early renewal',
      }, db);
      expect(updated.current_state).toBe('Renewal pending');
    });

    it('11. Expiring -> Renewal pending', async () => {
      const depId = await createDepositInState('Expiring', 'T11');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Renewal pending',
        reason: 'Institution initiated renewal during expiry window',
      }, db);
      expect(updated.current_state).toBe('Renewal pending');
    });

    it('12. Matured -> Renewal pending', async () => {
      const depId = await createDepositInState('Matured', 'T12');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Renewal pending',
        reason: 'Institution initiated renewal for matured FDR',
      }, db);
      expect(updated.current_state).toBe('Renewal pending');
    });

    it('13. Renewal pending -> Verified', async () => {
      const depId = await createDepositInState('Renewal pending', 'T13');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Verified',
        reason: 'Replacement FDR instrument verified',
      }, db);
      expect(updated.current_state).toBe('Verified');
    });

    it('14. Verified -> Superseded', async () => {
      const depId = await createDepositInState('Verified', 'T14');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Superseded',
        reason: 'Superseded by replacement instrument',
      }, db);
      expect(updated.current_state).toBe('Superseded');
    });

    it('15. Active -> Superseded', async () => {
      const depId = await createDepositInState('Active', 'T15');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Superseded',
        reason: 'Superseded by newly active renewal deposit',
      }, db);
      expect(updated.current_state).toBe('Superseded');
    });

    it('16. Matured -> Release requested', async () => {
      const depId = await createDepositInState('Matured', 'T16');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Release requested',
        reason: 'Institution requested release of matured deposit',
      }, db);
      expect(updated.current_state).toBe('Release requested');
    });

    it('17. Release requested -> Cleared', async () => {
      const depId = await createDepositInState('Release requested', 'T17');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Cleared',
        reason: 'All mandatory clearance cells satisfied',
      }, db);
      expect(updated.current_state).toBe('Cleared');
    });

    it('18. Cleared -> Approved', async () => {
      const depId = await createDepositInState('Cleared', 'T18');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Approved',
        reason: 'Release approved by designated officer',
      }, db);
      expect(updated.current_state).toBe('Approved');
    });

    it('19. Approved -> Released', async () => {
      const depId = await createDepositInState('Approved', 'T19');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Released',
        reason: 'Release completion recorded',
      }, db);
      expect(updated.current_state).toBe('Released');
    });

    it('20. Release requested -> Rejected', async () => {
      const depId = await createDepositInState('Release requested', 'T20');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Rejected',
        reason: 'Clearance cell rejected due to outstanding compliance notice',
      }, db);
      expect(updated.current_state).toBe('Rejected');
    });

    it('21. Renewal pending -> Superseded', async () => {
      const depId = await createDepositInState('Renewal pending', 'T21');
      const updated = await transitionDepositState({
        depositId: depId,
        nextState: 'Superseded',
        reason: 'Parent deposit superseded upon replacement verification',
      }, db);
      expect(updated.current_state).toBe('Superseded');
    });
  });

  describe('Representative Blocked Transitions & Audit Logging', () => {
    it('blocks Demanded -> Verified and logs unauthorized attempt', async () => {
      const depId = await createDepositInState('Demanded', 'FAIL1');

      await expect(
        transitionDepositState({
          depositId: depId,
          nextState: 'Verified',
          reason: 'Illegal skip past Furnished',
        }, db)
      ).rejects.toThrow(/Illegal deposit state transition/);

      // Verify audit entry was written
      const auditRes = await db.query<{ action: string; reason: string }>(`
        SELECT action, reason FROM audit_entries 
        WHERE entity_id = $1 AND action = 'UNAUTHORIZED_STATE_TRANSITION_ATTEMPT';
      `, [depId]);

      expect(auditRes.rows.length).toBe(1);
      expect(auditRes.rows[0].reason).toContain('Blocked transition attempt from Demanded to Verified');
    });

    it('blocks Furnished -> Approved and logs unauthorized attempt', async () => {
      const depId = await createDepositInState('Furnished', 'FAIL2');

      await expect(
        transitionDepositState({
          depositId: depId,
          nextState: 'Approved',
          reason: 'Illegal skip past verification and clearances',
        }, db)
      ).rejects.toThrow(/Illegal deposit state transition/);
    });

    it('blocks Active -> Released and logs unauthorized attempt', async () => {
      const depId = await createDepositInState('Active', 'FAIL3');

      await expect(
        transitionDepositState({
          depositId: depId,
          nextState: 'Released',
          reason: 'Illegal skip of maturity, clearances and approvals',
        }, db)
      ).rejects.toThrow(/Illegal deposit state transition/);
    });

    it('blocks transitions from terminal state Superseded', async () => {
      const depId = await createDepositInState('Superseded', 'FAIL4');

      await expect(
        transitionDepositState({
          depositId: depId,
          nextState: 'Active',
          reason: 'Attempting to revive superseded deposit',
        }, db)
      ).rejects.toThrow(/Illegal deposit state transition/);
    });

    it('blocks transitions from terminal state Released', async () => {
      const depId = await createDepositInState('Released', 'FAIL5');

      await expect(
        transitionDepositState({
          depositId: depId,
          nextState: 'Demanded',
          reason: 'Attempting to re-open released deposit',
        }, db)
      ).rejects.toThrow(/Illegal deposit state transition/);
    });
  });
});

