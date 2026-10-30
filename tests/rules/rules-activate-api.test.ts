import { describe, it, expect } from 'vitest';
import { getDb } from '@/lib/db';
import { NextRequest } from 'next/server';
import { POST as activateHandler } from '@/app/api/rules/[id]/activate/route';
import { getRuleVersion, seedRuleTable } from '@/lib/rules-engine';
import { runDatabaseSeed } from '@/lib/seed';

describe('API Route: POST /api/rules/[id]/activate', () => {
  it('activates a pending rule when called with adminId placeholder by resolving canonical administrator', async () => {
    const db = await getDb();
    await runDatabaseSeed({ allowDemoDefaults: true }, db);
    await seedRuleTable(db);

    // 1. Fetch any pending rule
    const rule = await getRuleVersion('alert_max_retry_attempts', 'AICTE IT Ops', new Date(), db);
    expect(rule).not.toBeNull();

    // 2. Invoke activateHandler directly with NextRequest
    const req = new NextRequest(`http://localhost:3000/api/rules/${rule!.id}/activate`, {
      method: 'POST',
      body: JSON.stringify({
        adminId: 'aicte-admin-demo',
        reason: 'Automated test activation under APH mandate',
      }),
    });

    const res = await activateHandler(req, { params: Promise.resolve({ id: rule!.id }) });
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.id).toBe(rule!.id);
    expect(data.status).toBe('active');
  });

  it('rejects activation attempt if user is not an administrator', async () => {
    const db = await getDb();
    await runDatabaseSeed({ allowDemoDefaults: true }, db);
    await seedRuleTable(db);

    const instRes = await db.query<{ id: string }>(`SELECT id FROM users WHERE role = 'INSTITUTION_USER' LIMIT 1;`);
    const instUserId = instRes.rows[0]?.id;
    expect(instUserId).toBeDefined();

    const rule = await getRuleVersion('fdr_statutory_tenure_years', 'APH 2024-27', new Date(), db);
    expect(rule).not.toBeNull();

    const req = new NextRequest(`http://localhost:3000/api/rules/${rule!.id}/activate`, {
      method: 'POST',
      body: JSON.stringify({
        adminUserId: instUserId,
        reason: 'Unauthorized activation attempt',
      }),
    });

    const res = await activateHandler(req, { params: Promise.resolve({ id: rule!.id }) });
    expect(res.status).toBe(403);

    const data = await res.json();
    expect(data.error).toMatch(/Unauthorized/);
  });
});
