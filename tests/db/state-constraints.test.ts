import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';

describe('Database State Machine Constraints', () => {
  let db: PGlite;
  let depositId: string;

  beforeEach(async () => {
    db = await createTestDb();

    // Create an institution and initial Demanded deposit
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('Apex College of Engineering', 'APEX-ENG-001', 'Private-Self Financed', 'Western')
      RETURNING id;
    `);
    const instId = instRes.rows[0].id;

    const depRes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', 'FDR-STATE-TEST-100', 'Punjab National Bank', 'Connaught Place',
        2500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded'
      ) RETURNING id;
    `, [instId]);
    depositId = depRes.rows[0].id;
  });

  it('allows valid state progression: Demanded -> Furnished -> Verified -> Active', async () => {
    // 1. Demanded -> Furnished
    await db.query(`UPDATE deposits SET current_state = 'Furnished' WHERE id = $1;`, [depositId]);
    let res = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(res.rows[0].current_state).toBe('Furnished');

    // 2. Furnished -> Verified
    await db.query(`UPDATE deposits SET current_state = 'Verified' WHERE id = $1;`, [depositId]);
    res = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(res.rows[0].current_state).toBe('Verified');

    // 3. Verified -> Active
    await db.query(`UPDATE deposits SET current_state = 'Active' WHERE id = $1;`, [depositId]);
    res = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(res.rows[0].current_state).toBe('Active');
  });

  it('allows Furnished -> Rejected -> Demanded resubmission path', async () => {
    // Demanded -> Furnished
    await db.query(`UPDATE deposits SET current_state = 'Furnished' WHERE id = $1;`, [depositId]);

    // Furnished -> Rejected (regional officer rejection)
    await db.query(`UPDATE deposits SET current_state = 'Rejected' WHERE id = $1;`, [depositId]);
    let res = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(res.rows[0].current_state).toBe('Rejected');

    // Rejected -> Demanded (allows resubmission)
    await db.query(`UPDATE deposits SET current_state = 'Demanded' WHERE id = $1;`, [depositId]);
    res = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(res.rows[0].current_state).toBe('Demanded');
  });

  it('allows Furnished -> Discrepancy -> Furnished loop', async () => {
    // Demanded -> Furnished
    await db.query(`UPDATE deposits SET current_state = 'Furnished' WHERE id = $1;`, [depositId]);

    // Furnished -> Discrepancy
    await db.query(`UPDATE deposits SET current_state = 'Discrepancy' WHERE id = $1;`, [depositId]);
    let res = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(res.rows[0].current_state).toBe('Discrepancy');

    // Discrepancy -> Furnished (resolved with note)
    await db.query(`UPDATE deposits SET current_state = 'Furnished' WHERE id = $1;`, [depositId]);
    res = await db.query<{ current_state: string }>(`SELECT current_state FROM deposits WHERE id = $1;`, [depositId]);
    expect(res.rows[0].current_state).toBe('Furnished');
  });

  it('strictly blocks invalid/illegal transitions at the database level', async () => {
    // Attempt Demanded -> Active directly (bypassing Furnished and Verified)
    await expect(
      db.query(`UPDATE deposits SET current_state = 'Active' WHERE id = $1;`, [depositId])
    ).rejects.toThrow(/INVALID_STATE_TRANSITION/);

    // Attempt Demanded -> Released directly
    await expect(
      db.query(`UPDATE deposits SET current_state = 'Released' WHERE id = $1;`, [depositId])
    ).rejects.toThrow(/INVALID_STATE_TRANSITION/);

    // Move to Furnished, then attempt Furnished -> Released directly
    await db.query(`UPDATE deposits SET current_state = 'Furnished' WHERE id = $1;`, [depositId]);
    await expect(
      db.query(`UPDATE deposits SET current_state = 'Released' WHERE id = $1;`, [depositId])
    ).rejects.toThrow(/INVALID_STATE_TRANSITION/);
  });
});

