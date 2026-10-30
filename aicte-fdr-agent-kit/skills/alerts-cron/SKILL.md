---
name: alerts-cron
description: Use for the daily check job, reminder windows, alert creation, retries, escalation and idempotency. Load before changing the cron endpoint or alert tables.
---

# Alerts, cron and escalation

## Use when
The daily job, alert generation, delivery attempts, or escalation to the Regional Officer.

## Daily job
- Endpoint: /api/cron/daily-check. Protect it with a secret from an environment variable. Reject calls without a valid secret.
- Accepts an injected "today" for tests. Production uses the server date, with the timezone set in configuration (IST for India).
- Steps, in order: move Active to Expiring when inside reminder_days_t1; move Expiring to Matured when today is on or after maturity; create alerts for each window (t1, t2, t3) not already sent.
- Every state change goes through the state machine and writes an audit entry.

## Idempotency
- A unique key on (deposit_id, alert_type, window) prevents duplicates.
- Running the job twice on the same day must create no new alerts and no new state changes. Test this explicitly.

## Delivery and retries
- Channel: email through a transport interface. Development uses a file or console transport. SMS sits behind ENABLE_SMS_NOTIFICATIONS=false.
- Each attempt increments attempts and records delivery_status.
- Retry until alert_max_attempts (from the rule table). After that, set FAILED_ESCALATED and list the alert on the Regional Officer dashboard.
- Test: a transport that fails twice then succeeds ends as sent; one that always fails ends as escalated.

## Escalation
- Overdue actions (for example, a renewal not started a set number of days before maturity) escalate to the named owner. The day count comes from the rule table and is pending_confirmation.
- Reminders stop once the deposit is Renewal pending, Superseded, Released or Rejected.

## Done when
Idempotency, retry-to-success, retry-to-escalation and stop-on-renewal tests pass, and the PS-2 and PS-3 scenarios are green.
