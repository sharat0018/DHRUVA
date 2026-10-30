# DHRUVA – SIH26265 Database Architecture & Schema Specification

**Database Engine**: PostgreSQL 16 compatible (ElectricSQL PGlite embedded in local/dev; standard PostgreSQL in production)  
**Encoding**: UTF-8  
**Architecture Pattern**: Multi-Tenant Isolated with Database-Level Row-Level Security (RLS) & Triggered Audit Immutability  

---

## 1. Domain Entity Relationship Diagram

```mermaid
erDiagram
    INSTITUTIONS ||--o{ USERS : "employs"
    INSTITUTIONS ||--o{ DEPOSITS : "submits"
    DEPOSITS ||--o{ DOCUMENTS : "attaches"
    DEPOSITS ||--o{ DISCREPANCIES : "flags"
    DEPOSITS ||--o{ ALERTS : "triggers"
    DEPOSITS ||--o| RELEASE_REQUESTS : "requests"
    DEPOSITS ||--o| DEPOSITS : "parent / replacement renewal"
    USERS ||--o{ AUDIT_ENTRIES : "authors"
    RULE_VERSIONS ||--o{ USERS : "approved_by"
```

---

## 2. Table Specifications

### 2.1 `institutions`
Stores technical institutions approved by or seeking approval from AICTE.
- `id` (UUID, PK): System identifier.
- `name` (TEXT, NOT NULL): Official legal name of technical institution.
- `code` (TEXT, UNIQUE, NOT NULL): AICTE institutional identifier (e.g., `1-1002345671`).
- `institution_type` (TEXT, NOT NULL): e.g., `ENGINEERING`, `MANAGEMENT`, `POLYTECHNIC`.
- `programmes` (TEXT[], NOT NULL): Approved academic programs.
- `status` (TEXT, NOT NULL): `ACTIVE | SUSPENDED | CLOSED`.
- `region` (TEXT, NOT NULL): AICTE administrative jurisdiction (e.g., `NORTHERN`, `WESTERN`).
- `is_synthetic` (BOOLEAN, DEFAULT false): Identifies benchmark demonstration records.
- `created_at` (TIMESTAMPTZ, DEFAULT NOW()).

### 2.2 `users`
Authenticated statutory operators and institutional signatories.
- `id` (UUID, PK): Unique actor ID.
- `institution_id` (UUID, FK -> institutions.id, NULLABLE): Mandatory for `INSTITUTION_USER`.
- `email` (TEXT, UNIQUE, NOT NULL): Official identity.
- `password_hash` (TEXT, NOT NULL): Cryptographic digest.
- `name` (TEXT, NOT NULL): Designatory title and officer name.
- `role` (TEXT, NOT NULL):
  - `INSTITUTION_USER`
  - `REGIONAL_OFFICER`
  - `VERIFICATION_OFFICER`
  - `RELEASE_APPROVER`
  - `AICTE_ADMINISTRATOR`
  - `AUDITOR`
- `is_active` (BOOLEAN, DEFAULT true).
- `created_at` (TIMESTAMPTZ, DEFAULT NOW()).

### 2.3 `deposits`
Centralized joint security deposit and FDR instrument registry.
- `id` (UUID, PK): Unique instrument ID.
- `institution_id` (UUID, FK -> institutions.id, NOT NULL).
- `deposit_type` (TEXT, NOT NULL): `FDR | BANK_GUARANTEE`.
- `reference_number` (TEXT, NOT NULL): Bank receipt or FDR reference number.
- `bank_name` (TEXT, NOT NULL): Scheduled commercial bank name.
- `branch` (TEXT, NOT NULL): Issuing bank branch location.
- `amount` (NUMERIC(14, 2), NOT NULL): Principal sum in INR.
- `issue_date` (DATE, NOT NULL): Bank issue date.
- `maturity_date` (DATE, NOT NULL): Scheduled maturity date.
- `lock_in_end_date` (DATE, NOT NULL): 10-year statutory lock-in date.
- `current_state` (TEXT, NOT NULL): One of the 14 governed states.
- `parent_deposit_id` (UUID, FK -> deposits.id, NULLABLE): Links renewal replacement to parent FDR.
- `replacement_deposit_id` (UUID, FK -> deposits.id, NULLABLE): Inverse linkage.
- `is_synthetic` (BOOLEAN, DEFAULT false): Identifies benchmark scenario data.
- `metadata` (JSONB, DEFAULT '{}'): Stores source authority tag (`verification_source`).
- `created_at` (TIMESTAMPTZ, DEFAULT NOW()).
- `updated_at` (TIMESTAMPTZ, DEFAULT NOW()).

### 2.4 `audit_entries`
Immutable append-only audit trail recording every state change and sensitive operation.
- `id` (UUID, PK): Unique audit event ID.
- `timestamp` (TIMESTAMPTZ, DEFAULT NOW()).
- `actor_id` (UUID, FK -> users.id, NULLABLE).
- `actor_role` (TEXT, NULLABLE): Preserved actor designation.
- `action` (TEXT, NOT NULL): Action identifier (e.g., `DEPOSIT_ACTIVATED`, `RULE_ACTIVATED`).
- `entity_type` (TEXT, NOT NULL): e.g., `deposit`, `rule_version`, `release_request`.
- `entity_id` (UUID, NOT NULL): Target entity ID.
- `previous_state` (JSONB): State prior to execution.
- `after_state` (JSONB): Resulting state.
- `reason` (TEXT): Formal justification or officer note.
- `metadata` (JSONB): Correlation ID, IP address, and cryptographic hashes.

