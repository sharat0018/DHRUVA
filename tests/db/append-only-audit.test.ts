import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';

describe('Append-Only Audit Engine (Immutability Enforcement)', () => {
  let db: PGlite;

  beforeEach(async () => {
    db = await createTestDb();
  });

  it('allows INSERT of new audit entries', async () => {
    const insertRes = await db.query<{ id: string; action: string }>(`
      INSERT INTO audit_entries (
        action, entity_type, entity_id, before_state, after_state, reason
      ) VALUES (
        'FDR_SUBMITTED', 'deposit', 'dep-12345', '{"state": "Demanded"}', '{"state": "Furnished"}', 'Institution furnished FDR receipt'
      ) RETURNING id, action;
    `);

    expect(insertRes.rows.length).toBe(1);
    expect(insertRes.rows[0].id).toBeDefined();
    expect(insertRes.rows[0].action).toBe('FDR_SUBMITTED');
  });

  it('strictly blocks UPDATE on audit_entries at the database level', async () => {
    // Insert an audit record
    const insertRes = await db.query<{ id: string }>(`
      INSERT INTO audit_entries (
        action, entity_type, entity_id, before_state, after_state, reason
      ) VALUES (
        'FDR_VERIFIED', 'deposit', 'dep-99999', '{"state": "Furnished"}', '{"state": "Verified"}', 'Verified by officer'
      ) RETURNING id;
    `);
    const auditId = insertRes.rows[0].id;

    // Attempt to tamper with/update the audit record
    await expect(
      db.query(`
        UPDATE audit_entries 
        SET reason = 'Tampered reason - attempted falsification'
        WHERE id = $1;
      `, [auditId])
    ).rejects.toThrow(/AUDIT_IMMUTABILITY_VIOLATION/);

    // Verify record remains untouched
    const verifyRes = await db.query<{ reason: string }>(`
      SELECT reason FROM audit_entries WHERE id = $1;
    `, [auditId]);
    expect(verifyRes.rows[0].reason).toBe('Verified by officer');
  });

  it('strictly blocks DELETE on audit_entries at the database level', async () => {
    // Insert an audit record
    const insertRes = await db.query<{ id: string }>(`
      INSERT INTO audit_entries (
        action, entity_type, entity_id, before_state, after_state, reason
      ) VALUES (
        'RELEASE_APPROVED', 'deposit', 'dep-88888', '{"state": "Cleared"}', '{"state": "Approved"}', 'Formal release approval'
      ) RETURNING id;
    `);
    const auditId = insertRes.rows[0].id;

    // Attempt to delete the audit record
    await expect(
      db.query(`
        DELETE FROM audit_entries WHERE id = $1;
      `, [auditId])
    ).rejects.toThrow(/AUDIT_IMMUTABILITY_VIOLATION/);

    // Verify record still exists
    const countRes = await db.query<{ count: string }>(`
      SELECT COUNT(*)::text as count FROM audit_entries WHERE id = $1;
    `, [auditId]);
    expect(countRes.rows[0].count).toBe('1');
  });
});

