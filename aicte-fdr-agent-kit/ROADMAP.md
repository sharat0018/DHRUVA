# AICTE Security Deposit & FDR Portal (SIH26265): Build Roadmap

This roadmap is the build plan for the agent. Each milestone has entry criteria, tasks, a gate (commands that must pass), and an exit record in `PROGRESS.md`. The agent may not start a milestone until the previous gate is green.

## Source-of-truth order
1. `ROADMAP.md` (this file): what to build and in what order.
2. `agents/AGENT.md`: how to work (the loop, stop rules, hard rules).
3. `skills/*/SKILL.md`: how to build each subsystem.
4. `PROGRESS.md`: the live record of what is done. Created in M0.
5. `RULES.md` and `ASSUMPTIONS.md`: regulatory content and open decisions.

If two sources conflict, stop and write the conflict to `BLOCKERS.md`.

## Gate commands (defined in M1, must exist before M2)
- `npm run gate:fast`: lint, typecheck, unit tests. Run after every change.
- `npm run gate:db`: SQL suite for RLS, append-only audit and transition constraints.
- `npm run gate`: gate:fast + gate:db + production build with network disabled for fonts + e2e (from M3 onward).
- `npm run gate:perf` (M7 only): seeds 5,000 synthetic deposits and records timings.

All commands must work on Windows and Linux. Use Node scripts, not bash-only syntax.

## Milestones

### M0: Plan and assumptions
Entry: none.
Tasks:
- Create `ASSUMPTIONS.md` with the corrections from the review: clause references required for any active rule; penalty figures marked as sourced from handbook snippets pending clause text; clearance cells named `Clearance cell A/B/C` with `pending_confirmation`; refund formula modelled as separate components; dual-approval threshold configurable and marked as a team placeholder.
- Create `RULES.md` with one row per rule: key, value or `TBD`, edition, clause, page, status.
- Create `PROGRESS.md` and `BLOCKERS.md`.
- Record environment facts after checking them: `node -v`, `npm -v`, whether Docker or psql exist.
Gate: the three files exist and every rule row has a status. No code.

### M1: Foundation
Entry: M0 gate green and team has answered the open decisions in `ASSUMPTIONS.md`.
Tasks:
- Scaffold a Next.js App Router project in TypeScript strict mode at the repository root.
- Add ESLint, Vitest, and `@electric-sql/pglite` with a pinned version recorded in `ARCHITECTURE.md`.
- Add the gate scripts above.
- Create migrations in `db/migrations/` (see skill `postgres-rls-audit`): schema, RLS policies, append-only audit trigger, state-transition constraint.
- Create the test shim that sets the current user for RLS tests, because PGlite has no Supabase `auth.uid()`.
Gate: `gate:fast` and `gate:db` green. The SQL suite must prove that UPDATE and DELETE on `audit_entries` fail, and that an institution user cannot read another institution's deposits.

### M2: State machine, rules and refund
Entry: M1 gate green.
Tasks:
- Implement the 14 states and only the allowed transitions as a pure TypeScript module with no database access (skill `state-machine`).
- Implement the rule table, versioning, and `pending_confirmation` activation (skill `rules-engine`).
- Implement the refund quote as named components, each with its own rule key and status (skill `rules-engine`).
Gate: one unit test per allowed transition, blocked-transition tests for representative illegal moves, rule-version tests, and threshold boundary tests (one value just above and one just below).

### M3: Submission, verification and discrepancies
Entry: M2 gate green.
Tasks:
- Institution submission with mandatory fields and document upload (skill `documents-integrity`).
- `BankVerificationAdapter` with `MockBankAdapter` (labelled SIMULATED) and an `HttpBankAdapter` stub that throws if not configured (skill `bank-adapter`).
- Manual verification with an evidence reference (skill `bank-adapter`).
- Discrepancy detection and resolution (skill `state-machine`).
Gate: `gate` green including e2e scenarios PS-1 and PS-5 (skill `e2e-scenarios`).

### M4: Alerts and renewal
Entry: M3 gate green.
Tasks:
- Daily idempotent cron endpoint with reminder windows from the rule table (skill `alerts-cron`).
- Retry and escalation to the Regional Officer dashboard (skill `alerts-cron`).
- Renewal chain with `parent_deposit_id` and superseding (skill `state-machine`).
Gate: `gate` green including PS-2, PS-3 and PS-4. Running the cron twice on the same day must create no duplicate alerts.

### M5: Release workflow
Entry: M4 gate green.
Tasks:
- Release request with prerequisite checks that return a reason for every block (skill `release-workflow`).
- Clearance cells A/B/C from the rule table, all required before `Cleared` (skill `release-workflow`).
- Quote freeze at approval; later rule changes must not alter it (skill `release-workflow`).
- Separation of duties and dual approval above the configured threshold (skill `release-workflow`).
Gate: `gate` green including PS-6, plus separation-of-duties tests.

### M6: Dashboard, search, reports, audit view
Entry: M5 gate green.
Tasks:
- Role-specific dashboards with counts by state and actions due (skill `e2e-scenarios` for role tests).
- Search and filters, deposit timeline from the audit log, source badges on every value.
- CSV and PDF export of the filtered view.
Gate: `gate` green, plus role-visibility tests and an export test.

### M7: Hardening and documentation
Entry: M6 gate green.
Tasks:
- Performance: seed 5,000 synthetic deposits and record dashboard and search timings in `PERF.md`.
- Accessibility: keyboard navigation, visible focus, contrast check, recorded in `ACCESSIBILITY.md`.
- Offline build: confirm no runtime CDN calls; self-host fonts.
- Write `README.md`, `DEMO.md`, `KNOWN_LIMITATIONS.md`, `SECURITY.md`.
Gate: `gate` and `gate:perf` green; all deliverables present.

## Definition of done (every milestone)
- The gate passes on a clean install.
- Every new behaviour has a test that failed before the change.
- `PROGRESS.md` has an entry with files changed, tests added, commands run and results.
- Open decisions are in `BLOCKERS.md`, not guessed.
