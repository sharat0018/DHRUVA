# AICTE Security Deposit & FDR Portal (SIH26265) — Assumptions and Clarifications Log (M0)

**Document Version:** 1.1.0-reviewed  
**Status:** Approved with Reservations / Baseline for M1  
**Scope:** AICTE Approval Process Handbook (APH) Lifecycle, Statutory FDR Management  
**Clean-Room Integrity:** Built 100% from scratch. No code, templates, or unverified structural guesses from third parties or legacy repositories.

---

## 1. Executive Summary & Purpose

The AICTE Security Deposit and FDR Portal manages statutory security deposits (principally Fixed Deposit Receipts - FDRs) pledged by technical education institutions to AICTE across their multi-year lifecycle:
`Demanded` $\to$ `Furnished` $\to$ `Verified` $\to$ `Active` $\to$ `Expiring` $\to$ `Matured` $\to$ `Renewal pending` / `Superseded` $\to$ `Release requested` $\to$ `Cleared` $\to$ `Approved` $\to$ `Released` (with branches for `Discrepancy` and `Rejected`).

This document catalogues every domain, regulatory, structural, and technical assumption following team review of Milestone M0. 
**Core Governance Rule:** No regulatory figures, clause references, or bank parameters are treated as official without verified handbook citation (clause and page number). All unverified items remain explicitly tagged as `pending_confirmation`.

---

## 2. Regulatory & Rules Engine Assumptions

### 2.1 Rule Versioning, Clauses & Status
- **Assumption 2.1.1 (Version Pinning):** Requirements for security deposits change across Approval Process Handbook (APH) editions. Each deposit maintains a foreign key to the `rule_version_id` effective when the demand or submission occurred.
- **Assumption 2.1.2 (Strict Clause & Page Requirement for Active Status):**
  - A rule can only be moved from `pending_confirmation` to `active` if it cites a verified, published APH edition, clause number, and page reference.
  - While search snippets indicate late-payment penalties of 10% and 50% for APH 2020-21 and 10% and 20% for APH 2024-27, the exact clause and page numbers have **not yet been verified against the physical handbook text**. Therefore, these rules are seeded with status `pending_confirmation`.
  - The 10-year lock-in period cited in preliminary 2024-27 literature is similarly seeded as `pending_confirmation` pending handbook clause verification. No 8-year or other tenure is seeded without textual proof.
- **Assumption 2.1.3 (Sign-off & Activation Workflow):**
  - Only a verified AICTE Administrator can activate a rule.
  - Every activation action is recorded in the append-only audit log with the administrator's ID, timestamp, and formal justification.

### 2.2 Clearance Cells for Release
- **Assumption 2.2.1 (Neutral Placeholder Cells):**
  - Release clearance requires signoffs from multiple administrative units.
  - In strict compliance with the specification and review guidance, clearance cells are established with neutral placeholder keys:
    - `Clearance cell A` (Status: `pending_confirmation`)
    - `Clearance cell B` (Status: `pending_confirmation`)
    - `Clearance cell C` (Status: `pending_confirmation`)
  - No descriptive titles (e.g. "Finance Bureau", "Vigilance Cell") are used, preventing the presentation of unverified guesswork as official in demos.
- **Assumption 2.2.2 (Clearance Evaluation):**
  - Moving from `Release requested` to `Cleared` requires that all clearance cells mandated by the deposit's active rule version have a recorded status of `CLEARED`.
  - Rejection by any clearance cell routes the request to `Rejected` with a documented reason note.

### 2.3 Refund Quote Formula Architecture
- **Assumption 2.3.1 (Separation of Penalties and Release Deductions):**
  - Late-submission penalties and release deductions stem from distinct regulatory clauses. The refund formula does NOT treat late-submission penalties as an automatic release deduction unless explicitly stipulated by an official release clause.
- **Assumption 2.3.2 (Modular Configurable Formula Components):**
  - The refund quote is modeled as discrete, configurable rule components, each having its own rule key, formula identifier, and status:
    1. `principal_base`: The verified principal amount of the FDR.
    2. `accrued_interest_component`: Calculated interest (if retained/settled through AICTE).
    3. `statutory_deductions`: Regulatory deductions (e.g., penalty for unauthorized closure, student fee restitution, or deficiency levies).
    4. `early_release_penalty`: Early encashment discount if released prior to lock-in expiry (status: `pending_confirmation`, value: 0% until confirmed).
  - The formula inputs are dynamically evaluated from the rules table at the moment of approval and permanently frozen into a JSON snapshot on `release_requests`.

