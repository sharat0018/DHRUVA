import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { resolveDiscrepancy } from '@/lib/deposit-service';
import { resolveUserId } from '@/lib/auth-util';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { discrepancyId, resolverId: rawResolverId, resolutionNote } = body;

    if (!discrepancyId || !resolutionNote) {
      return NextResponse.json({ error: 'Missing discrepancyId or resolutionNote.' }, { status: 400 });
    }

    const db = await getDb();
    const resolverId = await resolveUserId(rawResolverId, 'REGIONAL_OFFICER', db);

    const updated = await resolveDiscrepancy({
      discrepancyId,
      depositId: id,
      resolverId,
      resolutionNote,
    }, db);

    return NextResponse.json(updated);
  } catch (err: any) {
    console.error('Resolve discrepancy API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

