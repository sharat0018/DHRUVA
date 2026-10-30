import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { recordAudit } from './audit';
import { transitionDepositState } from './state-machine';
import { getRuleVersion } from './rules-engine';
import { AlertType, AlertDeliveryStatus, Deposit } from './types';

export interface AlertRecord {
  id: string;
  deposit_id: string;
  alert_type: AlertType;
  scheduled_for: string;
  sent_at?: string | null;
  channel: string;
  delivery_status: AlertDeliveryStatus;
  attempts: number;
  recipient_email: string;
  last_error?: string | null;
}

export interface AlertTransport {
  send(alert: AlertRecord): Promise<{ success: boolean; error?: string }>;
}

export class MockAlertTransport implements AlertTransport {
  private failTimes: number;
  private attemptCount = 0;

  constructor(options: { failTimes?: number } = {}) {
    this.failTimes = options.failTimes ?? 0;
  }

  async send(alert: AlertRecord): Promise<{ success: boolean; error?: string }> {
    this.attemptCount++;
    if (this.attemptCount <= this.failTimes) {
      return {
        success: false,
        error: `Simulated SMTP delivery failure (attempt ${this.attemptCount} of ${this.failTimes})`,
      };
    }
    return { success: true };
  }
}

export class ConsoleAlertTransport implements AlertTransport {
  async send(alert: AlertRecord): Promise<{ success: boolean; error?: string }> {
    console.log(`[ALERT DISPATCH via ${alert.channel}] To: ${alert.recipient_email} | Type: ${alert.alert_type} | Deposit: ${alert.deposit_id}`);
    return { success: true };
  }
}

export interface DailyCheckOptions {
  today?: Date;
  cronSecret?: string;
}

export interface DailyCheckResult {
  evaluatedAt: string;
  transitionsToExpiring: string[];
  transitionsToMatured: string[];
  alertsCreated: number;
}

/**
 * Runs the daily idempotent check job.
 * Transitions Active -> Expiring, Expiring -> Matured, and enqueues reminder alerts.
 */
export async function runDailyCheck(
  options: DailyCheckOptions = {},
  dbClient?: PGlite
): Promise<DailyCheckResult> {
  const db = dbClient || await getDb();
  const today = options.today || new Date();
  const todayStr = today.toISOString().split('T')[0];

  // 1. Fetch reminder window thresholds from rule table
  const t1Rule = await getRuleVersion('reminder_window_days_tier1', undefined, today, db);
  const t2Rule = await getRuleVersion('reminder_window_days_tier2', undefined, today, db);
  const t3Rule = await getRuleVersion('reminder_window_days_tier3', undefined, today, db);

  const t1Days = Number(t1Rule?.value || 60);
  const t2Days = Number(t2Rule?.value || 30);
  const t3Days = Number(t3Rule?.value || 7);

  const transitionsToExpiring: string[] = [];
  const transitionsToMatured: string[] = [];
  let alertsCreated = 0;

  // 2. Fetch all active/expiring/matured deposits that require checking
  const depositsRes = await db.query<Deposit & { recipient_email: string }>(`
    SELECT d.*, COALESCE(u.email, 'institution-admin@aicte.gov.in') as recipient_email
    FROM deposits d
    LEFT JOIN users u ON u.institution_id = d.institution_id AND u.role = 'INSTITUTION_USER'
    WHERE d.current_state IN ('Active', 'Expiring', 'Matured');
  `);

  for (const dep of depositsRes.rows) {
    const maturity = new Date(dep.maturity_date);
    const diffTime = maturity.getTime() - today.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // A. Transition Active -> Expiring if within t1 window and maturity is in future
    if (dep.current_state === 'Active' && daysRemaining <= t1Days && daysRemaining > 0) {
      await transitionDepositState({
        depositId: dep.id,
        nextState: 'Expiring',
        reason: `Deposit reached ${daysRemaining} days before maturity date (${dep.maturity_date})`,
      }, db);
      transitionsToExpiring.push(dep.id);
    }

    // B. Transition Expiring -> Matured if today >= maturity date
    if ((dep.current_state === 'Expiring' || dep.current_state === 'Active') && daysRemaining <= 0) {
      // If currently Active, step through Expiring first if needed or transition to Matured
      if (dep.current_state === 'Active') {
        await transitionDepositState({
          depositId: dep.id,
          nextState: 'Expiring',
          reason: 'Advancing Active deposit to Expiring prior to maturity',
        }, db);
      }

      await transitionDepositState({
        depositId: dep.id,
        nextState: 'Matured',
        reason: `Maturity date (${dep.maturity_date}) reached on ${todayStr}`,
      }, db);
      transitionsToMatured.push(dep.id);
    }

    // C. Determine matching alert type
    let targetAlertType: AlertType | null = null;
    if (daysRemaining <= 0) {
      targetAlertType = 'MATURED_NOTICE';
    } else if (daysRemaining <= t3Days) {
      targetAlertType = 'EXPIRING_REMINDER_7';
    } else if (daysRemaining <= t2Days) {
      targetAlertType = 'EXPIRING_REMINDER_30';
    } else if (daysRemaining <= t1Days) {
      targetAlertType = 'EXPIRING_REMINDER_60';
    }

    // D. Idempotently enqueue alert if matching and not already recorded
    if (targetAlertType) {
      const existingAlert = await db.query(`
        SELECT id FROM alerts 
        WHERE deposit_id = $1 AND alert_type = $2;
      `, [dep.id, targetAlertType]);

      if (existingAlert.rows.length === 0) {
        await db.query(`
          INSERT INTO alerts (
            deposit_id, alert_type, scheduled_for, channel, delivery_status, attempts, recipient_email
          ) VALUES (
            $1, $2, $3, 'EMAIL', 'PENDING', 0, $4
          );
        `, [dep.id, targetAlertType, todayStr, dep.recipient_email]);
        alertsCreated++;
      }
    }
  }

  return {
    evaluatedAt: today.toISOString(),
    transitionsToExpiring,
    transitionsToMatured,
    alertsCreated,
  };
}

