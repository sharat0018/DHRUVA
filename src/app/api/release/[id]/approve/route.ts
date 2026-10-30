import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { approveRelease } from '@/lib/release-service';
import { resolveUserId } from '@/lib/auth-util';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { approverId: rawApproverId, notes = 'Formal release approval granted' } = body;

    const db = await getDb();
    const approverId = await resolveUserId(rawApproverId, 'RELEASE_APPROVER', db);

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

