import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { initiateRenewal } from '@/lib/deposit-service';
import { storeDocument } from '@/lib/storage';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const {
      actorId,
      referenceNumber,
      bankName,
      branch,
      amount,
      issueDate,
      maturityDate,
      lockInEndDate,
      depositType = 'FDR',
    } = body;

    const db = await getDb();

    const result = await initiateRenewal({
      parentDepositId: id,
      actorId,
      replacementDetails: {
        depositType,
        referenceNumber,
        bankName,
        branch,
        amount: Number(amount),
        issueDate,
        maturityDate,
        lockInEndDate,
      },
    }, db);

    // Auto-attach replacement receipt doc
    await storeDocument({
      depositId: result.replacementDeposit.id,
      documentType: 'FDR_RECEIPT',
      fileName: `${referenceNumber}_Receipt.pdf`,
      fileBuffer: Buffer.from(`%PDF-1.4\nAICTE Renewal Replacement FDR Receipt: ${referenceNumber}\nAmount: ₹${amount}\n%%EOF`),
      uploaderId: actorId,
    }, db);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Initiate renewal API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

