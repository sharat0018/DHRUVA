---
name: release-workflow
description: Use for release and refund requests, prerequisite checks, clearance cells, quote freezing, approvals, separation of duties and dual approval above the threshold.
---

# Release workflow

## Use when
Any change to release requests, clearances, quotes, approvals or release prerequisites.

## Prerequisites (checked before a request is accepted)
Block with a specific reason for each unmet condition:
- The deposit is Matured.
- The NOC document is uploaded and its hash verifies.
- No open discrepancy on the deposit.
- No alert in FAILED_ESCALATED for the deposit, unless an officer has resolved it.
- The refund quote can be computed from active rules. If a required rule is pending_confirmation, the quote is marked "cannot finalise: rule pending" and the request is blocked.

## Clearances
- Required cells come from the rule table: clearance_cell_a, b and c, each pending_confirmation.
- Each cell records a decision (CLEARED or REJECTED), a decider, a time and a note.
- Cleared requires every active cell to be CLEARED. Any REJECTED moves the request to Rejected with the reason.
- The clearance decider must not be the requester.

## Approval and quote freeze
- Approval moves Cleared to Approved. In the same transaction, freeze the quote snapshot as JSON with each component, its rule version and the computed total.
- Later rule changes must not alter the snapshot. Test this.
- Above release_dual_approval_threshold_inr (strictly greater than), a second approval by a different release approver is required before Approved.
- The approver must not be the verifier of that deposit. Enforce in the service and in SQL.
- The two approvers must be different people.

## Released
- Released records completion. It does not transfer money. Write no code that calls a payment system.

## Tests
- Each prerequisite block returns its specific reason.
- Cleared requires all three cells; any rejection rejects the request.
- The quote freeze survives a rule change.
- Dual approval: one approval above threshold does not reach Approved; two distinct approvals do. At exactly the threshold, no second approval is needed; at threshold plus one rupee, it is.
- The verifier cannot approve their own deposit. The same person cannot give both approvals.
- PS-6 end to end: a blocked release shows the reason; once everything is satisfied, the release completes.

## Done when
All tests above pass and PS-6 is green.
