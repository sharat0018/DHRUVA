# AICTE Security Deposit & FDR Portal (SIH26265) — Security Architecture & Controls (SECURITY.md)

**Security Classification:** Statutory Regulatory Grade  
**Date:** 2026-10-30  

---

## 1. Database-Level Enforcement Architecture

Security in the portal is enforced at the **PostgreSQL database engine layer**, ensuring that even if application logic were compromised or bypassed, the database strictly prevents unauthorized reads, data tampering, and illegal state transitions.

### 1.1 Row Level Security (RLS) & Multi-Tenant Isolation
- **Policies:** Every domain table (`institutions`, `deposits`, `deposit_documents`, `verification_records`, `discrepancies`, `release_requests`, `clearance_records`, `audit_entries`, `alerts`) has Row Level Security active with `ALTER TABLE ... FORCE ROW LEVEL SECURITY`.
- **Institution User Scoping:** An `INSTITUTION_USER` can only SELECT and INSERT records where `institution_id = current_app_institution_id()`. Attempts to read or modify deposits of another institution return zero rows or throw an access violation.
- **Unprivileged Session Role:** When running queries under session context, the connection executes under an unprivileged `app_user` role, preventing superuser RLS bypass.

### 1.2 Cryptographically Immutable Audit Log
- **Mechanism:** PostgreSQL trigger `trg_audit_entries_append_only` attached to `audit_entries` executes `BEFORE UPDATE OR DELETE`.
- **Enforcement:**
  ```sql
  CREATE OR REPLACE FUNCTION fn_audit_entries_append_only()
  RETURNS TRIGGER AS $$
  BEGIN
    RAISE EXCEPTION 'AUDIT_IMMUTABILITY_VIOLATION: Audit trail entries cannot be updated or deleted.';
  END;
  $$ LANGUAGE plpgsql;
  ```
- **Auditor Immunity:** Even an `AICTE_ADMINISTRATOR` has no permission to update or delete audit records.

### 1.3 Lifecycle State Machine Trigger
- **Mechanism:** Trigger `trg_deposit_state_transition` intercepts all updates to `deposits.current_state`.
- **Enforcement:** Enforces the strict 20-transition matrix. Any illegal transition (e.g. `Demanded -> Verified`, `Furnished -> Approved`, `Active -> Released`, or modifications to terminal states `Superseded` and `Released`) is aborted with a PostgreSQL exception.

### 1.4 Database Separation of Duties Trigger
- **Mechanism:** Trigger `trg_release_separation_of_duties` attached to `release_requests`.
- **Enforcement:** Checks whether `NEW.approver1_id` or `NEW.approver2_id` matches the `verified_by` officer in `verification_records` for the same deposit. If a match is detected, the database rejects the update with `APPROVER_IS_VERIFIER`.

---

## 2. Document Integrity & Cryptographic Tamper Detection

### 2.1 Magic-Bytes Validation
- The upload handler (`src/lib/storage.ts`) inspects the raw file buffer binary header before storing:
  - PDF: `%PDF-` (`0x25 0x50 0x44 0x46 0x2D`)
  - PNG: `0x89 0x50 0x4E 0x47`
  - JPEG: `0xFF 0xD8 0xFF`
- Files spoofing `.pdf` extensions with executable or incorrect binary headers are rejected with `INVALID_FILE_FORMAT`.

### 2.2 SHA-256 Cryptographic Hash Check
- Upon upload, a streaming SHA-256 digest is calculated and persisted in `deposit_documents.sha256_hash`.
- Files are saved with non-enumerable UUID storage paths.
- Upon file retrieval or scrutiny, the file bytes are re-read and hashed. If the computed hash diverges from the database record, the download is blocked with `TAMPER_DETECTED` and an audit security event is logged.

---

## 3. Role-Based Access Control (RBAC) & Separation of Duties

| Statutory Role | Permitted Actions | Prohibited Actions |
| :--- | :--- | :--- |
| **`INSTITUTION_USER`** | Submit FDR, upload instrument receipts, view own deposits, request renewal/release. | View other institutions, perform verification, grant clearances, approve release. |
| **`REGIONAL_OFFICER`** | Review submissions, resolve discrepancy notes, record scrutiny notes, view RO dashboard. | Verify bank confirmation, approve release, modify audit logs. |
| **`VERIFICATION_OFFICER`** | Execute bank confirmations, record manual verification with evidence document. | **Approve release on verified deposit (Separation of duties)**. |
| **`RELEASE_APPROVER`** | Grant clearance decisions, freeze quote snapshot, approve release. | **Must not be the officer who verified the deposit**. Dual approvers must be distinct. |
| **`AICTE_ADMINISTRATOR`** | Manage user accounts, activate rule versions with audited signoff. | Alter, delete, or truncate audit entries or state logs. |
| **`AUDITOR`** | Read-only inspection across all institutions, deposits, and immutable audit logs. | Insert, update, or delete any operational or audit record. |

---

## 4. SQL Injection & Cross-Site Scripting (XSS) Prevention

- **100% Parameterized Prepared Statements:** All database interactions in `src/lib/` utilize parameterized `$1, $2, ...` query placeholders. No string concatenation of user input is permitted.
- **Type Safety & Validation:** All API payloads are validated with Zod schemas and TypeScript strict mode (`strict: true`).
- **React Auto-Escaping:** User inputs displayed in the Next.js UI are rendered via React JSX, automatically preventing HTML/script injection.