### 2.4 Dual-Approval Threshold for High-Value Release
- **Assumption 2.4.1 (Configurable Threshold):**
  - The rule table includes `release_dual_approval_threshold_inr`.
  - A test placeholder value of **INR 5,000,000 (₹50 Lakhs)** is configured, explicitly designated as **team-chosen for demonstration/test validation**, not sourced from AICTE.
  - Dual test cases are implemented: one just below (e.g., ₹4,999,999) requiring a single approver, and one just above (e.g., ₹5,000,001) requiring two distinct approvers.

---

## 3. Domain Model & Lifecycle State Machine Assumptions

### 3.1 14 Lifecycle States & Transition Rules
- **Assumption 3.1.1 (State Inventory):**
  1. `Demanded`
  2. `Furnished`
  3. `Discrepancy`
  4. `Verified`
  5. `Active`
  6. `Expiring`
  7. `Matured`
  8. `Renewal pending`
  9. `Superseded`
  10. `Release requested`
  11. `Cleared`
  12. `Approved`
  13. `Released`
  14. `Rejected`
- **Assumption 3.1.2 (Exact Rejection and Resubmission Path):**
  - Submissions in `Furnished` state can be rejected by a Regional Officer with a documented reason note: `Furnished -> Rejected`.
  - An institution may resubmit after rectifying defects, following the transition: `Rejected -> Demanded`, followed by `Demanded -> Furnished`.
  - In the release flow: `Release requested -> Rejected` occurs if any clearance cell rejects or if the release approver rejects with a documented reason.
- **Assumption 3.1.3 (Enforcement):**
  - Any transition not explicitly listed in Section 4 of the specification is rejected by the business service and database constraints, and the attempt is logged to the append-only audit trail.

### 3.2 Joint FDR Pledging & Field Sourcing (Pending Confirmation)
- **Assumption 3.2.1 (Unverified Field Attributes):**
  - Typical AICTE FDRs involve joint lien holders (e.g., institution trust and an AICTE designation). Because the exact statutory phrasing and required fields (e.g., branch IFSC, interest compounding frequency, joint lien title) have not yet been cited from the handbook, all such metadata fields are marked `pending_confirmation`.
- **Assumption 3.2.2 (Source Attribution Everywhere):**
  - Every individual data field shown in the user interface is tagged with its provenance badge:
    - `[INSTITUTION_SUBMITTED]`
    - `[BANK_CONFIRMED]`
    - `[MANUALLY_VERIFIED]`
    - `[OFFICER_ASSERTED]`
    - `[SYSTEM_CALCULATED]`

---

## 4. User Roles & Separation of Duties

### 4.1 Role Matrix
1. **Institution User:** Submits FDRs, uploads scanned receipts/NOCs, views only their own institution's records (enforced via database RLS), requests renewals and release.
2. **Regional Officer:** Reviews submissions, records scrutiny notes, can reject `Furnished -> Rejected`.
3. **Verification Officer:** Records bank confirmation or manual verification with evidence link. **Strictly prohibited from approving release.**
4. **Release Approver:** Evaluates clearances and approves/rejects release requests. **Strictly prohibited from having verified the same deposit.** If deposit value > dual approval threshold, a second distinct approver is required (Approver 2 $\neq$ Approver 1 $\neq$ Verifier).
5. **AICTE Administrator:** Manages users, roles, and rule activations. **Database trigger prevents any user (including admin) from updating or deleting audit entries.**
6. **Auditor:** Read-only access across all institutions, deposits, and audit entries.

---

## 5. Bank Verification Adapters

### 5.1 Verification Mechanics
- **`BankVerificationAdapter` Interface:**
  - `requestConfirmation(deposit: Deposit): Promise<VerificationRequestResult>`
  - `getConfirmation(requestId: string): Promise<BankConfirmationResult>`
- **`MockBankAdapter` (Default):**
  - Scripted responses for demo institutions and test scenarios.
  - Every UI element, API payload, and log entry originating from this adapter carries a prominent `SIMULATED` badge.
- **`HttpBankAdapter` (Stub):**
  - Interface stub provided with explicit `TODO` markers.
  - Requires specific environment variables (`SFMS_GATEWAY_URL`, `BANK_API_KEY`, etc.).
  - Throws an immediate configuration error if called without valid configuration; never used in default mode.
