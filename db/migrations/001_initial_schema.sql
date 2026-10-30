-- Migration: 001_initial_schema.sql
-- Description: Core schema for AICTE Security Deposit & FDR Portal (SIH26265)
-- Note: gen_random_uuid() is built natively into PostgreSQL 13+ / 16+

-- Institutions Table
CREATE TABLE IF NOT EXISTS institutions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    institution_type TEXT NOT NULL,
    programmes JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'CLOSED')),
    region TEXT NOT NULL DEFAULT 'Central',
    is_synthetic BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN (
        'INSTITUTION_USER',
        'REGIONAL_OFFICER',
        'VERIFICATION_OFFICER',
        'RELEASE_APPROVER',
        'AICTE_ADMINISTRATOR',
        'AUDITOR'
    )),
    institution_id UUID REFERENCES institutions(id) ON DELETE SET NULL,
    totp_enabled BOOLEAN DEFAULT FALSE,
    totp_secret TEXT,
    is_synthetic BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Rule Versions Table
CREATE TABLE IF NOT EXISTS rule_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_key TEXT NOT NULL,
    value JSONB NOT NULL,
    unit TEXT,
    scope TEXT NOT NULL DEFAULT 'GLOBAL',
    edition TEXT NOT NULL,
    clause_reference TEXT,
    page_reference TEXT,
    effective_from TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    effective_to TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'pending_confirmation' CHECK (status IN ('pending_confirmation', 'active', 'retired')),
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Deposits Table
CREATE TABLE IF NOT EXISTS deposits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    deposit_type TEXT NOT NULL CHECK (deposit_type IN ('FDR', 'BANK_GUARANTEE')),
    reference_number TEXT NOT NULL UNIQUE,
    bank_name TEXT NOT NULL,
    branch TEXT NOT NULL,
    amount NUMERIC(15, 2) NOT NULL CHECK (amount > 0),
    issue_date DATE NOT NULL,
    maturity_date DATE NOT NULL,
    lock_in_end_date DATE NOT NULL,
    current_state TEXT NOT NULL DEFAULT 'Demanded' CHECK (current_state IN (
        'Demanded',
        'Furnished',
        'Discrepancy',
        'Verified',
        'Active',
        'Expiring',
        'Matured',
        'Renewal pending',
        'Superseded',
        'Release requested',
        'Cleared',
        'Approved',
        'Released',
        'Rejected'
    )),
    parent_deposit_id UUID REFERENCES deposits(id) ON DELETE SET NULL,
    rule_version_id UUID REFERENCES rule_versions(id) ON DELETE SET NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_synthetic BOOLEAN DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Deposit Documents Table
CREATE TABLE IF NOT EXISTS deposit_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deposit_id UUID NOT NULL REFERENCES deposits(id) ON DELETE CASCADE,
    document_type TEXT NOT NULL CHECK (document_type IN (
        'FDR_RECEIPT',
        'NOC',
        'BANK_CONFIRMATION_LETTER',
        'RENEWAL_REQUEST',
        'SCRUTINY_NOTE',
        'OTHER'
    )),
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    sha256_hash TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    mime_type TEXT NOT NULL,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Verification Records Table
CREATE TABLE IF NOT EXISTS verification_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deposit_id UUID NOT NULL REFERENCES deposits(id) ON DELETE CASCADE,
    method TEXT NOT NULL CHECK (method IN ('bank_confirmation', 'manual_review')),
    result TEXT NOT NULL CHECK (result IN ('confirmed', 'mismatch', 'pending')),
    evidence_reference TEXT NOT NULL,
    notes TEXT,
    verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Discrepancies Table
CREATE TABLE IF NOT EXISTS discrepancies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deposit_id UUID NOT NULL REFERENCES deposits(id) ON DELETE CASCADE,
    field_name TEXT NOT NULL,
    submitted_value TEXT NOT NULL,
    confirmed_value TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
    resolution_note TEXT,
    resolved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Release Requests Table
CREATE TABLE IF NOT EXISTS release_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deposit_id UUID NOT NULL REFERENCES deposits(id) ON DELETE RESTRICT,
    requested_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    requested_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    quote_snapshot JSONB,
    status TEXT NOT NULL DEFAULT 'REQUESTED' CHECK (status IN (
        'REQUESTED',
        'CLEARED',
        'APPROVED',
        'RELEASED',
        'REJECTED'
    )),
    approver1_id UUID REFERENCES users(id) ON DELETE SET NULL,
    approved1_at TIMESTAMPTZ,
    approver2_id UUID REFERENCES users(id) ON DELETE SET NULL,
    approved2_at TIMESTAMPTZ,
    rejection_reason TEXT,
    rejected_by UUID REFERENCES users(id) ON DELETE SET NULL,
    rejected_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

-- Clearance Records Table
CREATE TABLE IF NOT EXISTS clearance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    release_request_id UUID NOT NULL REFERENCES release_requests(id) ON DELETE CASCADE,
    cell_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CLEARED', 'REJECTED')),
    decided_by UUID REFERENCES users(id) ON DELETE SET NULL,
    decided_at TIMESTAMPTZ,
    note TEXT
);

-- Alerts Table
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deposit_id UUID NOT NULL REFERENCES deposits(id) ON DELETE CASCADE,
    alert_type TEXT NOT NULL CHECK (alert_type IN (
        'EXPIRING_REMINDER_60',
        'EXPIRING_REMINDER_30',
        'EXPIRING_REMINDER_7',
        'MATURED_NOTICE',
        'DISCREPANCY_NOTICE',
        'ESCALATION_OVERDUE'
    )),
    scheduled_for DATE NOT NULL,
    sent_at TIMESTAMPTZ,
    channel TEXT NOT NULL DEFAULT 'EMAIL' CHECK (channel IN ('EMAIL', 'SMS')),
    delivery_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (delivery_status IN ('PENDING', 'SENT', 'FAILED', 'ESCALATED')),
    attempts INTEGER NOT NULL DEFAULT 0,
    recipient_email TEXT NOT NULL,
    last_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Audit Entries Table (Append-Only)
CREATE TABLE IF NOT EXISTS audit_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    before_state JSONB,
    after_state JSONB,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indices for performance
CREATE INDEX IF NOT EXISTS idx_deposits_institution ON deposits(institution_id);
CREATE INDEX IF NOT EXISTS idx_deposits_state ON deposits(current_state);
CREATE INDEX IF NOT EXISTS idx_deposits_ref ON deposits(reference_number);
CREATE INDEX IF NOT EXISTS idx_deposits_maturity ON deposits(maturity_date);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_entries(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(delivery_status, scheduled_for);
