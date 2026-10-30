import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { activateRule } from '@/lib/rules-engine';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { adminUserId, reason = 'Administrative activation after APH clause confirmation' } = body;

    if (!adminUserId) {
      return NextResponse.json({ error: 'Missing adminUserId.' }, { status: 400 });
    }

    const db = await getDb();
    const updated = await activateRule(id, adminUserId, reason, db);
    return NextResponse.json(updated);
  } catch (err: any) {
    console.error('Activate rule API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
