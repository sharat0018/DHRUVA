import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { createRuleDraft, seedRuleTable } from '@/lib/rules-engine';

export async function GET() {
  try {
    const db = await getDb();
    await seedRuleTable(db);
    const res = await db.query<any>(`
      SELECT * FROM rule_versions
      ORDER BY rule_key ASC, edition DESC, created_at DESC;
    `);
    return NextResponse.json({ rules: res.rows });
  } catch (err: any) {
    console.error('List rules API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rule, actorId } = body;

    if (!rule || !actorId) {
      return NextResponse.json({ error: 'Missing rule definition or actorId.' }, { status: 400 });
    }

    const db = await getDb();
    const created = await createRuleDraft(rule, actorId, db);
    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    console.error('Create rule API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
