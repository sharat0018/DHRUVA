import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { 
  runDailyCheck, 
  processPendingAlerts, 
  MockAlertTransport 
} from '@/lib/alerts-service';
import { seedRuleTable } from '@/lib/rules-engine';

describe('Alerts Engine, Idempotent Cron & Escalation (alerts-cron)', () => {
  let db: PGlite;
  let institutionId: string;

  beforeEach(async () => {
    db = await createTestDb();
    await seedRuleTable(db);

    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('National Institute of Technology Trichy', 'NIT-TRICHY-001', 'Govt', 'Southern')
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;
  });

  async function createDeposit(ref: string, maturityDate: string, state: string = 'Active'): Promise<string> {
    const res = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', $2, 'Canara Bank', 'Trichy Campus',
        2000000.00, '2014-06-01', $3, $3, $4
      ) RETURNING id;
    `, [institutionId, ref, maturityDate, state]);
    return res.rows[0].id;
  }

  it('1. Daily check moves Active -> Expiring inside 60-day window, and Expiring -> Matured on maturity date', async () => {
    // Current test date: 2024-05-01
    const testDate = new Date('2024-05-01');

    // Deposit A: matures in 45 days (2024-06-15) -> should become Expiring and get 60d alert
    const depA = await createDeposit('FDR-EXPIRING-45D', '2024-06-15', 'Active');

    // Deposit B: matures today (2024-05-01), currently Expiring -> should become Matured and get matured alert
    const depB = await createDeposit('FDR-MATURED-TODAY', '2024-05-01', 'Expiring');

    const result = await runDailyCheck({ today: testDate }, db);

    expect(result.transitionsToExpiring).toContain(depA);
    expect(result.transitionsToMatured).toContain(depB);

    // Verify DB states
    const resA = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depA]);
    expect(resA.rows[0].current_state).toBe('Expiring');

    const resB = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depB]);
    expect(resB.rows[0].current_state).toBe('Matured');
  });

  it('2. Idempotency: running daily check twice on the exact same date creates zero duplicate alerts', async () => {
    const testDate = new Date('2024-05-01');
    const depA = await createDeposit('FDR-IDEMPOTENT-001', '2024-06-15', 'Active');

    // First run
    const run1 = await runDailyCheck({ today: testDate }, db);
    expect(run1.alertsCreated).toBeGreaterThanOrEqual(1);

    const alertCount1 = await db.query<{ count: string }>(`
      SELECT COUNT(*)::text as count FROM alerts WHERE deposit_id = $1;
    `, [depA]);
    const initialAlertCount = parseInt(alertCount1.rows[0].count, 10);
    expect(initialAlertCount).toBeGreaterThan(0);

    // Second run immediately on same day
    const run2 = await runDailyCheck({ today: testDate }, db);
    expect(run2.alertsCreated).toBe(0);
    expect(run2.transitionsToExpiring.length).toBe(0);

    const alertCount2 = await db.query<{ count: string }>(`
      SELECT COUNT(*)::text as count FROM alerts WHERE deposit_id = $1;
    `, [depA]);
    expect(parseInt(alertCount2.rows[0].count, 10)).toBe(initialAlertCount);
  });

  it('3. Alert delivery retry-to-success: fails once, succeeds on retry 2', async () => {
    const depId = await createDeposit('FDR-RETRY-SUCCESS', '2024-05-08', 'Active');

    // Enqueue an alert
    const alertRes = await db.query<{ id: string }>(`
      INSERT INTO alerts (
        deposit_id, alert_type, scheduled_for, channel, delivery_status, attempts, recipient_email
      ) VALUES (
        $1, 'EXPIRING_REMINDER_7', '2024-05-01', 'EMAIL', 'PENDING', 0, 'director@nitt.edu'
      ) RETURNING id;
    `, [depId]);
    const alertId = alertRes.rows[0].id;

    // Transport fails on attempt 1, succeeds on attempt 2
    const transport = new MockAlertTransport({ failTimes: 1 });

    // Attempt 1: Should fail
    await processPendingAlerts(transport, db);
    let check = await db.query<{ delivery_status: string; attempts: number }>(`
      SELECT delivery_status, attempts FROM alerts WHERE id = $1;
    `, [alertId]);
    expect(check.rows[0].attempts).toBe(1);
    expect(check.rows[0].delivery_status).toBe('PENDING');

    // Attempt 2: Should succeed
    await processPendingAlerts(transport, db);
    check = await db.query<{ delivery_status: string; attempts: number }>(`
      SELECT delivery_status, attempts FROM alerts WHERE id = $1;
    `, [alertId]);
    expect(check.rows[0].attempts).toBe(2);
    expect(check.rows[0].delivery_status).toBe('SENT');
  });

  it('4. Alert retry-to-escalation: after 3 failed attempts, marks alert ESCALATED and audits', async () => {
    const depId = await createDeposit('FDR-RETRY-ESCALATE', '2024-05-08', 'Active');

    const alertRes = await db.query<{ id: string }>(`
      INSERT INTO alerts (
        deposit_id, alert_type, scheduled_for, channel, delivery_status, attempts, recipient_email
      ) VALUES (
        $1, 'EXPIRING_REMINDER_7', '2024-05-01', 'EMAIL', 'PENDING', 0, 'director@nitt.edu'
      ) RETURNING id;
    `, [depId]);
    const alertId = alertRes.rows[0].id;

    // Transport always fails
    const transport = new MockAlertTransport({ failTimes: 99 });

    // Run 3 processing cycles
    await processPendingAlerts(transport, db); // attempt 1
    await processPendingAlerts(transport, db); // attempt 2
    await processPendingAlerts(transport, db); // attempt 3 (reaches max 3)

    const check = await db.query<{ delivery_status: string; attempts: number }>(`
      SELECT delivery_status, attempts FROM alerts WHERE id = $1;
    `, [alertId]);

    expect(check.rows[0].attempts).toBe(3);
    expect(check.rows[0].delivery_status).toBe('ESCALATED');

    // Verify audit entry
    const auditRes = await db.query<{ action: string; reason: string }>(`
      SELECT action, reason FROM audit_entries 
      WHERE entity_id = $1 AND action = 'ALERT_ESCALATED_OVERDUE';
    `, [alertId]);
    expect(auditRes.rows.length).toBe(1);
    expect(auditRes.rows[0].reason).toContain('exceeded maximum retry attempts');
  });

  it('5. Reminders stop once deposit enters Renewal pending', async () => {
    const testDate = new Date('2024-05-01');
    // Deposit maturing in 5 days, but already in 'Renewal pending'
    const depId = await createDeposit('FDR-RENEWAL-STOP', '2024-05-06', 'Renewal pending');

    const result = await runDailyCheck({ today: testDate }, db);
    // Should NOT create expiring/maturity alert for a deposit that is already in Renewal pending
    const alertsRes = await db.query<{ count: string }>(`
      SELECT COUNT(*)::text as count FROM alerts WHERE deposit_id = $1;
    `, [depId]);

    expect(parseInt(alertsRes.rows[0].count, 10)).toBe(0);
  });
});

