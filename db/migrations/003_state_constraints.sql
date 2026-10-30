-- Migration: 003_state_constraints.sql
-- Description: Enforces strict state transitions on deposits table at the database engine level.

CREATE OR REPLACE FUNCTION validate_deposit_state_transition()
RETURNS TRIGGER AS $$
DECLARE
    is_valid BOOLEAN := FALSE;
BEGIN
    -- If state has not changed, allow update
    IF OLD.current_state = NEW.current_state THEN
        RETURN NEW;
    END IF;

    -- Valid transitions matrix:
    -- Demanded -> Furnished
    -- Furnished -> Discrepancy, Verified, Rejected
    -- Discrepancy -> Furnished
    -- Rejected -> Demanded
    -- Verified -> Active, Superseded
    -- Active -> Expiring, Renewal pending, Superseded
    -- Expiring -> Matured, Renewal pending
    -- Matured -> Renewal pending, Release requested
    -- Renewal pending -> Verified
    -- Release requested -> Cleared, Rejected
    -- Cleared -> Approved
    -- Approved -> Released

    IF OLD.current_state = 'Demanded' AND NEW.current_state = 'Furnished' THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Furnished' AND NEW.current_state IN ('Discrepancy', 'Verified', 'Rejected') THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Discrepancy' AND NEW.current_state = 'Furnished' THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Rejected' AND NEW.current_state = 'Demanded' THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Verified' AND NEW.current_state IN ('Active', 'Superseded') THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Active' AND NEW.current_state IN ('Expiring', 'Renewal pending', 'Superseded') THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Expiring' AND NEW.current_state IN ('Matured', 'Renewal pending') THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Matured' AND NEW.current_state IN ('Renewal pending', 'Release requested') THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Renewal pending' AND NEW.current_state = 'Verified' THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Release requested' AND NEW.current_state IN ('Cleared', 'Rejected') THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Cleared' AND NEW.current_state = 'Approved' THEN
        is_valid := TRUE;
    ELSIF OLD.current_state = 'Approved' AND NEW.current_state = 'Released' THEN
        is_valid := TRUE;
    END IF;

    IF NOT is_valid THEN
        RAISE EXCEPTION 'Invalid deposit state transition from % to % (Code: INVALID_STATE_TRANSITION)', OLD.current_state, NEW.current_state;
    END IF;

    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_deposit_state_transition ON deposits;

CREATE TRIGGER trg_deposit_state_transition
BEFORE UPDATE OF current_state ON deposits
FOR EACH ROW
EXECUTE FUNCTION validate_deposit_state_transition();