- **`manual_review` Method:**
  - Allows an authorized Verification Officer to record a manual verification with an attached official document/letter reference. Tagged as `[MANUALLY_VERIFIED]`, never mislabeled as bank-confirmed.

---

## 6. Alerts, Escalations & Scheduler

- **Daily Evaluation:** A scheduled job (`/api/cron/daily-check`) evaluates:
  - `Active -> Expiring` when current date is within the configured reminder window (e.g. 60, 30, 7 days before maturity, sourced from rules table).
  - `Expiring -> Matured` when current date $\ge$ maturity date.
- **Alert Retries and Escalation:**
  - Alerts are enqueued with `attempts = 0`, `status = 'pending'`.
  - Max retry count is defined in the rule table (default placeholder: 3 attempts).
  - Failed attempts escalate to the Regional Officer dashboard with state `ESCALATED_OVERDUE`.
- **Channel Delivery:** Email transport is default (console/in-memory in test/demo mode). SMS is disabled behind an environment flag `ENABLE_SMS=false`.

---

## 7. Technical Architecture & Database Strategy

### 7.1 Verified Local Environment
- **Runtime:** Node.js v24.15.0
- **Package Manager:** npm 11.12.1
- **VCS:** Git 2.54.0.windows.1
- **Infrastructure Check:** Neither native `psql` nor `docker` are present in the host system PATH.

### 7.2 Database Strategy
- **Local & Unit/Integration Testing Engine:**
  - We use **`@electric-sql/pglite`** (version pinned to `0.2.14`), which is a WebAssembly compilation of PostgreSQL 16+.
  - It runs real PostgreSQL in-process within Node.js, providing full support for standard PostgreSQL schemas, DDL, table constraints, triggers (including append-only enforcement), and transactions.
  - *Caveat A (Auth/RLS Shim):* Since PGlite runs standalone without Supabase GoTrue Auth, RLS policies will be tested using a session context shim (`set_config('request.jwt.claim.sub', ...)` / `current_setting(...)`) that mirrors PostgreSQL session-based RLS patterns.
  - *Caveat B (Version Pinning):* Pinned in `package.json` and documented in `ARCHITECTURE.md`.
  - *Caveat C (Migration Uniformity):* All DDL and migrations reside in `db/migrations/` as standard PostgreSQL SQL files, ensuring 100% portability to a hosted Supabase or production PostgreSQL instance.

---

## 8. Open Items, Action Plan & Governance

| Item | Status | Action Plan / Owner |
| :--- | :--- | :--- |
| **Physical Handbook Clause Verification** | `OPEN` | Obtain PDF/scans of AICTE APH 2020-21 and 2024-27. Locate exact clause numbers and pages for FDR tenure and penalty percentages before activating rules. |
| **AICTE Statutory Sign-off Authority** | `OPEN` | Clarify the official AICTE designation authorized to approve rule activations (e.g., Member Secretary / Approval Bureau Advisor). Model as `AICTE_ADMINISTRATOR` role in prototype. |
| **AICTE Technical Liaison Point** | `OPEN` | AICTE Project Coordinator to confirm clearance cell administrative units when available. |
| **Clean-Room License Affirmation** | `RESOLVED` | 100% clean-room build from specification. No third-party templates or legacy repository code used. |
| **Dual-Approval Threshold Confirmation** | `PROVISIONAL` | ₹50,000,000 (₹50L) accepted as test baseline. Configurable in rule table. |

---

## 9. Six Mandated Test Scenarios Matrix

1. **PS-1:** New FDR submission and verification (`Demanded` $\to$ `Furnished` $\to$ `Verified`).
2. **PS-2:** Validity tracking with automated reminder (`Active` $\to$ `Expiring` at reminder intervals).
3. **PS-3:** Approaching maturity and alert escalation (retries exceeded $\to$ escalated to Regional Officer; transition to `Matured`).
4. **PS-4:** Renewal with replacement linked to parent FDR (`Renewal pending` $\to$ replacement verified $\to$ parent becomes `Superseded`).
5. **PS-5:** Discrepancy identification and blocking (`Furnished` $\to$ `Discrepancy` $\to$ resolution note $\to$ `Furnished` $\to$ `Verified`).
6. **PS-6:** Authorized release with prerequisites, quote freeze, and dual-approval enforcement (> ₹50L).
