---
name: e2e-scenarios
description: Use to write and run the six PS scenario tests (PS-1 to PS-6), the role-visibility tests and the seed data they use. Load from M3 onward and for any demo work.
---

# End-to-end scenarios

## Use when
Writing or running Playwright tests, seed scripts, or the demo script.

## Seed
- npm run seed creates synthetic institutions, one user per role, and deposits in each state, with a SYNTHETIC label on every record.
- Passwords come from environment variables. Refuse to seed with default passwords unless ALLOW_DEMO_DEFAULTS=true.
- The seed includes a discrepancy case, a deposit maturing in 7 days, a renewal chain, a blocked release, and a release needing second approval.

## Scenarios
- PS-1: institution submits; mock verification confirms; state reaches Verified.
- PS-2: an Active deposit inside the 60-day window becomes Expiring, and a 60-day alert appears; the 30-day alert appears on its day.
- PS-3: a deposit at 7 days produces an alert; a transport that fails three times escalates to the Regional Officer dashboard; on the maturity date it becomes Matured.
- PS-4: renewal creates a replacement with parent_deposit_id; once verified, the parent becomes Superseded.
- PS-5: submitted amount differs from confirmed amount; state goes to Discrepancy; Verify is blocked until a resolution note exists.
- PS-6: release from Matured is blocked with a reason; after clearances and quote, approval is granted; dual approval is enforced above the threshold.

## Role visibility
- An institution user sees only their institution.
- An auditor sees everything and has no write controls.
- A verifier cannot see the release approval control.

## Rules for tests
- Each scenario is a separate test that seeds its own state. No dependence on test order.
- Use the injected clock for date-based scenarios.
- Assert the audit entry for each state change, not only the UI text.

## Done when
PS-1 to PS-6 and the role tests pass in npm run gate.
