# DHRUVA – SIH26265 Implementation Status & Feature Matrix

**Platform**: DHRUVA (Digital Handling & Regulatory Unified Verification for AICTE)  
**Problem Statement ID**: SIH26265  
**Evaluation Milestone**: Final SIH Prototype  
**Date**: October 2026  

---

## 1. Feature Implementation Matrix

| Module | Feature | Implementation Status | Core Source Files | Test Coverage |
| :--- | :--- | :--- | :--- | :--- |
| **Authentication & RBAC** | 6 Statutory Personas | **Complete** | `src/components/LoginScreen.tsx`, `src/lib/types.ts` | `tests/dashboard/auth-and-api.test.ts` |
| | Credential Verification | **Complete** | `src/app/api/auth/login/route.ts` | `tests/dashboard/auth-and-api.test.ts` |
| | Session Context & RLS Variables | **Complete** | `src/lib/db.ts` (`withSession`) | `tests/db/rls.test.ts` |
| | Institution-Level Isolation | **Complete** | `db/migrations/004_rls_policies.sql` | `tests/db/rls.test.ts` |
| **FDR Lifecycle State Machine** | 14 States & 20 Governed Transitions | **Complete** | `src/lib/state-machine.ts`, `db/migrations/003_state_constraints.sql` | `tests/state-machine/transitions.test.ts` (26 tests) |
| | Terminal State Freezing | **Complete** | `src/lib/state-machine.ts` | `tests/state-machine/transitions.test.ts` |
| | Database Trigger Enforcement | **Complete** | `db/migrations/003_state_constraints.sql` | `tests/db/state-constraints.test.ts` |
| **Document Management** | Magic-Bytes File Validation | **Complete** | `src/lib/storage.ts` | `tests/documents/documents-integrity.test.ts` |
| | SHA-256 Digest Computation | **Complete** | `src/lib/storage.ts` | `tests/documents/documents-integrity.test.ts` |
| | Cryptographic Tamper Detection | **Complete** | `src/lib/storage.ts` | `tests/documents/documents-integrity.test.ts` |
| | Document Replacement Tracking | **Complete** | `src/lib/storage.ts`, `db/migrations/001_initial_schema.sql` | `tests/documents/documents-integrity.test.ts` |
| **Verification & Scrutiny** | Document Validation Phase | **Complete** | `src/lib/deposit-service.ts` | `tests/verification/bank-adapter.test.ts` |
| | System Consistency Engine | **Complete** | `src/lib/deposit-service.ts` | `tests/e2e/ps-scenarios-m3.test.ts` |
| | Manual Officer Scrutiny Sign-Off | **Complete** | `src/lib/bank-adapter.ts` | `tests/verification/bank-adapter.test.ts` |
| | Commercial Bank Adapter (Mock/Stub) | **Complete (Simulated)** | `src/lib/bank-adapter.ts` | `tests/verification/bank-adapter.test.ts` |
| | Discrepancy Detection & Locking | **Complete** | `src/lib/deposit-service.ts` | `tests/e2e/ps-scenarios-m3.test.ts` |
| | Discrepancy Resolution Note | **Complete** | `src/app/api/deposits/[id]/resolve-discrepancy/route.ts` | `tests/e2e/ps-scenarios-m3.test.ts` |
| **Maturity & Automation** | 60d, 30d, 7d Statutory Windows | **Complete** | `src/lib/alerts-service.ts` | `tests/alerts/alerts-cron.test.ts` |
| | Idempotent Daily Cron Job | **Complete** | `src/app/api/cron/daily-check/route.ts` | `tests/alerts/alerts-cron.test.ts` |
| | Alert Delivery Retry & Escalation | **Complete** | `src/lib/alerts-service.ts` | `tests/alerts/alerts-cron.test.ts` |
| | Renewal Halt of Alerts | **Complete** | `src/lib/alerts-service.ts` | `tests/alerts/alerts-cron.test.ts` |
| **Renewal & Replacement** | Parent-Child FDR Linking | **Complete** | `src/lib/deposit-service.ts`, `src/app/api/deposits/[id]/renew/route.ts` | `tests/e2e/ps-scenarios-m4.test.ts` |
| | Automatic Parent Supersession | **Complete** | `src/lib/deposit-service.ts` | `tests/e2e/ps-scenarios-m4.test.ts` |
| **Release & Clearances** | 3-Cell Clearance Verification | **Complete** | `src/lib/release-service.ts` | `tests/release/release-workflow.test.ts` |
| | Dual Approval Threshold Rule (>₹50L) | **Complete** | `src/lib/release-service.ts` | `tests/release/release-workflow.test.ts` |
| | Separation of Duties Enforcement | **Complete** | `src/lib/release-service.ts`, `db/migrations/006_release_separation_of_duties.sql` | `tests/release/release-workflow.test.ts` |
| | Frozen Refund Calculation Snapshot | **Complete** | `src/lib/release-service.ts`, `src/lib/rules-engine.ts` | `tests/release/release-workflow.test.ts` |
| **APH Rulebook Engine** | Versioned Rule Records (2020-21, 2024-27) | **Complete** | `src/lib/rules-engine.ts` | `tests/rules/rules-engine.test.ts` |
| | Administrative Rule Activation | **Complete** | `src/app/api/rules/[id]/activate/route.ts` | `tests/rules/rules-engine.test.ts` |
| | Full-Page Rulebook Workspace | **Complete** | `src/components/RulebookView.tsx`, `src/app/page.tsx` | `tests/ui/typography-contrast.test.ts` |
| | Live Search & Edition Filtering | **Complete** | `src/components/RulebookView.tsx` | `tests/ui/typography-contrast.test.ts` |
| **Audit & Governance** | Append-Only Audit Engine | **Complete** | `src/lib/audit.ts` | `tests/db/append-only-audit.test.ts` |
| | Database Trigger Immutability | **Complete** | `db/migrations/002_append_only_audit.sql` | `tests/db/append-only-audit.test.ts` |
| | Sequential Timeline Reconstruction | **Complete** | `src/lib/dashboard-service.ts` | `tests/dashboard/dashboard-and-reports.test.ts` |
| **Reporting & Performance** | Filtered Multi-Criteria Search | **Complete** | `src/lib/dashboard-service.ts` | `tests/perf/benchmark.test.ts` |
| | Statutory CSV Export | **Complete** | `src/lib/dashboard-service.ts` | `tests/perf/benchmark.test.ts` |
| | Benchmark Performance (5,000 Records) | **Complete** | `tests/perf/benchmark.test.ts` | Average < 25ms response time |

