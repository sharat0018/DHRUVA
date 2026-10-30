import { NextRequest, NextResponse } from 'next/server';
import { searchDeposits, exportDepositsToCSV } from '@/lib/dashboard-service';
import { getDb } from '@/lib/db';
import { recordAudit } from '@/lib/audit';
import { storeDocument } from '@/lib/storage';
import { submitDepositInstrument } from '@/lib/deposit-service';
import { UserRole } from '@/lib/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const role = (searchParams.get('role') as UserRole) || 'AUDITOR';
    const institutionId = searchParams.get('institutionId') || undefined;
    const format = searchParams.get('format');

    const filters = {
      institutionId: searchParams.get('filterInstitutionId') || undefined,
      institutionQuery: searchParams.get('q') || undefined,
      state: (searchParams.get('state') as any) || undefined,
      minAmount: searchParams.get('minAmount') ? Number(searchParams.get('minAmount')) : undefined,
      maxAmount: searchParams.get('maxAmount') ? Number(searchParams.get('maxAmount')) : undefined,
      maturityFrom: searchParams.get('maturityFrom') || undefined,
      maturityTo: searchParams.get('maturityTo') || undefined,
      referenceNumber: searchParams.get('ref') || undefined,
    };

    if (format === 'csv') {
      const csv = await exportDepositsToCSV(filters, { role, institutionId });
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename="aicte_fdr_deposits.csv"',
        },
      });
    }

    const result = await searchDeposits(filters, { role, institutionId });
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('Deposits API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      institutionId,
      depositType = 'FDR',
      referenceNumber,
      bankName,
      branch,
      amount,
      issueDate,
      maturityDate,
      lockInEndDate,
      actorId,
      furnishImmediately = true,
      fileBase64,
      fileName = 'FDR_Receipt.pdf',
    } = body;

    if (!institutionId || !referenceNumber || !bankName || !branch || !amount || !issueDate || !maturityDate || !lockInEndDate) {
      return NextResponse.json({ error: 'Missing mandatory deposit fields.' }, { status: 400 });
    }

    const db = await getDb();

    // 1. Insert deposit in Demanded state
    const depRes = await db.query<any>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state,
        metadata
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, 'Demanded',
        '{"verification_source": "INSTITUTION_SUBMITTED"}'::jsonb
      ) RETURNING *;
    `, [
      institutionId,
      depositType,
      referenceNumber,
      bankName,
      branch,
      amount,
      issueDate,
      maturityDate,
      lockInEndDate,
    ]);

    const deposit = depRes.rows[0];

    await recordAudit({
      actorId: actorId || null,
      action: 'DEPOSIT_DEMANDED_CREATED',
      entityType: 'deposit',
      entityId: deposit.id,
      afterState: deposit,
      reason: 'New deposit demanded / created in portal',
    }, db);

    // 2. If document provided or auto-generated receipt
    const pdfBytes = fileBase64 
      ? Buffer.from(fileBase64, 'base64') 
      : Buffer.from(`%PDF-1.4\nAICTE Deposit Instrument Receipt for ${referenceNumber}\nBank: ${bankName}\nAmount: ₹${amount}\n%%EOF`);

    await storeDocument({
      depositId: deposit.id,
      documentType: 'FDR_RECEIPT',
      fileName,
      fileBuffer: pdfBytes,
      uploaderId: actorId || institutionId,
    }, db);

    // 3. If furnishImmediately, submit instrument from Demanded -> Furnished
    let finalDeposit = deposit;
    if (furnishImmediately) {
      finalDeposit = await submitDepositInstrument({
        depositId: deposit.id,
        actorId: actorId || institutionId,
        actorInstitutionId: institutionId,
        submissionNotes: 'Submitted via portal by Institution',
      }, db);
    }

    return NextResponse.json(finalDeposit, { status: 201 });
  } catch (err: any) {
    console.error('Create deposit API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
