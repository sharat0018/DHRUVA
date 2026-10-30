-- Migration: 004_rls_policies.sql
-- Description: Row-Level Security policies enforcing institutional isolation and role boundaries in PostgreSQL.

-- Setup unprivileged application role that obeys RLS (non-superuser)
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'app_user') THEN
    CREATE ROLE app_user NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO app_user;
GRANT ALL ON ALL TABLES IN SCHEMA public TO app_user;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO app_user;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO app_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO app_user;

-- Session context helper functions (compatible with both standalone Postgres/PGlite and Supabase)
CREATE OR REPLACE FUNCTION current_app_user_id() RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_user_id', true), '')::uuid;
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION current_app_user_role() RETURNS TEXT AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_user_role', true), '');
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION current_app_institution_id() RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_institution_id', true), '')::uuid;
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- Enable Row Level Security and FORCE it so table owner/superuser also adheres to policies
ALTER TABLE institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE institutions FORCE ROW LEVEL SECURITY;

ALTER TABLE deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE deposits FORCE ROW LEVEL SECURITY;

ALTER TABLE deposit_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE deposit_documents FORCE ROW LEVEL SECURITY;

ALTER TABLE release_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE release_requests FORCE ROW LEVEL SECURITY;

ALTER TABLE verification_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_records FORCE ROW LEVEL SECURITY;

ALTER TABLE discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE discrepancies FORCE ROW LEVEL SECURITY;

ALTER TABLE clearance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE clearance_records FORCE ROW LEVEL SECURITY;

ALTER TABLE audit_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_entries FORCE ROW LEVEL SECURITY;

-- 1. INSTITUTIONS POLICIES
DROP POLICY IF EXISTS p_institutions_select ON institutions;
CREATE POLICY p_institutions_select ON institutions
FOR SELECT USING (
    current_app_user_role() IN ('REGIONAL_OFFICER', 'VERIFICATION_OFFICER', 'RELEASE_APPROVER', 'AICTE_ADMINISTRATOR', 'AUDITOR')
    OR id = current_app_institution_id()
);

-- 2. DEPOSITS POLICIES
DROP POLICY IF EXISTS p_deposits_select ON deposits;
CREATE POLICY p_deposits_select ON deposits
FOR SELECT USING (
    current_app_user_role() IN ('REGIONAL_OFFICER', 'VERIFICATION_OFFICER', 'RELEASE_APPROVER', 'AICTE_ADMINISTRATOR', 'AUDITOR')
    OR institution_id = current_app_institution_id()
);

DROP POLICY IF EXISTS p_deposits_insert ON deposits;
CREATE POLICY p_deposits_insert ON deposits
FOR INSERT WITH CHECK (
    current_app_user_role() = 'AICTE_ADMINISTRATOR'
    OR (current_app_user_role() = 'INSTITUTION_USER' AND institution_id = current_app_institution_id())
);

DROP POLICY IF EXISTS p_deposits_update ON deposits;
CREATE POLICY p_deposits_update ON deposits
FOR UPDATE USING (
    current_app_user_role() IN ('REGIONAL_OFFICER', 'VERIFICATION_OFFICER', 'RELEASE_APPROVER', 'AICTE_ADMINISTRATOR')
    OR (current_app_user_role() = 'INSTITUTION_USER' AND institution_id = current_app_institution_id())
);

-- 3. DEPOSIT DOCUMENTS POLICIES
DROP POLICY IF EXISTS p_deposit_documents_select ON deposit_documents;
CREATE POLICY p_deposit_documents_select ON deposit_documents
FOR SELECT USING (
    current_app_user_role() IN ('REGIONAL_OFFICER', 'VERIFICATION_OFFICER', 'RELEASE_APPROVER', 'AICTE_ADMINISTRATOR', 'AUDITOR')
    OR EXISTS (
        SELECT 1 FROM deposits d 
        WHERE d.id = deposit_documents.deposit_id 
        AND d.institution_id = current_app_institution_id()
    )
);

-- 4. AUDIT ENTRIES POLICIES
DROP POLICY IF EXISTS p_audit_entries_select ON audit_entries;
CREATE POLICY p_audit_entries_select ON audit_entries
FOR SELECT USING (
    current_app_user_role() IN ('REGIONAL_OFFICER', 'VERIFICATION_OFFICER', 'RELEASE_APPROVER', 'AICTE_ADMINISTRATOR', 'AUDITOR')
    OR current_app_user_id() = actor_id
);

DROP POLICY IF EXISTS p_audit_entries_insert ON audit_entries;
CREATE POLICY p_audit_entries_insert ON audit_entries
FOR INSERT WITH CHECK (
    TRUE -- Service writes audit entries atomically within transactions
);
