# DHRUVA – Comprehensive Automated Test Report

**Execution Date**: October 2026  
**Test Harness**: Vitest v2.1.8 / Next.js 15.5.28 / PostgreSQL 16 (PGlite)  
**Overall Result**: **106 / 106 Tests Passed (100% Green)**  

---

## 1. Test Execution Summary

| Test Suite Category | Test Files | Total Tests | Passed | Failed | Duration |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **UI Design Tokens & Typography** | `tests/ui/typography-contrast.test.ts` | 20 | 20 | 0 | 12ms |
| **State Machine & Governed Transitions** | `tests/state-machine/transitions.test.ts` | 26 | 26 | 0 | 22.8s |
| **APH Rules Engine & Versioning** | `tests/rules/rules-engine.test.ts` | 6 | 6 | 0 | 4.3s |
| **Document Integrity & SHA-256** | `tests/documents/documents-integrity.test.ts` | 4 | 4 | 0 | 8.4s |
| **Bank Adapter & Verification** | `tests/verification/bank-adapter.test.ts` | 6 | 6 | 0 | 8.2s |
| **Maturity Alerts & Daily Cron** | `tests/alerts/alerts-cron.test.ts` | 5 | 5 | 0 | 9.2s |
| **Release Workflow & Clearances** | `tests/release/release-workflow.test.ts` | 5 | 5 | 0 | 9.5s |
| **Dashboard & Reports Scoping** | `tests/dashboard/dashboard-and-reports.test.ts` | 4 | 4 | 0 | 8.1s |
| **Authentication & Session API** | `tests/dashboard/auth-and-api.test.ts` | 3 | 3 | 0 | 6.9s |
| **End-to-End PS Scenarios (M3)** | `tests/e2e/ps-scenarios-m3.test.ts` | 2 | 2 | 0 | 9.4s |
| **End-to-End PS Scenarios (M4)** | `tests/e2e/ps-scenarios-m4.test.ts` | 3 | 3 | 0 | 10.8s |
| **End-to-End PS Scenarios (M5)** | `tests/e2e/ps-scenarios-m5.test.ts` | 1 | 1 | 0 | 7.8s |
| **Append-Only Audit Engine** | `tests/db/append-only-audit.test.ts` | 3 | 3 | 0 | 10.3s |
| **Database Schema & Migrations** | `tests/db/migrations.test.ts` | 2 | 2 | 0 | 9.6s |
| **Row Level Security (RLS)** | `tests/db/rls.test.ts` | 3 | 3 | 0 | 11.2s |
| **State Constraints & Triggers** | `tests/db/state-constraints.test.ts` | 8 | 8 | 0 | 12.1s |
| **Performance Benchmark (5,000 Records)**| `tests/perf/benchmark.test.ts` | 5 | 5 | 0 | 8.2s |
| **TOTAL** | **17 Test Files** | **106 Tests** | **106** | **0** | **~24.1s** |

---

## 2. Key Test Case Highlights

### 2.1 Append-Only Audit Immutability (`tests/db/append-only-audit.test.ts`)
- `✓ allows INSERT of new audit entries`: Pass.
- `✓ strictly blocks UPDATE on audit_entries at the database level`: Pass (Throws trigger exception `DATABASE LEVEL SECURITY VIOLATION`).
- `✓ strictly blocks DELETE on audit_entries at the database level`: Pass (Trigger rejects deletion).

### 2.2 Multi-Tenant Row-Level Security (`tests/db/rls.test.ts`)
- `✓ restricts INSTITUTION_USER to only viewing their own institution deposits`: Pass (Returns only records where `institution_id = current_institution_id`).
- `✓ allows REGIONAL_OFFICER and AUDITOR to view deposits across all institutions`: Pass (Global visibility verified).
- `✓ prevents INSTITUTION_USER from inserting deposits for a different institution`: Pass (Rejected by RLS policy).

### 2.3 State Machine Exhaustive Transitions (`tests/state-machine/transitions.test.ts`)
- Verified all 20 legal transitions across the 14 states:
  - `Demanded -> Furnished`
  - `Furnished -> Discrepancy -> Furnished -> Verified -> Active`
  - `Active -> Expiring -> Matured -> Renewal pending -> Verified -> Superseded`
  - `Matured -> Release requested -> Cleared -> Approved -> Released`
- Negative transitions blocked:
  - `Demanded -> Verified` (Blocked)
  - `Furnished -> Approved` (Blocked)
  - `Active -> Released` (Blocked)
  - Transitions from terminal states `Superseded` and `Released` strictly blocked.

### 2.4 End-to-End Scenarios (`tests/e2e/`)
- **PS-1**: New FDR submission, document magic-byte validation, and automated bank verification confirmation.
- **PS-2**: 60-day, 30-day, and 7-day tiered statutory alert windows.
- **PS-3**: Alert delivery retry failure escalates to Regional Officer dashboard.
- **PS-4**: Renewal with parent-child linkage (`parent_deposit_id`), replacement verification, and automatic supersession.
- **PS-5**: Discrepancy detection, blocking of verification, formal officer resolution note, and re-entry to Furnished.
- **PS-6**: Complete statutory release workflow: prerequisite checks, 3-cell clearances (Approval, Finance, Regional), dual-approval threshold evaluation, separation of duties, and final release discharge.

### 2.5 Performance Benchmark on 5,000 Records (`tests/perf/benchmark.test.ts`)
- Bulk seeding time: **1.62s** for 5,000 deposits.
- Aggregated role dashboard query: **28.30ms**.
- Multi-criteria filtered search with pagination: **20.51ms**.
- Single deposit timeline reconstruction: **46.83ms**.
- 500-row statutory CSV export generation: **82.25ms**.

