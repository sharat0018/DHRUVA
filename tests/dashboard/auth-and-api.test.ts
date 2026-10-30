import { describe, it, expect, beforeAll } from 'vitest';
import { createTestDb } from '@/lib/db';
import { runDatabaseSeed } from '@/lib/seed';
import crypto from 'crypto';

describe('Authentication & Persona API Logic', () => {
  let db: any;

  beforeAll(async () => {
    db = await createTestDb();
    await runDatabaseSeed({ allowDemoDefaults: true }, db);
  });

  it('1. Quick Role Login: Retrieves default account for each of the 6 roles', async () => {
    const roles = [
      'INSTITUTION_USER',
      'REGIONAL_OFFICER',
      'VERIFICATION_OFFICER',
      'RELEASE_APPROVER',
      'AICTE_ADMINISTRATOR',
      'AUDITOR',
    ];

    for (const role of roles) {
      const res = await db.query(
        `SELECT u.id, u.email, u.name, u.role, u.institution_id, i.name as institution_name
         FROM users u
         LEFT JOIN institutions i ON i.id = u.institution_id
         WHERE u.role = $1
         ORDER BY u.created_at ASC
         LIMIT 1`,
        [role]
      );
      expect(res.rows.length).toBe(1);
      expect(res.rows[0].role).toBe(role);
      expect(res.rows[0].name).toBeTruthy();
    }
  });

  it('2. Password Authentication: Validates sha256 password hash for official accounts', async () => {
    const password = 'Regional@AICTE2025!';
    const hash = crypto.createHash('sha256').update(password).digest('hex');

    const res = await db.query(
      `SELECT u.id, u.email, u.password_hash
       FROM users u
       WHERE u.email = $1`,
      ['regional.officer@aicte.gov.in']
    );

    expect(res.rows.length).toBe(1);
    expect(res.rows[0].password_hash).toBe(hash);
  });

  it('3. Password Authentication: Rejects incorrect passwords', async () => {
    const wrongHash = crypto.createHash('sha256').update('WrongPassword123').digest('hex');

    const res = await db.query(
      `SELECT u.id, u.password_hash
       FROM users u
       WHERE u.email = $1`,
      ['regional.officer@aicte.gov.in']
    );

    expect(res.rows[0].password_hash).not.toBe(wrongHash);
  });
});
