import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { approveRelease } from '@/lib/release-service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { approverId, notes = 'Formal release approval granted' } = body;

    if (!approverId) {
      return NextResponse.json({ error: 'Missing approverId.' }, { status: 400 });
    }

    const db = await getDb();
    const result = await approveRelease({
      releaseRequestId: id,
      approverId,
      notes,
    }, db);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Approve release API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

