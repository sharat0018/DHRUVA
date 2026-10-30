# AICTE Security Deposit & FDR Portal (SIH26265) — Blockers & Decisions Log

This document records all pending decisions, open regulatory clarifications, and stop conditions as mandated by `agents/AGENT.md` Section 4.

---

## 1. Active Decisions & Regulatory Clarifications Pending Confirmation

| ID | Topic | Current Default / Workable Placeholder | Status | Impact / Notes |
| :--- | :--- | :--- | :--- | :--- |
| **DEC-001** | Clearance Cell Designations | `Clearance cell A`, `Clearance cell B`, `Clearance cell C` | `pending_confirmation` | Default accepted. Retain neutral names until AICTE official bureau names are confirmed. |
| **DEC-002** | Dual-Approval Threshold | `5,000,000 INR` (₹50 Lakhs) | `pending_confirmation` | Default accepted. Team placeholder for testing dual release approvers. |
| **DEC-003** | Local Database Engine | `@electric-sql/pglite` pinned at `0.2.14` | `CONFIRMED` | Embedded WebAssembly Postgres 16 for local execution & tests; standard Postgres via `DATABASE_URL` in production. |
| **DEC-004** | Project Repository Layout | Project root is `e:\ghost` | `CONFIRMED` | App lives at root. Standard PostgreSQL migrations in `db/migrations/`. |
| **DEC-005** | Penalty Tiers & Handbook Clauses | APH 2020-21 (10% & 50%), APH 2024-27 (10% & 20%) | `pending_confirmation` | Default accepted. Marked `pending_confirmation` in `RULES.md` until handbook clause and page numbers are verified against official text. |
| **DEC-006** | AICTE Official Contact & Clause Texts | Physical / PDF copy of APH 2020-21 and APH 2024-27 clause pages | `OPEN` | Needed before transitioning any rule to `active`. |

---

## 2. Technical Blockers & Retry Limits

*No technical blockers currently active. All gate suites (gate:fast and gate:db) are functional.*

