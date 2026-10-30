import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { executeAdapterVerification, performManualVerification, MockBankAdapter } from '@/lib/bank-adapter';
import { verifyDeposit } from '@/lib/deposit-service';
import { storeDocument } from '@/lib/storage';
import { Deposit } from '@/lib/types';
import { resolveUserId } from '@/lib/auth-util';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const {
      method = 'bank_confirmation', // 'bank_confirmation' | 'manual_review'
      mockScenario = 'CONFIRMED', // 'CONFIRMED' | 'MISMATCH' | 'PENDING'
      officerId: rawOfficerId,
      evidenceRef,
      notes = 'Scrutiny verification performed',
    } = body;

    const db = await getDb();
    const officerId = await resolveUserId(rawOfficerId, 'VERIFICATION_OFFICER', db);

    // Fetch the deposit record
    const depRes = await db.query<Deposit>(`SELECT * FROM deposits WHERE id = $1;`, [id]);
    if (depRes.rows.length === 0) {
      return NextResponse.json({ error: 'Deposit not found' }, { status: 404 });
    }
    const deposit = depRes.rows[0];

    if (method === 'manual_review') {
      let finalEvidenceRef = evidenceRef;
      // If no evidenceRef provided, create an official scrutiny note document
      if (!finalEvidenceRef) {
        const docRes = await storeDocument({
          depositId: id,
          documentType: 'SCRUTINY_NOTE',
          fileName: `Scrutiny_Note_${id.slice(0, 8)}.pdf`,
          fileBuffer: Buffer.from(`%PDF-1.4\nAICTE Verification Evidence & Scrutiny Note\nOfficer: ${officerId}\nNotes: ${notes}\n%%EOF`),
          uploaderId: officerId,
        }, db);
        finalEvidenceRef = docRes.id;
      }

      const result = await performManualVerification({
        depositId: id,
        verifiedByUserId: officerId,
        evidenceDocumentId: finalEvidenceRef,
        notes,
      }, db);

      // Transition to Verified
      const updated = await verifyDeposit({
        depositId: id,
        officerId,
        notes,
      }, db);

      return NextResponse.json({ result, deposit: updated });
    } else {
      // Adapter verification
      const adapter = new MockBankAdapter();

      // If mock scenario is MISMATCH, use a modified deposit reference to trigger mismatch
      let targetDeposit = deposit;
      if (mockScenario === 'MISMATCH') {
        targetDeposit = { ...deposit, reference_number: `${deposit.reference_number}-MISMATCH` };
      }

      const adapterResult = await executeAdapterVerification(targetDeposit, adapter, officerId, db);

      if (adapterResult.result === 'confirmed') {
        const updated = await verifyDeposit({
          depositId: id,
          officerId,
          notes: 'Bank confirmation successful (SIMULATED)',
        }, db);
        return NextResponse.json({ result: adapterResult, deposit: updated });
      } else {
        return NextResponse.json({ result: adapterResult });
      }
    }
  } catch (err: any) {
    console.error('Verify deposit API error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
