import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { completeRelease } from '@/lib/release-service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { officerId } = body;

    if (!officerId) {
      return NextResponse.json({ error: 'Missing officerId.' }, { status: 400 });
    }

    const db = await getDb();
    const result = await completeRelease(id, officerId, db);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Complete release API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

