import { NextRequest, NextResponse } from 'next/server';
import { getDepositTimeline } from '@/lib/dashboard-service';
import { getDb } from '@/lib/db';
import { UserRole } from '@/lib/types';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const role = (searchParams.get('role') as UserRole) || 'AUDITOR';
    const institutionId = searchParams.get('institutionId') || undefined;
    const timelineOnly = searchParams.get('timelineOnly') === 'true';

    if (timelineOnly) {
      const history = await getDepositTimeline(id, { role, institutionId });
      return NextResponse.json(history);
    }

    const db = await getDb();

    // 1. Fetch deposit with institution info
    const depRes = await db.query<any>(`
      SELECT d.*, i.name as institution_name, i.code as institution_code, i.region
      FROM deposits d
      JOIN institutions i ON i.id = d.institution_id
      WHERE d.id = $1;
    `, [id]);

    if (depRes.rows.length === 0) {
      return NextResponse.json({ error: 'Deposit not found' }, { status: 404 });
    }

    const deposit = depRes.rows[0];

    // RLS enforcement: if institution user, must match institution_id
    if (role === 'INSTITUTION_USER' && institutionId && deposit.institution_id !== institutionId) {
      return NextResponse.json({ error: 'UNAUTHORIZED_DEPOSIT_ACCESS' }, { status: 403 });
    }

    // 2. Fetch documents
    const docRes = await db.query<any>(`
      SELECT id, document_type, file_name, file_size, mime_type, sha256_hash, uploaded_at, uploaded_by
      FROM deposit_documents
      WHERE deposit_id = $1
      ORDER BY uploaded_at ASC;
    `, [id]);

    // 3. Fetch discrepancies
    const discRes = await db.query<any>(`
      SELECT * FROM discrepancies
      WHERE deposit_id = $1
      ORDER BY created_at ASC;
    `, [id]);

    // 4. Fetch verification records
    const verRes = await db.query<any>(`
      SELECT * FROM verification_records
      WHERE deposit_id = $1
      ORDER BY verified_at DESC;
    `, [id]);

    // 5. Fetch release request and clearances if any
    const relRes = await db.query<any>(`
      SELECT * FROM release_requests
      WHERE deposit_id = $1
      ORDER BY requested_at DESC LIMIT 1;
    `, [id]);

    let releaseRequest = relRes.rows[0] || null;
    let clearances: any[] = [];
    if (releaseRequest) {
      const clrRes = await db.query<any>(`
        SELECT * FROM clearance_records
        WHERE release_request_id = $1
        ORDER BY created_at ASC;
      `, [releaseRequest.id]);
      clearances = clrRes.rows;
    }

    // 6. Fetch timeline and alerts
    const timelineData = await getDepositTimeline(id, { role, institutionId });

    return NextResponse.json({
      deposit,
      documents: docRes.rows,
      discrepancies: discRes.rows,
      verificationRecords: verRes.rows,
      releaseRequest: releaseRequest ? { ...releaseRequest, clearances } : null,
      timeline: timelineData.timeline,
      alerts: timelineData.alertsSent,
    });
  } catch (err: any) {
    console.error('Deposit detail API error:', err);
    return NextResponse.json({ error: err.message }, { status: err.message?.includes('UNAUTHORIZED') ? 403 : 500 });
  }
}
