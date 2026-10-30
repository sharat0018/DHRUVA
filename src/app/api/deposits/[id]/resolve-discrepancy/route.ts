import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { resolveDiscrepancy } from '@/lib/deposit-service';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { discrepancyId, resolverId, resolutionNote } = body;

    if (!discrepancyId || !resolverId || !resolutionNote) {
      return NextResponse.json({ error: 'Missing discrepancyId, resolverId, or resolutionNote.' }, { status: 400 });
    }

    const db = await getDb();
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

