# AICTE Security Deposit & FDR Portal (SIH26265) — Architecture & System Design

**Version:** 1.0.0  
**Status:** Baseline Implementation (Milestone M1)  
**Specification:** AICTE Statutory Fixed Deposit & Security Deposit Lifecycle System  

---

## 1. System Overview & Core Principles

The AICTE Security Deposit and FDR Portal is a governed, auditable, and traceable platform engineered to administer the full lifecycle of institutional security deposits:
`Demanded` $\to$ `Furnished` $\to$ `Verified` $\to$ `Active` $\to$ `Expiring` $\to$ `Matured` $\to$ `Renewal pending` / `Superseded` $\to$ `Release requested` $\to$ `Cleared` $\to$ `Approved` $\to$ `Released` (with branches for `Discrepancy` and `Rejected`).

### Core Design Tenets
1. **Zero Hardcoded Rules:** All financial amounts, deadlines, reminder windows, clearance cells, and formulas reside in versioned database tables (`rule_versions`), with every row tied to an Approval Process Handbook (APH) edition, clause, and approval audit.
2. **Field-Level Source Attribution:** Every displayed data field identifies its provenance (`[INSTITUTION_SUBMITTED]`, `[BANK_CONFIRMED]`, `[MANUALLY_VERIFIED]`, `[OFFICER_ASSERTED]`, `[SYSTEM_CALCULATED]`).
3. **Database-Enforced Separation of Duties:**
   - Verifier $\ne$ Release Approver.
   - Dual Approvers on deposits $> ₹50\text{L}$ ($\text{Approver 2} \ne \text{Approver 1} \ne \text{Verifier}$).
   - Regional Officers cannot approve release.
   - AICTE Admins cannot alter audit logs.
4. **Append-Only Auditing:** Audit records cannot be altered or deleted at the SQL engine level.
5. **No Blind Bank Trust:** Simulated adapters are boldly labeled `SIMULATED`. Manual verification requires documented evidence citations.

---

## 2. Verified Host Environment

During the Milestone M0/M1 setup, the host environment was inspected and recorded:
- **Node.js Runtime:** `v24.15.0`
- **Package Manager:** `npm 11.12.1`
- **Version Control:** `git version 2.54.0.windows.1`
- **OS Platform:** Windows 11 / PowerShell
- **Database Daemon Discovery:** No local `docker` daemon or native `psql` binary is present in the host system PATH.

---

## 3. Technology Stack & Pinned Versions

| Layer | Technology | Pinned Version | Rationale |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `^15.1.0` | React Server Components, secure API routes, standard enterprise stack |
| **UI Library** | React & React DOM | `^19.0.0` | Core UI engine |
| **Language** | TypeScript | `^5.7.2` | Strict typing (`strict: true`), domain safety |
| **Styling** | Tailwind CSS & PostCSS | `^3.4.16` | Accessible, responsive, zero-CDN CSS generation |
| **Schema Validation** | Zod | `^3.23.8` | Runtime validation for API routes, state transitions, and forms |
| **Database Engine (Embedded)** | `@electric-sql/pglite` | `0.2.14` | Real PostgreSQL 16+ compiled to WebAssembly; runs in-process in Node.js |
| **Database Engine (Production)**| PostgreSQL / Supabase | `16+` | Fully compatible with same migration files |
| **Unit & Integration Tests** | Vitest | `^2.1.8` | High-speed ESM test execution with in-memory Postgres integration |
| **Icons & Design** | Lucide React | `^0.460.0` | SVG icons bundled offline |

---

## 4. Database Architecture & Dual Deployment Strategy

```
                                      +-------------------------------+
                                      |     Application Layer         |
                                      |   (Next.js App Router / API)  |
                                      +---------------+---------------+
                                                      |
                                    +-----------------+-----------------+
                                    |   Database Abstraction Layer      |
                                    |         (src/lib/db.ts)           |
                                    +--------+-----------------+--------+
                                             |                 |
                   [DATABASE_URL not set]    |                 |   [DATABASE_URL set]
                                             v                 v
                               +-------------------+     +--------------------+
                               |  Embedded PGlite  |     | Hosted Supabase /  |
                               | (WASM Postgres 16)|     | Remote PostgreSQL  |
                               +---------+---------+     +---------+----------+
                                         |                         |
                                         +------------+------------+
                                                      |
                                                      v
                                        +----------------------------+
                                        |  Standard SQL Migrations   |
                                        |  - Strict State Trigger    |
                                        |  - Append-Only Trigger     |
                                        |  - Row-Level Security      |
                                        +----------------------------+
```

