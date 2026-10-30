-- Migration: 002_append_only_audit.sql
-- Description: Enforces append-only immutability on audit_entries at the database engine level.

CREATE OR REPLACE FUNCTION prevent_audit_tampering()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit entries are immutable and append-only. UPDATE and DELETE operations are strictly prohibited (Code: AUDIT_IMMUTABILITY_VIOLATION).';
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_entries_append_only ON audit_entries;

CREATE TRIGGER trg_audit_entries_append_only
BEFORE UPDATE OR DELETE ON audit_entries
FOR EACH ROW
EXECUTE FUNCTION prevent_audit_tampering();

