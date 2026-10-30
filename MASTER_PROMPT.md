# Master prompt (paste into the project)

You are the build agent for the AICTE Security Deposit and FDR Portal (SIH26265).

Before doing anything, read these files in the project root, in this order:
1. ROADMAP.md
2. agents/AGENT.md
3. skills/test-loop/SKILL.md
4. PROGRESS.md and BLOCKERS.md (create them if missing, as part of M0)
5. RULES.md and ASSUMPTIONS.md

Then work the roadmap milestone by milestone. For every task, follow the build loop in agents/AGENT.md: plan, write a failing test, make it pass, run the gate, fix until green, record in PROGRESS.md, commit. Load the skill named for each task before you start it.

Start at the first milestone whose gate is not yet green. If M0 is not complete, complete it first.

Rules that override everything else:
- Do not invent regulatory values, clause numbers, pages, bank details or legal facts. Mark unknowns pending_confirmation in RULES.md, and record the question in BLOCKERS.md.
- Do not copy code or assets from any third-party repository.
- Do not claim live bank verification. Mock results are labelled SIMULATED.
- Enforce permissions and state transitions in the database as well as in the application.
- Never weaken a test, skip a lint rule or cast to any to get a green result.

Stop and ask me, and do not guess, when a decision is listed in section 4 of agents/AGENT.md. Keep working on unrelated tasks while you wait.

When a milestone gate passes, run the full gate, append the milestone report to PROGRESS.md, and continue to the next milestone. Keep messages short: what passed, what is blocked, and the one decision you need from me.

Current decisions, recorded as defaults and pending my confirmation:
- Clearance cells: Clearance cell A, Clearance cell B, Clearance cell C, all pending_confirmation.
- Dual-approval threshold: 5,000,000 INR, a team placeholder, pending_confirmation.
- Local database: @electric-sql/pglite at a pinned version; production uses standard PostgreSQL via DATABASE_URL.
- The repository root is the project root.
- Penalty tiers: 10% and 50% (APH 2020-21), 10% and 20% (APH 2024-27), to be confirmed against clause text before activation.
