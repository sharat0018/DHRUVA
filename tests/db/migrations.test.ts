import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';

describe('Database Schema & Migrations', () => {
  let db: PGlite;

  beforeEach(async () => {
    db = await createTestDb();
  });

  it('successfully creates all required domain tables', async () => {
    const res = await db.query<{ tablename: string }>(`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename;
    `);

    const tableNames = res.rows.map(r => r.tablename);
    const expectedTables = [
      'alerts',
      'audit_entries',
      'clearance_records',
      'deposit_documents',
      'deposits',
      'discrepancies',
      'institutions',
      'release_requests',
      'rule_versions',
      'users',
      'verification_records',
    ];

    for (const table of expectedTables) {
      expect(tableNames).toContain(table);
    }
  });

  it('enforces table foreign key relationships and types', async () => {
    // Insert an institution
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('National Institute of Technology Test', 'NIT-TEST-001', 'Govt', 'Northern')
      RETURNING id;
    `);
    const instId = instRes.rows[0].id;

    // Insert a deposit linked to this institution
    const depRes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', 'FDR-MIGRATION-TEST-001', 'State Bank of India', 'Main Branch',
        1000000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded'
      ) RETURNING id;
    `, [instId]);

    expect(depRes.rows[0].id).toBeDefined();

    // Verify invalid foreign key is rejected
    await expect(
      db.query(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state
        ) VALUES (
          '00000000-0000-0000-0000-000000000000', 'FDR', 'FDR-FAIL', 'Bank', 'Branch',
          500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded'
        );
      `)
    ).rejects.toThrow();
  });
});