/**
 * Processes pending alerts, dispatches via the provided transport, and manages retries/escalations.
 */
export async function processPendingAlerts(
  transport: AlertTransport,
  dbClient?: PGlite
): Promise<{ sent: number; failed: number; escalated: number }> {
  const db = dbClient || await getDb();

  // Fetch max attempts rule (default: 3)
  const maxAttemptsRule = await getRuleVersion('alert_max_retry_attempts', undefined, new Date(), db);
  const maxAttempts = Number(maxAttemptsRule?.value || 3);

  const pendingRes = await db.query<AlertRecord>(`
    SELECT * FROM alerts 
    WHERE delivery_status = 'PENDING' AND attempts < $1
    ORDER BY created_at ASC;
  `, [maxAttempts]);

  let sent = 0;
  let failed = 0;
  let escalated = 0;

  for (const alert of pendingRes.rows) {
    const res = await transport.send(alert);
    const newAttempts = alert.attempts + 1;

    if (res.success) {
      await db.query(`
        UPDATE alerts 
        SET delivery_status = 'SENT', sent_at = CURRENT_TIMESTAMP, attempts = $1, last_error = NULL
        WHERE id = $2;
      `, [newAttempts, alert.id]);

      await recordAudit({
        action: 'ALERT_DISPATCHED',
        entityType: 'alert',
        entityId: alert.id,
        afterState: { alertType: alert.alert_type, recipient: alert.recipient_email, attempts: newAttempts },
        reason: `Alert ${alert.alert_type} delivered successfully on attempt ${newAttempts}`,
      }, db);

      sent++;
    } else {
      const willEscalate = newAttempts >= maxAttempts;
      const nextStatus: AlertDeliveryStatus = willEscalate ? 'ESCALATED' : 'PENDING';

      await db.query(`
        UPDATE alerts 
        SET delivery_status = $1, attempts = $2, last_error = $3
        WHERE id = $4;
      `, [nextStatus, newAttempts, res.error || 'Delivery failed', alert.id]);

      if (willEscalate) {
        await recordAudit({
          action: 'ALERT_ESCALATED_OVERDUE',
          entityType: 'alert',
          entityId: alert.id,
          beforeState: { status: 'PENDING', attempts: alert.attempts },
          afterState: { status: 'ESCALATED', attempts: newAttempts, error: res.error },
          reason: `Alert delivery failed and exceeded maximum retry attempts (${maxAttempts}). Escalated to Regional Officer dashboard.`,
        }, db);
        escalated++;
      } else {
        failed++;
      }
    }
  }

  return { sent, failed, escalated };
}

