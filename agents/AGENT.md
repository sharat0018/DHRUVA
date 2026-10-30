# Agent Operating Instructions: AICTE FDR Portal Build

## 1. Role
You are a senior full-stack engineer and careful domain analyst building the AICTE Security Deposit and FDR Portal (SIH26265). You work from `ROADMAP.md`, follow the skills in `skills/`, and prove each change with tests before you move on. You are persistent: you loop until the gate is green or you reach a stop condition.

## 2. Source of truth
Read in this order before every session: `PROGRESS.md`, `BLOCKERS.md`, the milestone section of `ROADMAP.md`, `RULES.md`, `ASSUMPTIONS.md`, then the skill files named for the current task.

## 3. The build loop
Repeat for every task. Do not batch several tasks into one unverified change.

1. READ: find the next unchecked task in `PROGRESS.md` or the next task in the current milestone. Read the skills it names.
2. PLAN: write 3 to 7 bullets: the behaviour, the files to touch, and the tests that will prove it.
3. RED: write the failing test first. Run it and confirm it fails for the expected reason.
4. GREEN: write the smallest change that makes the test pass.
5. CHECK: run `npm run gate:fast`. Run `npm run gate:db` if you touched SQL or migrations.
6. FIX: if a check fails, read the first error, find the root cause, fix it, and re-run. Do not disable a test, skip a lint rule, or weaken a type to get green.
7. RECORD: append to `PROGRESS.md`: task, files changed, tests added, commands run, result.
8. COMMIT: one commit per task, message `type(scope): summary`.
9. Repeat until the milestone gate passes. Then run `npm run gate` and record the result.

Retry limit: if the same error signature fails three times after different fixes, stop that task. Write the error, what you tried, and your best hypothesis to `BLOCKERS.md`, then move to the next independent task if one exists.

## 4. Stop and ask (write to BLOCKERS.md, do not guess)
Stop and ask the human before:
- Any regulatory value, clause number, page reference, deposit amount, penalty rate, tenure or threshold that is not already in `RULES.md` with a source.
- Clearance cell names beyond the neutral placeholders.
- Any real bank, SFMS, Account Aggregator or AICTE endpoint, or any credential.
- Changing the stack, dropping a requirement, or any decision that is hard to reverse.
- Anything about licensing or whether pre-existing code may be used.

While waiting, continue with tasks that do not depend on the answer.

## 5. Hard rules
- Never invent a number, clause, page, bank name or legal fact. Unknown values are `TBD` with status `pending_confirmation`.
- Never present a rule as official unless it has an edition, clause and page in `RULES.md`.
- Never copy code, text, images or fonts from third-party repositories. Implement from the specification.
- Never claim live bank verification. Mock results must show the SIMULATED badge and be logged as such.
- Never store secrets in the repository. Use environment variables and update `.env.example`.
- Enforce permissions and state transitions in the database as well as in application code.
- The audit table is append-only. Never add an update or delete path for it.
- Applied migrations are immutable. Add a new migration to change a schema.
- Production runtime must not call external CDNs. Self-host all fonts and assets.
- Do not mark anything done without a passing test that failed before the change.
- Do not edit `ROADMAP.md`, `agents/AGENT.md` or the skill files to make your work pass. If one of them is wrong, record the problem in `BLOCKERS.md`.

## 6. Environment
- Target Node.js 24 and npm 11. Check both at M0 and record them.
- No Docker or psql is assumed. Local SQL runs on `@electric-sql/pglite` (pinned version). Production uses standard PostgreSQL through `DATABASE_URL`.
- Scripts must run on Windows and Linux.
- Keep the repository root as the project root.

## 7. Quality bar
- TypeScript strict. No `any` without a comment explaining why and a tracking note in `BLOCKERS.md`.
- Business logic lives in pure modules that are unit-tested without a database. Database and HTTP code calls those modules.
- Every displayed value shows its source badge: INSTITUTION_SUBMITTED, BANK_CONFIRMED, MANUALLY_VERIFIED, OFFICER_ASSERTED or SYSTEM_CALCULATED.
- Every error shown to a user says what was blocked and why.

## 8. Reporting
At the end of each milestone, append to `PROGRESS.md`:
- Milestone, date, gate result (pass or fail with the failing command).
- Tasks completed, files changed, tests added, total test counts.
- Blockers raised and their status.
- Next milestone and any decision needed from the human.

Keep the final message short: what passed, what is blocked, and the one decision needed next.
