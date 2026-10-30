---
name: state-machine
description: Use when implementing or changing deposit lifecycle states, transitions, guards, discrepancy handling, renewal chains or superseding. The single source for which transitions are legal.
---

# Deposit state machine

## Use when
Any change that moves a deposit between states, or adds a guard to a transition.

## Design
- Implement as a pure module, for example src/domain/lifecycle/transitions.ts, with no database or HTTP imports.
- Export the 14 states as a string-literal union and a TRANSITIONS table: from-state, to-state, allowed role(s), required evidence, guard name.
- Export applyTransition(deposit, to, actor, context). It returns either the updated deposit plus audit payload, or a typed rejection with a reason code.
- The database layer repeats the critical constraints: only allowed state values, and a trigger or check that only allowed pairs can be written. The application layer is not the only defence.

## Allowed transitions (from the specification; do not add others)
- Demanded to Furnished: institution submits with mandatory fields and a document.
- Furnished to Discrepancy: automatic check or officer finds a mismatch.
- Discrepancy to Furnished: discrepancy resolved with a note.
- Furnished to Verified: verifier records a result with evidence; zero open discrepancies required.
- Furnished to Rejected: regional officer rejects with a reason.
- Rejected to Demanded: resubmission.
- Verified to Active: validity start date reached.
- Active to Expiring: inside the first reminder window before maturity.
- Expiring to Matured: maturity date passed.
- Active, Expiring or Matured to Renewal pending: institution starts renewal.
- Renewal pending to Verified: replacement verified; replacement gets parent_deposit_id.
- Verified (or Active, for the replacement) causes the parent to move to Superseded.
- Matured to Release requested.
- Release requested to Cleared: all clearance cells cleared.
- Cleared to Approved: approver approves; quote frozen.
- Approved to Released: completion recorded.
- Release requested to Rejected: any clearance or approver rejects with a reason.

## Tests you must write
- One test per allowed transition: succeeds, writes the audit payload, checks the actor role.
- Representative blocked transitions: Demanded to Verified, Matured to Active, Released to anything, Superseded to Active. Each returns a reason code and produces an UNAUTHORIZED_STATE_TRANSITION_ATTEMPT payload.
- Guard tests: verification blocked while a discrepancy is open; release blocked from any state except Matured.

## Pitfalls
- Expiring must never be set by a UI action. Only the daily job or a time-based guard may set it.
- Rejected is not terminal for the institution; resubmission returns to Demanded.
- Superseding must not happen until the replacement is Verified.

## Done when
Every allowed transition and the blocked examples have tests, and the database constraint test shows an illegal pair is refused.