### 4.1 Migration Pipeline (`db/migrations/`)
All schema definitions are written as standard PostgreSQL SQL files and applied sequentially:
- `001_initial_schema.sql`: Core tables, indexes, UUID primary keys, and foreign keys.
- `002_append_only_audit.sql`: Trigger `trg_audit_entries_append_only` preventing UPDATE and DELETE.
- `003_state_constraints.sql`: Trigger `trg_deposit_state_transition` enforcing the allowed state paths.
- `004_rls_policies.sql`: Row-Level Security policies with session helpers (`current_app_user_id()`, `current_app_user_role()`, `current_app_institution_id()`).
- `005_renewal_pending_superseded.sql`: Updates trigger constraint allowing `Renewal pending -> Superseded` upon replacement verification.
- `006_release_separation_of_duties.sql`: Trigger `trg_release_separation_of_duties` preventing the verification officer from approving release.

### 4.2 Auth & RLS Shim for PGlite
PGlite runs real PostgreSQL in WebAssembly but does not bundle Supabase's hosted GoTrue daemon. To test and enforce Row Level Security natively:
- Session context is set per transaction/connection using `set_config('app.current_user_id', ...)`, `set_config('app.current_user_role', ...)`, and `set_config('app.current_institution_id', ...)`.
- RLS policies query these session settings. When deployed on Supabase, these wrap `auth.uid()` and JWT claims.

---

## 5. Security & Separation of Duties Architecture

### 5.1 RBAC & Duty Enforcement Matrix

| Role | Submit FDR | Verify FDR | Clear Cell | 1st Release Approval | 2nd Release Approval | Manage Rules | View Audit |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `INSTITUTION_USER` | Yes (Own) | No | No | No | No | No | No (Own only) |
| `REGIONAL_OFFICER` | No | Scrutiny Only | No | No | No | No | Yes |
| `VERIFICATION_OFFICER`| No | Yes | No | **PROHIBITED** | **PROHIBITED** | No | Yes |
| `RELEASE_APPROVER` | No | No | Yes | Yes (if not verifier) | Yes (if not approver 1) | No | Yes |
| `AICTE_ADMINISTRATOR` | No | No | No | No | No | Yes | Yes (Cannot delete) |
| `AUDITOR` | Read-only | Read-only | Read-only | Read-only | Read-only | Read-only | Read-only |

---

## 6. Verification Adapters Architecture

```
                 +-----------------------------------------+
                 |       BankVerificationAdapter           |
                 |               (Interface)               |
                 +--------------------+--------------------+
                                      |
                   +------------------+------------------+
                   |                                     |
    +--------------v--------------+       +--------------v--------------+
    |      MockBankAdapter        |       |       HttpBankAdapter       |
    |  - Scripted demo responses  |       |  - Interface Stub with TODO |
    |  - Prominently labeled      |       |  - Requires SFMS credentials|
    |    [SIMULATED] in UI & logs |       |  - Fails safe if unconfig   |
    +-----------------------------+       +-----------------------------+
```

---

## 7. Storage & Cryptographic Hashing
- Uploaded receipts, NOCs, and evidence files are parsed into local secure storage (`storage/documents/`).
- Magic-bytes inspection (`%PDF-`, `PNG`, `JPEG`) ensures executable or spoofed payloads are rejected before disk write.
- Upon upload, a streaming SHA-256 hash is computed and saved in `deposit_documents.sha256_hash`.
- Upon file download or inspection, the SHA-256 hash is re-computed on the fly and compared to the database record. If hashes diverge, a `TAMPER_DETECTED` warning is raised and the file download is blocked.

---

## 8. Rules Engine, Refund Formula & Dual Approval Boundary
- **Dynamic Calculation:** Net refund is computed across named rule components:
  $$\text{Net Refund} = \text{Principal} + \text{Accrued Interest} - \text{Statutory Deductions} - \text{Early Release Penalty}$$
- **Snapshot Immutability:** Upon approval, the calculated quote is frozen into `release_requests.quote_snapshot`. Subsequent rule updates or edition migrations never alter frozen snapshots.
- **Dual Approval Boundary:** Deposits exceeding ₹50,000,000 INR require two distinct approvers. Tested strictly at boundary conditions:
  - ₹4,999,999 $\to$ Single approval suffices.
  - ₹5,000,001 $\to$ Dual approval mandatory.

---

## 9. Idempotent Alerts Cron & Escalation Pipeline
- Daily cron runner (`runDailyCheck`) executes reminder window evaluations (60d, 30d, 7d).
- Strict idempotency guarantees zero duplicate alerts if executed multiple times on the same date.
- Transports retry failed dispatches up to 3 times before escalating to `ESCALATED`, which routes directly to the Regional Officer dashboard scrutiny queue.
- Alert generation halts automatically when a deposit enters `Renewal pending` or terminal states.

---

## 10. Performance & Scalability
- Evaluated against a synthetic dataset of **5,000 realistic deposits** (`npm run gate:perf`).
- Aggregation query latency on 5,000 deposits: **6.80 ms**.
- Filtered multi-criteria search latency: **2.84 ms**.
- Audit timeline query latency: **4.26 ms**.
- Full results and hardware specifications documented in [PERF.md](file:///e:/ghost/PERF.md).

