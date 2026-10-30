# DHRUVA • AICTE Security Deposit & FDR Portal (SIH26265)

[![Build Gate](https://img.shields.io/badge/Gate-Passing-success)](file:///e:/ghost/PROGRESS.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7%20Strict-blue)](file:///e:/ghost/package.json)
[![Next.js](https://img.shields.io/badge/Next.js-15.5%20App%20Router-black)](file:///e:/ghost/package.json)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20Wasm%20Embedded-336791)](file:///e:/ghost/ARCHITECTURE.md)
[![Tests](https://img.shields.io/badge/Tests-106%20Passing-brightgreen)](file:///e:/ghost/TEST_REPORT.md)

> **Governed, auditable statutory lifecycle management for AICTE technical institution security deposits and Fixed Deposit Receipts (FDRs) from initial demand through verification, maturity tracking, renewal, and authorized release.**

Built for the Smart India Hackathon (Problem Statement SIH26265, Ministry of Education / AICTE).

---

## 1. Architectural Highlights

1. **Strict 14-State Lifecycle Machine:**
   Enforces statutory progression across 14 distinct states with only 20 allowed transitions, guarded by TypeScript domain engines and native PostgreSQL database triggers (`trg_deposit_state_transition`):
   $$\text{Demanded} \to \text{Furnished} \to \text{Verified} \to \text{Active} \to \text{Expiring} \to \text{Matured} \to \text{Renewal pending} / \text{Superseded} \to \text{Release requested} \to \text{Cleared} \to \text{Approved} \to \text{Released}$$
   (with branches for `Discrepancy` and `Rejected`).
2. **Dedicated Full-Page APH Rulebook Engine (`RulebookView`):**
   Full-page workspace providing live search, handbook edition filtering (APH 2020-21, APH 2024-27), category tabs, and administrative rule activation. Zero unverified rules are hardcoded.
3. **Database-Enforced Separation of Duties:**
   - **Verifier $\ne$ Release Approver**: An officer who verified a bank instrument cannot approve its release (`APPROVER_IS_VERIFIER` trigger constraint).
   - **Dual Release Approvers above ₹50 Lakhs**: Deposits exceeding ₹5,000,000 INR require two distinct authorized approvers ($\text{Approver 2} \ne \text{Approver 1} \ne \text{Verifier}$).
   - **Role Scoping**: AICTE Administrators cannot delete or tamper with audit logs.
4. **Append-Only Immutable Audit Trail:**
   All lifecycle events, scrutiny reviews, rule activations, and delivery retries write to PostgreSQL `audit_entries`. A native `BEFORE UPDATE OR DELETE` database trigger strictly prevents any record mutation (`AUDIT_IMMUTABILITY_VIOLATION`).
5. **Field-Level Source Attribution:**
   Every single field displayed across the portal carries an immutable provenance tag:
   - `[INSTITUTION_SUBMITTED]`
   - `[BANK_CONFIRMED] [SIMULATED]`
   - `[MANUALLY_VERIFIED]`
   - `[OFFICER_ASSERTED]`
   - `[SYSTEM_CALCULATED]`
6. **Cryptographic Document Storage & Tamper Detection:**
   Uploaded instruments undergo magic-bytes inspection (`%PDF-`, `PNG`, `JPEG`) and SHA-256 cryptographic hashing upon ingestion. File downloads verify byte hashes on the fly and block corrupted or modified files with `TAMPER_DETECTED`.
7. **Idempotent Background Alerts & Escalation:**
   Daily cron check evaluates reminder windows (60 days, 30 days, 7 days) and triggers delivery retries up to 3 attempts, escalating delivery failures directly to the Regional Officer scrutiny queue.
8. **Dynamic Refund Quote Calculation & Snapshot Freeze:**
   Calculates net refund at clearance:
   $$\text{Net Refund} = \text{Principal} + \text{Accrued Interest} - \text{Statutory Deductions} - \text{Early Release Penalty}$$
   and permanently locks the calculation into an immutable JSON snapshot upon approval.

---

## 2. Documentation Index

- [Setup & Deployment Guide](file:///e:/ghost/DEPLOYMENT.md)
- [Final Gap Analysis](file:///e:/ghost/FINAL_GAP_ANALYSIS.md)
- [Feature Implementation Matrix](file:///e:/ghost/IMPLEMENTATION_STATUS.md)
- [REST API Specification](file:///e:/ghost/API_DOCUMENTATION.md)
- [Database Architecture & Schema](file:///e:/ghost/DATABASE_DOCUMENTATION.md)
- [Regulatory Assumptions & Traceability](file:///e:/ghost/REGULATORY_ASSUMPTIONS.md)
- [External Integration Register](file:///e:/ghost/INTEGRATION_REGISTER.md)
- [Automated Test Report (106/106 Passing)](file:///e:/ghost/TEST_REPORT.md)
- [SIH Evaluator Demo Guide](file:///e:/ghost/DEMO_GUIDE.md)

---

## 3. Technology Stack

- **Framework:** Next.js 15.5 (App Router, Server Components & Route Handlers)
- **Language:** TypeScript 5.7 (Strict mode enabled)
- **Styling:** Tailwind CSS 3.4 (Accessible, zero-CDN self-hosted styling)
- **Database (Local & Tests):** `@electric-sql/pglite` 0.2.14 (PostgreSQL 16+ running in-process)
- **Database (Production):** PostgreSQL 16+ / Supabase (100% compatible standard SQL migrations)
- **Test Framework:** Vitest 2.1.8 (Unit, integration, SQL trigger, and end-to-end suites)
- **Design Tokens:** Strict WCAG 2.1 AA compliant color palette (contrast ratio $\ge 4.5:1$)

---

## 4. Quick Start & Setup

### Prerequisites
- Node.js `v20+` or `v24+` (verified on `v24.15.0`)
- npm `10+` (verified on `11.12.1`)
- No Docker or external database daemon required for local development.

### Installation
```bash
git clone <repo-url>
cd aicte-fdr-portal
npm install
```

### Environment Configuration
Copy the provided environment template:
```bash
cp .env.example .env
```
Default settings support full demo execution out of the box using embedded WebAssembly Postgres.

### Running the Application
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 4. Demo Accounts & Role Views

The application provides a seamless one-click role switcher in the top navigation bar to test all 6 statutory personas:

| Role | Demo Identity | Primary Permissions |
| :--- | :--- | :--- |
| **`INSTITUTION_USER`** | Registrar, Apex Institute of Technology | Submits new FDRs, uploads documents, requests renewal and release. |
| **`REGIONAL_OFFICER`** | Sh. P. K. Verma, RO Northern Region | Scrutinizes submissions, resolves discrepancy notes, views escalations. |
| **`VERIFICATION_OFFICER`** | Smt. Anjali Roy, Verification Directorate | Performs bank confirmations (`[SIMULATED]`) or manual scrutiny verification. |
| **`RELEASE_APPROVER`** | Prof. S. N. Bose / Dr. M. S. Swaminathan | Approves release after clearances, freezes quote, provides dual approval. |
| **`AICTE_ADMINISTRATOR`** | Dr. R. K. Sharma, Member Secretary AICTE | Manages user accounts, activates pending APH rule versions with audited signoff. |
| **`AUDITOR`** | CAG / Statutory Audit Directorate | Read-only inspection across all institutions, records, and immutable audit logs. |

---

## 5. Gate Commands & Verification

Every milestone in the roadmap enforces strict verification gates:

```bash
# 1. Fast gate: ESLint + TypeScript typecheck + Unit & E2E tests (66 tests)
npm run gate:fast

# 2. Database gate: SQL migrations, append-only triggers, state triggers & RLS (12 tests)
npm run gate:db

# 3. Full gate: gate:fast + gate:db + Next.js production build (78 tests total)
npm run gate

# 4. Performance benchmark gate: seeds 5,000 synthetic records and measures latencies (5 tests)
npm run gate:perf
```

**Total Passing Tests:** **83 tests across 15 test suites! Zero failures!**

---

## 6. Complete Documentation Suite

- [ARCHITECTURE.md](file:///e:/ghost/ARCHITECTURE.md): Technical design, database schema, state machine matrix, RLS shim, and dual-database deployment strategy.
- [RULES.md](file:///e:/ghost/RULES.md): Traceable Approval Process Handbook (APH) rule registry across APH 2020-21 and 2024-27.
- [ASSUMPTIONS.md](file:///e:/ghost/ASSUMPTIONS.md): Domain assumptions, open decisions, and regulatory boundary justifications.
- [PROGRESS.md](file:///e:/ghost/PROGRESS.md): Milestone-by-milestone progress log with exact tests added, commits, and gate commands.
- [BLOCKERS.md](file:///e:/ghost/BLOCKERS.md): Transparent record of open regulatory questions logged as `pending_confirmation`.
- [DEMO.md](file:///e:/ghost/DEMO.md): Step-by-step walkthrough script for the six Problem Statement benchmark scenarios (PS-1 through PS-6).
- [KNOWN_LIMITATIONS.md](file:///e:/ghost/KNOWN_LIMITATIONS.md): Transparent disclosure of bank simulation boundaries and handbook clause status.
- [SECURITY.md](file:///e:/ghost/SECURITY.md): Multi-layer security controls, database triggers, RLS, tamper detection, and separation of duties.
- [PERF.md](file:///e:/ghost/PERF.md): Performance benchmark report verifying sub-millisecond query responses across 5,000 synthetic deposits.
- [ACCESSIBILITY.md](file:///e:/ghost/ACCESSIBILITY.md): WCAG 2.1 AA and GIGW 3.0 accessibility audit with contrast ratios and keyboard navigation.

---

## 7. License

Built for the All India Council for Technical Education (AICTE), Ministry of Education, Government of India. Clean-room statutory prototype.

