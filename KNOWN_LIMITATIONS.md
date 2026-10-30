# AICTE Security Deposit & FDR Portal (SIH26265) — Known Limitations & Transparency (KNOWN_LIMITATIONS.md)

**Status:** Clean-Room Prototype Evaluation  
**Date:** 2026-10-30  

---

## 1. Banking Integration & Instrument Verification

### 1.1 Absence of Public Banking APIs in India
- **Current Reality:** Indian Scheduled Commercial Banks do not offer a public, unauthenticated, or standardized REST API for real-time verification of Fixed Deposit Receipts (FDRs) or lien registration.
- **System Design:**
  1. `MockBankAdapter`: Provides scripted verification outcomes for demo accounts. All outputs are explicitly marked with `[SIMULATED]` visual badges in the UI and write `SIMULATED_MOCK_VERIFICATION` audit actions to the immutable audit log.
  2. `HttpBankAdapter`: Structured production interface stub designed to connect to the Reserve Bank of India (RBI) Structured Financial Messaging System (SFMS) or Account Aggregator (AA) framework. In the absence of production credentials, it intentionally fails safe by throwing `BankAdapterNotConfigured`.
  3. `Manual Scrutiny Flow`: Operates as the official statutory fallback, requiring officers to attach certified bank verification letters, entering evidence document references and recording the action tagged strictly as `[MANUALLY_VERIFIED]`.

---

## 2. Regulatory Rule Status & Handbook Clause Verification

### 2.1 Traceable Versioning vs. Handbook Clause Text
- **Integrity Rule:** In accordance with AICTE domain guidelines, zero regulatory values have been invented.
- **Current Status:**
  - Penalty rates (10% and 50% in APH 2020-21; 10% and 20% in APH 2024-27) were sourced from handbook search excerpts. Because primary source clause numbers and page citations have not been physically cross-referenced with hardcopy APH gazette notifications, they remain seeded in `pending_confirmation` status in `RULES.md`.
  - Clearance cells are seeded as neutral placeholders (`Clearance cell A`, `Clearance cell B`, `Clearance cell C`) in `pending_confirmation` status. Descriptive bureau names were rejected to avoid fabricating official bureau titles.
  - The ₹50 Lakh (`5,000,000 INR`) dual-approval threshold is recorded as an engineering team placeholder for demonstrating dual approval logic.
- **Administrative Activation:** The system includes an administrative signoff workflow (`POST /api/rules/[id]/activate`) that allows AICTE Administrators to activate rules once primary citations are verified.

---

## 3. Financial Settlement vs. Statutory Discharge

### 3.1 Obligation Discharge Without Fiat Transfer
- **Release Scope:** When a deposit completes the lifecycle to `Released`, the system:
  1. Validates all clearances (Cells A, B, C).
  2. Enforces separation of duties (approver $\ne$ verifier, approver 2 $\ne$ approver 1).
  3. Permanently freezes the refund quote snapshot (`Principal + Accrued Interest - Statutory Deductions - Early Release Penalty`).
  4. Formally discharges the institution's statutory security deposit obligation under AICTE regulations.
- **External Money Movement:** The portal does **not** initiate RTGS/NEFT fiat funds transfer. Physical return of deposit proceeds remains an external transaction between the institution and the issuing bank branch upon presentation of the AICTE Release Certificate.

---

## 4. Local Embedded Engine vs. Production Cloud Topology

- **Embedded Runtime:** For deterministic zero-dependency execution across any Windows or Linux development environment without requiring Docker or native `psql`, the portal utilizes `@electric-sql/pglite` (WebAssembly-compiled PostgreSQL 16+).
- **Production Portability:** The database abstraction layer in `src/lib/db.ts` automatically switches to native PostgreSQL / hosted Supabase when `DATABASE_URL` is configured, using the exact same standard SQL migration files (`db/migrations/001` through `006`).

