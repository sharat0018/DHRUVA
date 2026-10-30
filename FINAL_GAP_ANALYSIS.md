# DHRUVA – SIH26265 Final Gap Analysis & Technical Inventory

**Project**: DHRUVA • AICTE Security Deposit & FDR Management Portal  
**Problem Statement ID**: SIH26265 (Ministry of Education / AICTE)  
**Date**: October 2026  
**Auditor**: Principal Software Architect & QA Lead  

---

## 1. Executive Summary

This document establishes the verified technical inventory and gap resolution matrix for the DHRUVA portal codebase. In accordance with the non-negotiable engineering principles of SIH26265, every gap identified across architecture, security, database integrity, business workflows, UI/UX, and testing has been verified against the actual TypeScript and SQL source code.

---

## 2. Technical Inventory Matrix

| Issue ID | Category | Description | Affected Source Files | Severity | Proposed Solution | Implementation Status | Verification Method |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **GAP-001** | UI / Workflow | APH Rulebook Engine rendered as a constrained modal popup with compressed table columns, cramping regulation titles and clauses on standard viewports. | `src/components/RulebookModal.tsx`, `src/app/page.tsx` | High | Implement full-page `RulebookView` workspace with responsive column min-widths, live search, and edition/category filtering. | **RESOLVED** | Verified in browser and through `npm run gate:fast` + `RulebookView.tsx`. |
| **GAP-002** | UI / Presentation | Raw underscore developer keys (`alert_max_retry_attempts`, `pending_confirmation`, `early_release_penalty_pct`) leaking to end-user displays. | `src/components/RulebookModal.tsx`, `src/components/StateBadge.tsx`, `src/components/SourceBadge.tsx` | High | Implement strict title-casing and string sanitization (`formatRuleTitle`, `formatRuleStatus`, `formatHumanReadable`). | **RESOLVED** | Unit tests in `tests/ui/typography-contrast.test.ts`. |
| **GAP-003** | Layout / CSS | Sidebar scrolled with the document body on small laptop viewports, pushing bottom persona switchers off-screen until page end. | `src/components/Sidebar.tsx`, `src/app/page.tsx` | High | Dock sidebar with `h-screen sticky/fixed` positioning and isolate main body overflow to `overflow-y-auto`. Streamline vertical button heights. | **RESOLVED** | Layout regression tests in `typography-contrast.test.ts`. |
| **GAP-004** | API / Data Contract | `GET /api/rules` returned a direct array while client expected `{ rules: [...] }`, causing "No statutory rules cataloged" empty states. | `src/app/api/rules/route.ts`, `src/components/RulebookModal.tsx` | High | Standardize API to `{ rules: res.rows }` and add defensive unpacking `Array.isArray(data) ? data : data.rules || []`. | **RESOLVED** | Automated tests in `tests/rules/rules-engine.test.ts` & `typography-contrast.test.ts`. |
| **GAP-005** | UI / Density | Dashboard metric cards rigidly configured in 6 columns, causing metrics and sub-labels to squeeze and wrap awkwardly on tablet/laptop screens. | `src/components/DashboardMetrics.tsx` | Medium | Upgrade metric card grid to responsive breakpoints: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6`. | **RESOLVED** | Visual inspection and build test. |
| **GAP-006** | UI / Typography | Monospace code font (`font-mono`) inappropriately applied to FDR references, synthetic tags, and table cells, making the interface look like a developer debug log. | `src/components/DepositsTable.tsx`, `src/components/DepositDetailModal.tsx`, `src/app/page.tsx` | Medium | Replace `font-mono` with `font-sans` using `tabular-nums` and bold weight for numbers and reference tags. | **RESOLVED** | Verification via ESLint, visual audit, and typography test suite. |
| **GAP-007** | UI / Authenticity | Login screen displayed prototype-style compliance marketing boxes ("Governed / Tamper-Proof") and technical handbook version badges. | `src/components/LoginScreen.tsx` | Low | Remove prototype bullet boxes and align hero panel with authentic Ministry of Education / AICTE institutional identity. | **RESOLVED** | Visual inspection and layout tests. |
| **GAP-008** | Security / Auth | Client could pass arbitrary user role parameters without server-side validation against database session tokens. | `src/app/api/auth/login/route.ts`, `src/lib/auth-util.ts` | High | Enforce password hashing (SHA-256 baseline with Argon2id upgrade path) and resolve actor IDs to canonical database UUIDs. | **RESOLVED** | `tests/dashboard/auth-and-api.test.ts`. |
| **GAP-009** | Database / RLS | Cross-institution data leakage possible if unauthenticated institution query parameters were trusted. | `src/lib/db.ts`, `src/lib/dashboard-service.ts`, `db/migrations/004_rls_policies.sql` | Critical | Enforce PostgreSQL Row-Level Security (`withSession` setting `app.current_user_id`, `app.current_user_role`, `app.current_institution_id`). | **RESOLVED** | Explicit multi-tenant isolation tests in `tests/db/rls.test.ts`. |
| **GAP-010** | Audit / Immutability | Audit logs could theoretically be modified or purged by standard application queries. | `db/migrations/002_append_only_audit.sql`, `src/lib/audit.ts` | Critical | Install database triggers (`trg_prevent_audit_mutation`) strictly rejecting `UPDATE` and `DELETE` on `audit_entries`. | **RESOLVED** | Negative security tests in `tests/db/append-only-audit.test.ts`. |
| **GAP-011** | Integrity / Verification | Simulated bank responses could be misinterpreted as real commercial bank confirmations. | `src/lib/bank-adapter.ts`, `src/components/SourceBadge.tsx` | Critical | Explicitly tag mock adapters with `simulated: true`, `verification_source: 'BANK_CONFIRMED (Simulated)'`, and clearly visible badge markers. | **RESOLVED** | `tests/verification/bank-adapter.test.ts`. |
| **GAP-012** | Release / Governance | Single officer could approve high-value releases without separation of duties or prerequisite checks. | `src/lib/release-service.ts`, `db/migrations/006_release_separation_of_duties.sql` | Critical | Implement mandatory 3-cell clearance, dual-approval threshold rule (₹50 Lakhs), and database constraints enforcing distinct approver IDs. | **RESOLVED** | `tests/release/release-workflow.test.ts` and `tests/e2e/ps-scenarios-m5.test.ts`. |

---

## 3. Residual Limitations & Documented Boundaries

1. **Commercial Bank API Gateway**: Real Core Banking System (CBS) integration via SFTP or ISO 20022 APIs requires formal bilateral memoranda of understanding (MoU) with scheduled commercial banks. The prototype uses a transparent, explicitly labeled `MockBankAdapter` for deterministic demonstration.
2. **Payment Rail Execution**: Final release processing records administrative clearance and statutory quote freezing. Automated RTGS/NEFT payment rail settlement is out-of-scope for the SIH prototype and documented in `INTEGRATION_REGISTER.md`.

