---
name: test-loop
description: Use for every change to the codebase. Defines the red-green-check loop, the gate commands, how to read failures, and when to stop. Load this first in every session.
---

# Test loop

## Use when
Any code, SQL, migration, configuration or test change.

## Procedure
1. Confirm the gate scripts exist: gate:fast, gate:db, gate. If they are missing, you are in M0 or M1 and must create them before feature work.
2. Write the failing test first. Run only that test. Confirm it fails for the reason you expect, not because of a typo or import error.
3. Make the smallest change that passes it.
4. Run npm run gate:fast. Run npm run gate:db if SQL changed.
5. Read the first failing line, not the last. Fix the root cause.
6. When a task is complete, run npm run gate at milestone end before recording the milestone as done.

## Triage
- Type error: fix the type or the data flow. Do not cast to any.
- Lint error: fix the code. Add a disable comment only if the rule is genuinely wrong, and explain it in BLOCKERS.md.
- SQL error: check migration order, then the RLS policy, then the role used by the test shim.
- Flaky test: find the shared state or time dependency. Inject the clock. Never retry until green.
- Build error mentioning fonts or network: self-host the font file. Do not add a CDN.

## Stop rules
- Three failed attempts on the same error signature: write to BLOCKERS.md and move on.
- A test that fails for a reason outside the task: record it and stop that task.

## Done when
The gate for the current milestone is green on a clean install, and PROGRESS.md has the entry.
