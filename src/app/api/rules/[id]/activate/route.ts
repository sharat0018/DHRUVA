import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { activateRule } from '@/lib/rules-engine';
import { runDatabaseSeed } from '@/lib/seed';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    let adminUserId = body.adminUserId || body.adminId;
    const reason = body.reason || 'Administrative activation after APH clause confirmation';

    const db = await getDb();

    // Ensure database is seeded with baseline administrator account
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!adminUserId || !uuidRegex.test(adminUserId)) {
      let adminRes = await db.query<{ id: string }>(`
        SELECT id FROM users WHERE role = 'AICTE_ADMINISTRATOR' ORDER BY created_at ASC LIMIT 1;
      `);
      if (adminRes.rows.length === 0) {
        await runDatabaseSeed({ allowDemoDefaults: true }, db);
        adminRes = await db.query<{ id: string }>(`
          SELECT id FROM users WHERE role = 'AICTE_ADMINISTRATOR' ORDER BY created_at ASC LIMIT 1;
        `);
      }
      if (adminRes.rows.length > 0) {
        adminUserId = adminRes.rows[0].id;
      }
    }

    if (!adminUserId) {
      return NextResponse.json({ error: 'Missing adminUserId: An authorized AICTE Administrator account is required.' }, { status: 400 });
    }

    const updated = await activateRule(id, adminUserId, reason, db);
    return NextResponse.json(updated);
  } catch (err: any) {
    console.error('Activate rule API error:', err);
    const isUnauthorized = err.message && err.message.includes('Unauthorized');
    return NextResponse.json({ error: err.message }, { status: isUnauthorized ? 403 : 500 });
  }
}
