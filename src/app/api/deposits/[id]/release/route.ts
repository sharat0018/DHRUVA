import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { checkReleasePrerequisites, requestDepositRelease } from '@/lib/release-service';
import { storeDocument } from '@/lib/storage';
import { resolveUserId } from '@/lib/auth-util';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = await getDb();
    const result = await checkReleasePrerequisites(id, db);
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Check prerequisites API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { requestedByUserId: rawUserId, attachSampleNoc = false } = body;

    const db = await getDb();
    const requestedByUserId = await resolveUserId(rawUserId, 'INSTITUTION_USER', db);

    // If requested and needed for demo, attach sample NOC
    if (attachSampleNoc) {
      await storeDocument({
        depositId: id,
        documentType: 'NOC',
        fileName: 'AICTE_Clearance_NOC.pdf',
        fileBuffer: Buffer.from('%PDF-1.4\nAICTE Statutory Release No Objection Certificate\n%%EOF'),
        uploaderId: requestedByUserId,
      }, db);
    }

    const releaseRequest = await requestDepositRelease(id, requestedByUserId, db);
    return NextResponse.json(releaseRequest, { status: 201 });
  } catch (err: any) {
    console.error('Request release API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

