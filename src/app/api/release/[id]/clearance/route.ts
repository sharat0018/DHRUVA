import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { recordClearanceDecision } from '@/lib/release-service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { cellName, status, decidedByUserId, note } = body;

    if (!cellName || !status || !decidedByUserId || !note) {
      return NextResponse.json({ error: 'Missing required clearance parameters.' }, { status: 400 });
    }

    const db = await getDb();
    const result = await recordClearanceDecision({
      releaseRequestId: id,
      cellName,
      status,
      decidedByUserId,
      note,
    }, db);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Clearance decision API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

