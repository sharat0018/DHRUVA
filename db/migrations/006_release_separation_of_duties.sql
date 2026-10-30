-- Migration: 006_release_separation_of_duties.sql
-- Description: Enforces separation of duties on release approvals at the database engine level.

CREATE OR REPLACE FUNCTION validate_release_separation_of_duties()
RETURNS TRIGGER AS $$
DECLARE
    verifier_id UUID;
BEGIN
    -- 1. Check dual approvers cannot be the same user
    IF NEW.approver1_id IS NOT NULL AND NEW.approver2_id IS NOT NULL THEN
        IF NEW.approver1_id = NEW.approver2_id THEN
            RAISE EXCEPTION 'Separation of duties violation: Approver 1 and Approver 2 must be different officers (Code: DUAL_APPROVAL_SAME_ACTOR).';
        END IF;
    END IF;

    -- 2. Check approvers cannot be the officer who verified the deposit
    IF NEW.approver1_id IS NOT NULL THEN
        SELECT verified_by INTO verifier_id 
        FROM verification_records 
        WHERE deposit_id = NEW.deposit_id AND verified_by IS NOT NULL 
        LIMIT 1;

        IF verifier_id IS NOT NULL AND NEW.approver1_id = verifier_id THEN
            RAISE EXCEPTION 'Separation of duties violation: Release approver cannot be the officer who verified this deposit (Code: APPROVER_IS_VERIFIER).';
        END IF;
    END IF;

    IF NEW.approver2_id IS NOT NULL THEN
        SELECT verified_by INTO verifier_id 
        FROM verification_records 
        WHERE deposit_id = NEW.deposit_id AND verified_by IS NOT NULL 
        LIMIT 1;

        IF verifier_id IS NOT NULL AND NEW.approver2_id = verifier_id THEN
            RAISE EXCEPTION 'Separation of duties violation: Second release approver cannot be the officer who verified this deposit (Code: APPROVER_IS_VERIFIER).';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_release_separation_of_duties ON release_requests;

CREATE TRIGGER trg_release_separation_of_duties
BEFORE INSERT OR UPDATE OF approver1_id, approver2_id ON release_requests
FOR EACH ROW
EXECUTE FUNCTION validate_release_separation_of_duties();

