import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { completeRelease } from '@/lib/release-service';
import { resolveUserId } from '@/lib/auth-util';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { officerId: rawOfficerId } = body;

    const db = await getDb();
    const officerId = await resolveUserId(rawOfficerId, 'AICTE_ADMINISTRATOR', db);

    const result = await completeRelease(id, officerId, db);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Complete release API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

