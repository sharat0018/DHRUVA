import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb, withSession } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';

describe('Row Level Security (RLS) & Multi-Tenant Isolation', () => {
  let db: PGlite;
  let instAId: string;
  let instBId: string;
  let depositAId: string;
  let depositBId: string;

  beforeEach(async () => {
    db = await createTestDb();

    // 1. Insert Institution A and Institution B
    const instARes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('Delhi Technical Institute', 'DTI-001', 'Private-Self Financed', 'Northern')
      RETURNING id;
    `);
    instAId = instARes.rows[0].id;

    const instBRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('Mumbai Polytechnic', 'MPT-002', 'Govt', 'Western')
      RETURNING id;
    `);
    instBId = instBRes.rows[0].id;

    // 2. Insert deposits for each institution
    const depARes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', 'FDR-INST-A-001', 'State Bank of India', 'Delhi Central',
        1000000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded'
      ) RETURNING id;
    `, [instAId]);
    depositAId = depARes.rows[0].id;

    const depBRes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', 'FDR-INST-B-002', 'Bank of Baroda', 'Mumbai Fort',
        1500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded'
      ) RETURNING id;
    `, [instBId]);
    depositBId = depBRes.rows[0].id;
  });

  it('restricts INSTITUTION_USER to only viewing their own institution deposits', async () => {
    // Run under session of Institution A user
    await withSession({
      userId: '11111111-1111-1111-1111-111111111111',
      role: 'INSTITUTION_USER',
      institutionId: instAId,
    }, async (sessionDb) => {
      const res = await sessionDb.query<{ id: string; reference_number: string }>(`
        SELECT id, reference_number FROM deposits;
      `);

      // Should only see Institution A's deposit
      expect(res.rows.length).toBe(1);
      expect(res.rows[0].id).toBe(depositAId);
      expect(res.rows[0].reference_number).toBe('FDR-INST-A-001');

      // Attempting to query Institution B's deposit directly returns nothing
      const targetB = await sessionDb.query<{ id: string }>(`
        SELECT id FROM deposits WHERE id = $1;
      `, [depositBId]);
      expect(targetB.rows.length).toBe(0);
    }, db);
  });

  it('allows REGIONAL_OFFICER and AUDITOR to view deposits across all institutions', async () => {
    // Run under session of Regional Officer
    await withSession({
      userId: '22222222-2222-2222-2222-222222222222',
      role: 'REGIONAL_OFFICER',
    }, async (sessionDb) => {
      const res = await sessionDb.query<{ id: string }>(`
        SELECT id FROM deposits ORDER BY reference_number;
      `);
      expect(res.rows.length).toBe(2);
      expect(res.rows.map(r => r.id)).toEqual([depositAId, depositBId]);
    }, db);

    // Run under session of Auditor
    await withSession({
      userId: '33333333-3333-3333-3333-333333333333',
      role: 'AUDITOR',
    }, async (sessionDb) => {
      const res = await sessionDb.query<{ id: string }>(`
        SELECT id FROM deposits ORDER BY reference_number;
      `);
      expect(res.rows.length).toBe(2);
    }, db);
  });

  it('prevents INSTITUTION_USER from inserting deposits for a different institution', async () => {
    await withSession({
      userId: '11111111-1111-1111-1111-111111111111',
      role: 'INSTITUTION_USER',
      institutionId: instAId,
    }, async (sessionDb) => {
      // Attempt to insert deposit belonging to Institution B
      await expect(
        sessionDb.query(`
          INSERT INTO deposits (
            institution_id, deposit_type, reference_number, bank_name, branch,
            amount, issue_date, maturity_date, lock_in_end_date, current_state
          ) VALUES (
            $1, 'FDR', 'FDR-FORGERY-ATTEMPT', 'Fraud Bank', 'Branch',
            500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded'
          );
        `, [instBId])
      ).rejects.toThrow();
    }, db);
  });
});