---

## 2. SIH Problem Statement Alignment

| SIH26265 Requirement | Architecture Delivery | Compliance Reference |
| :--- | :--- | :--- |
| **Centralized digital deposit repository** | Multi-tenant PostgreSQL database with PGlite integration and Row-Level Security. | `db/migrations/001_initial_schema.sql` |
| **Document submission & integrity** | Magic-bytes file validation and SHA-256 cryptographic digests with tamper alert triggers. | `src/lib/storage.ts` |
| **Instrument verification & bank reconciliation** | Dual verification pathway: Automated Bank Adapter (with explicit simulation tagging) + Manual Officer Scrutiny Sign-Off. | `src/lib/bank-adapter.ts` |
| **Maturity & validity monitoring** | Configurable 60-day, 30-day, and 7-day automated statutory notification cron with delivery escalation. | `src/lib/alerts-service.ts` |
| **Renewal & replacement tracking** | Parent-child relational linkage (`parent_deposit_id`) with automatic supersession upon replacement confirmation. | `src/lib/deposit-service.ts` |
| **Discrepancy management** | Formal field-level discrepancy isolation with blocking state transitions and auditable resolution notes. | `src/lib/deposit-service.ts` |
| **Release & refund workflow** | 3 mandatory clearance cells (Approval, Finance, Regional), dual approval for deposits > ₹50 Lakhs, and quote freezing. | `src/lib/release-service.ts` |
| **Regulatory compliance & audit history** | Append-only database triggers blocking UPDATE/DELETE and sequential audit event reconstruction. | `src/lib/audit.ts` |