### 2.5 `documents`
Stores metadata and cryptographic SHA-256 digests of uploaded FDR instruments and NOC certificates.
- `id` (UUID, PK).
- `deposit_id` (UUID, FK -> deposits.id, NOT NULL).
- `file_name` (TEXT, NOT NULL).
- `file_size` (INTEGER, NOT NULL).
- `mime_type` (TEXT, NOT NULL).
- `sha256_hash` (TEXT, NOT NULL): Computed SHA-256 digest for tamper detection.
- `document_type` (TEXT, NOT NULL): `FDR_RECEIPT | JOINT_UNDERTAKING | BANK_CONFIRMATION_LETTER | NOC_CERTIFICATE`.
- `storage_path` (TEXT, NOT NULL).
- `uploaded_by` (UUID, FK -> users.id, NOT NULL).
- `uploaded_at` (TIMESTAMPTZ, DEFAULT NOW()).

### 2.6 `discrepancies`
Isolates mismatches flagged during bank verification or officer scrutiny.
- `id` (UUID, PK).
- `deposit_id` (UUID, FK -> deposits.id, NOT NULL).
- `field_name` (TEXT, NOT NULL): Mismatched field (e.g., `amount`, `maturity_date`).
- `submitted_value` (TEXT, NOT NULL): Value furnished by institution.
- `confirmed_value` (TEXT, NOT NULL): Value asserted by bank confirmation.
- `status` (TEXT, NOT NULL): `open | resolved`.
- `flagged_by` (UUID, FK -> users.id, NOT NULL).
- `resolved_by` (UUID, FK -> users.id, NULLABLE).
- `resolution_note` (TEXT, NULLABLE): Mandatory officer scrutiny explanation.
- `created_at` (TIMESTAMPTZ, DEFAULT NOW()).
- `resolved_at` (TIMESTAMPTZ, NULLABLE).

### 2.7 `alerts`
Persistent delivery log for statutory maturity and discrepancy notifications.
- `id` (UUID, PK).
- `deposit_id` (UUID, FK -> deposits.id, NOT NULL).
- `alert_type` (TEXT, NOT NULL): `EXPIRING_REMINDER_60 | EXPIRING_REMINDER_30 | EXPIRING_REMINDER_7 | MATURED_NOTICE | DISCREPANCY_NOTICE | ESCALATION_OVERDUE`.
- `channel` (TEXT, NOT NULL): `EMAIL | SMS`.
- `recipient` (TEXT, NOT NULL): Target email or telephone.
- `status` (TEXT, NOT NULL): `PENDING | SENT | FAILED | ESCALATED`.
- `attempts` (INTEGER, DEFAULT 0): Delivery attempt count.
- `sent_at` (TIMESTAMPTZ, NULLABLE).
- `created_at` (TIMESTAMPTZ, DEFAULT NOW()).

### 2.8 `release_requests`
Governs discharge prerequisites, clearance cells, quote calculation, and dual approval.
- `id` (UUID, PK).
- `deposit_id` (UUID, FK -> deposits.id, NOT NULL).
- `status` (TEXT, NOT NULL): `PENDING_CLEARANCES | CLEARED | APPROVED | REJECTED | RELEASED`.
- `requested_by` (UUID, FK -> users.id, NOT NULL).
- `quote_snapshot` (JSONB, NOT NULL): Frozen refund formula calculation.
- `clearance_cells` (JSONB, NOT NULL): Verification status of Cells A, B, and C.
- `approvals` (JSONB, NOT NULL): Array of authorized approver IDs and timestamps.
- `completed_at` (TIMESTAMPTZ, NULLABLE).
- `created_at` (TIMESTAMPTZ, DEFAULT NOW()).

### 2.9 `rule_versions`
Catalog of Approval Process Handbook regulations and operational parameters.
- `id` (UUID, PK).
- `rule_key` (TEXT, NOT NULL): Standard regulation key.
- `value` (JSONB, NOT NULL): Numeric or structured threshold.
- `unit` (TEXT, NULLABLE): e.g., `Years`, `Days`, `%`, `INR`, `Count`.
- `scope` (TEXT, NOT NULL, DEFAULT 'GLOBAL').
- `edition` (TEXT, NOT NULL): Handbook edition (`APH 2024-27`, `APH 2020-21`).
- `clause_reference` (TEXT, NULLABLE): Specific clause in handbook.
- `page_reference` (TEXT, NULLABLE): Official gazette page number.
- `status` (TEXT, NOT NULL, DEFAULT 'pending_confirmation'): `pending_confirmation | active | retired`.
- `approved_by` (UUID, FK -> users.id, NULLABLE).
- `created_at` (TIMESTAMPTZ, DEFAULT NOW()).

---

## 3. Database Triggers & Security Enforcement

### 3.1 Append-Only Audit Immutability (`002_append_only_audit.sql`)
```sql
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'DATABASE LEVEL SECURITY VIOLATION: audit_entries is strictly append-only. Modification and deletion are prohibited by trigger trg_prevent_audit_mutation.';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_audit_mutation
BEFORE UPDATE OR DELETE ON audit_entries
FOR EACH ROW EXECUTE FUNCTION prevent_audit_modification();
```

### 3.2 Governed Lifecycle State Machine (`003_state_constraints.sql`)
Enforces the 20 legal transitions across the 14 states at the database engine level. Blocks transitions from terminal states (`Released`, `Superseded`).

### 3.3 Multi-Tenant Row-Level Security (`004_rls_policies.sql`)
Enables PostgreSQL RLS on `deposits`, `documents`, `institutions`, and `release_requests`.
`INSTITUTION_USER` cannot see or modify rows outside their `current_setting('app.current_institution_id')`.

