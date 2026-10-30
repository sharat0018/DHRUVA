---
name: rules-engine
description: Use for any rate, penalty, deadline, reminder window, threshold, clearance cell name or refund formula. Covers versioning, pending status, clause requirements and the refund quote structure.
---

# Rules engine

## Use when
Any value that comes from AICTE rules, or any value the team chose as a placeholder.

## Principles
- No regulatory value lives in code. Every value is a row in the rules table, and a matching entry exists in RULES.md.
- Each row has: rule_key, value, unit, scope, edition, clause, page, effective_from, effective_to, status, source_note, approved_by.
- Status values: pending_confirmation, active, retired.
- A rule with no clause and page can exist only as pending_confirmation. It cannot be activated.
- Only an AICTE_ADMINISTRATOR may set a rule to active. The change writes an audit entry.
- Existing deposits keep the rule version that applied when the relevant step happened. Store the rule version id on the record.

## Seeding
- Penalty figures recorded from handbook snippets: 10% and 50% (APH 2020-21), 10% and 20% (APH 2024-27). Each row needs edition, clause and page after someone has read the handbook page. Until then, status is pending_confirmation.
- Clearance cells: clearance_cell_a, clearance_cell_b, clearance_cell_c, all pending_confirmation, with neutral names only.
- Dual-approval threshold: release_dual_approval_threshold_inr, placeholder value of 5000000 INR, pending_confirmation, and the source_note says the team chose it.
- Reminder windows: reminder_days_t1 = 60, reminder_days_t2 = 30, reminder_days_t3 = 7, pending_confirmation.
- Retry limit: alert_max_attempts = 3, pending_confirmation.
- Do not seed a tenure (8 or 10 years) as active unless a clause is recorded.

## Refund quote structure
Model the quote as components, each with its own rule key and status. Do not combine them into one constant.
- principal: from the deposit record.
- accrued_interest: computed from the interest basis rule. Basis is pending_confirmation.
- late_submission_penalty: applies to late submission. Do not deduct it at release unless a clause says it applies at release.
- early_release_deduction: applies only when released before the statutory lock-in. Rule is pending_confirmation.
- refund_amount = principal + accrued_interest minus each deduction that its rule marks as applicable at release.
Each component records its rule version id. The quote snapshot is stored as JSON at approval.

## Tests
- Versioning: a rule change creates a new version and does not alter existing snapshots.
- A pending rule cannot be activated without clause and page.
- Threshold boundary: one test at threshold minus one rupee and one at threshold plus one rupee, to prove the comparison direction.
- The quote snapshot is unchanged after a later rule change.
- Each component can be switched off by its rule, and the total updates accordingly.

## Done when
RULES.md lists every rule key used in code, every key has a status, and the boundary tests pass.
