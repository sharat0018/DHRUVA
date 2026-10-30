import { PGlite } from '@electric-sql/pglite';
import { getDb, withSession } from './db';
import { UserRole, DepositState, Deposit, AuditEntry, ReleaseRequest } from './types';

export interface DashboardCounts {
  active: number;
  expiring: number;
  matured: number;
  renewalPending: number;
  superseded: number;
  releaseRequested: number;
  cleared: number;
  approved: number;
  released: number;
  rejected: number;
  pendingVerification: number;
  discrepancy: number;
  demanded: number;
  total: number;
}

export interface ActionDueItem {
  id: string;
  depositId: string;
  referenceNumber: string;
  institutionName: string;
  actionTitle: string;
  urgency: 'HIGH' | 'MEDIUM' | 'NORMAL';
  dueDate?: string;
  currentState: DepositState;
}

export interface RoleDashboardData {
  role: UserRole;
  userName: string;
  institutionName?: string;
  counts: DashboardCounts;
  actionsDue: ActionDueItem[];
}

export interface SearchFilterParams {
  institutionId?: string;
  institutionQuery?: string;
  state?: DepositState;
  minAmount?: number;
  maxAmount?: number;
  maturityFrom?: string;
  maturityTo?: string;
  referenceNumber?: string;
  page?: number;
  limit?: number;
}

/**
 * Returns role-specific dashboard metrics, counts by state, and action due items.
 */
export async function getRoleDashboard(
  userId: string,
  role: UserRole,
  institutionId?: string,
  dbClient?: PGlite
): Promise<RoleDashboardData> {
  const db = dbClient || await getDb();

  // 1. Fetch user info
  const userRes = await db.query<{ name: string }>(`SELECT name FROM users WHERE id = $1;`, [userId]);
  const userName = userRes.rows[0]?.name || 'Officer';

  let instName: string | undefined;
  if (institutionId) {
    const instRes = await db.query<{ name: string }>(`SELECT name FROM institutions WHERE id = $1;`, [institutionId]);
    instName = instRes.rows[0]?.name;
  }

  // 2. Compute state counts under RLS / role scoping
  let baseQuery = `SELECT current_state, COUNT(*)::text as count FROM deposits`;
  const params: any[] = [];
  if (role === 'INSTITUTION_USER' && institutionId) {
    baseQuery += ` WHERE institution_id = $1`;
    params.push(institutionId);
  }
  baseQuery += ` GROUP BY current_state;`;

  const countsRes = await db.query<{ current_state: string; count: string }>(baseQuery, params);
  const rawCounts = new Map<string, number>();
  let total = 0;

  for (const row of countsRes.rows) {
    const c = parseInt(row.count, 10);
    rawCounts.set(row.current_state, c);
    total += c;
  }

  const counts: DashboardCounts = {
    active: rawCounts.get('Active') || 0,
    expiring: rawCounts.get('Expiring') || 0,
    matured: rawCounts.get('Matured') || 0,
    renewalPending: rawCounts.get('Renewal pending') || 0,
    superseded: rawCounts.get('Superseded') || 0,
    releaseRequested: rawCounts.get('Release requested') || 0,
    cleared: rawCounts.get('Cleared') || 0,
    approved: rawCounts.get('Approved') || 0,
    released: rawCounts.get('Released') || 0,
    rejected: rawCounts.get('Rejected') || 0,
    pendingVerification: rawCounts.get('Furnished') || 0,
    discrepancy: rawCounts.get('Discrepancy') || 0,
    demanded: rawCounts.get('Demanded') || 0,
    total,
  };

  // 3. Populate role-specific actions due
  const actionsDue: ActionDueItem[] = [];

  if (role === 'INSTITUTION_USER' && institutionId) {
    const actionRes = await db.query<Deposit & { inst_name: string }>(`
      SELECT d.*, i.name as inst_name FROM deposits d
      JOIN institutions i ON i.id = d.institution_id
      WHERE d.institution_id = $1 AND d.current_state IN ('Demanded', 'Discrepancy', 'Expiring', 'Matured')
      ORDER BY d.maturity_date ASC LIMIT 10;
    `, [institutionId]);

    for (const d of actionRes.rows) {
      if (d.current_state === 'Demanded') {
        actionsDue.push({
          id: d.id,
          depositId: d.id,
          referenceNumber: d.reference_number,
          institutionName: d.inst_name,
          actionTitle: 'Submit FDR receipt document for demanded deposit',
          urgency: 'HIGH',
          currentState: d.current_state,
        });
      } else if (d.current_state === 'Discrepancy') {
        actionsDue.push({
          id: d.id,
          depositId: d.id,
          referenceNumber: d.reference_number,
          institutionName: d.inst_name,
          actionTitle: 'Rectify flagged deposit discrepancy with regional office',
          urgency: 'HIGH',
          currentState: d.current_state,
        });
      } else if (d.current_state === 'Matured') {
        actionsDue.push({
          id: d.id,
          depositId: d.id,
          referenceNumber: d.reference_number,
          institutionName: d.inst_name,
          actionTitle: 'Matured deposit: Request renewal or statutory release with NOC',
          urgency: 'MEDIUM',
          dueDate: d.maturity_date,
          currentState: d.current_state,
        });
      }
    }
  } else if (role === 'VERIFICATION_OFFICER') {
    const actionRes = await db.query<Deposit & { inst_name: string }>(`
      SELECT d.*, i.name as inst_name FROM deposits d
      JOIN institutions i ON i.id = d.institution_id
      WHERE d.current_state = 'Furnished'
      ORDER BY d.created_at ASC LIMIT 10;
    `);

    for (const d of actionRes.rows) {
      actionsDue.push({
        id: d.id,
        depositId: d.id,
        referenceNumber: d.reference_number,
        institutionName: d.inst_name,
        actionTitle: 'Perform bank confirmation or manual verification review',
        urgency: 'HIGH',
        currentState: d.current_state,
      });
    }
  } else if (role === 'RELEASE_APPROVER') {
    const actionRes = await db.query<ReleaseRequest & { ref: string; amount: number; inst_name: string; dep_id: string }>(`
      SELECT r.*, d.reference_number as ref, d.amount, i.name as inst_name, d.id as dep_id
      FROM release_requests r
      JOIN deposits d ON d.id = r.deposit_id
      JOIN institutions i ON i.id = d.institution_id
      WHERE r.status = 'CLEARED'
      ORDER BY r.requested_at ASC LIMIT 10;
    `);

    for (const r of actionRes.rows) {
      actionsDue.push({
        id: r.id,
        depositId: r.dep_id,
        referenceNumber: r.ref,
        institutionName: r.inst_name,
        actionTitle: `Approve release for ₹${Number(r.amount).toLocaleString('en-IN')}`,
        urgency: 'HIGH',
        currentState: 'Cleared',
      });
    }
  } else if (role === 'REGIONAL_OFFICER') {
    const actionRes = await db.query<Deposit & { inst_name: string }>(`
      SELECT d.*, i.name as inst_name FROM deposits d
      JOIN institutions i ON i.id = d.institution_id
      WHERE d.current_state IN ('Furnished', 'Discrepancy', 'Release requested')
      ORDER BY d.updated_at ASC LIMIT 10;
    `);

    for (const d of actionRes.rows) {
      actionsDue.push({
        id: d.id,
        depositId: d.id,
        referenceNumber: d.reference_number,
        institutionName: d.inst_name,
        actionTitle: d.current_state === 'Release requested' 
          ? 'Review clearance cell compliance' 
          : 'Scrutinize submission and discrepancy status',
        urgency: 'MEDIUM',
        currentState: d.current_state,
      });
    }
  }

  return {
    role,
    userName,
    institutionName: instName,
    counts,
    actionsDue,
  };
}

/**
 * Executes multi-criteria search and filter queries across deposits.
 */
export async function searchDeposits(
  filters: SearchFilterParams,
  session: { role: UserRole; institutionId?: string },
  dbClient?: PGlite
): Promise<{ deposits: (Deposit & { institution_name: string; institution_code: string })[]; total: number }> {
  const db = dbClient || await getDb();

  let sql = `
    SELECT d.*, i.name as institution_name, i.code as institution_code
    FROM deposits d
    JOIN institutions i ON i.id = d.institution_id
    WHERE 1=1
  `;
  const params: any[] = [];
  let paramIdx = 1;

  // Role scoping: Institution user restricted strictly to own institution
  if (session.role === 'INSTITUTION_USER') {
    if (!session.institutionId) {
      return { deposits: [], total: 0 };
    }
    sql += ` AND d.institution_id = $${paramIdx++}`;
    params.push(session.institutionId);
  } else if (filters.institutionId) {
    sql += ` AND d.institution_id = $${paramIdx++}`;
    params.push(filters.institutionId);
  }

  if (filters.institutionQuery) {
    sql += ` AND (i.name ILIKE $${paramIdx} OR i.code ILIKE $${paramIdx})`;
    params.push(`%${filters.institutionQuery}%`);
    paramIdx++;
  }

  if (filters.state) {
    sql += ` AND d.current_state = $${paramIdx++}`;
    params.push(filters.state);
  }

  if (filters.referenceNumber) {
    sql += ` AND d.reference_number ILIKE $${paramIdx++}`;
    params.push(`%${filters.referenceNumber}%`);
  }

  if (filters.minAmount !== undefined) {
    sql += ` AND d.amount >= $${paramIdx++}`;
    params.push(filters.minAmount);
  }

  if (filters.maxAmount !== undefined) {
    sql += ` AND d.amount <= $${paramIdx++}`;
    params.push(filters.maxAmount);
  }

  if (filters.maturityFrom) {
    sql += ` AND d.maturity_date >= $${paramIdx++}`;
    params.push(filters.maturityFrom);
  }

  if (filters.maturityTo) {
    sql += ` AND d.maturity_date <= $${paramIdx++}`;
    params.push(filters.maturityTo);
  }

  sql += ` ORDER BY d.created_at DESC`;

  const limit = filters.limit || 50;
  const page = filters.page || 1;
  const offset = (page - 1) * limit;

  sql += ` LIMIT ${limit} OFFSET ${offset};`;

  const res = await db.query<Deposit & { institution_name: string; institution_code: string }>(sql, params);

  return {
    deposits: res.rows,
    total: res.rows.length,
  };
}

export interface DepositTimelineEvent {
  id: string;
  action: string;
  actorName: string;
  actorRole?: string;
  timestamp: string;
  reason: string;
  beforeState?: any;
  afterState?: any;
}

export interface DepositDetailHistory {
  deposit: Deposit & { institution_name: string; institution_code: string };
  timeline: DepositTimelineEvent[];
  documents: {
    id: string;
    fileName: string;
    documentType: string;
    sha256Hash: string;
    size: number;
    uploadedAt: string;
  }[];
  verifications: {
    id: string;
    method: string;
    result: string;
    evidenceReference: string;
    notes?: string;
    verifiedAt: string;
  }[];
  discrepancies: {
    id: string;
    fieldName: string;
    submittedValue: string;
    confirmedValue: string;
    status: string;
    resolutionNote?: string;
  }[];
  alertsSent: {
    id: string;
    alertType: string;
    scheduledFor: string;
    sentAt?: string;
    deliveryStatus: string;
    attempts: number;
  }[];
}

/**
 * Returns full deposit details with chronological audit timeline, verified documents, and findings.
 */
export async function getDepositTimeline(
  depositId: string,
  session: { role: UserRole; institutionId?: string },
  dbClient?: PGlite
): Promise<DepositDetailHistory> {
  const db = dbClient || await getDb();

  // 1. Fetch deposit
  const depRes = await db.query<Deposit & { institution_name: string; institution_code: string }>(`
    SELECT d.*, i.name as institution_name, i.code as institution_code 
    FROM deposits d
    JOIN institutions i ON i.id = d.institution_id
    WHERE d.id = $1;
  `, [depositId]);

  if (depRes.rows.length === 0) {
    throw new Error(`Deposit not found: ${depositId}`);
  }

  const deposit = depRes.rows[0];

  // Role check
  if (session.role === 'INSTITUTION_USER' && session.institutionId !== deposit.institution_id) {
    throw new Error('UNAUTHORIZED_ACCESS: You cannot view deposit timeline for another institution.');
  }

  // 2. Fetch timeline from audit_entries
  const auditRes = await db.query<AuditEntry & { actor_name: string; actor_role: string }>(`
    SELECT a.*, COALESCE(u.name, 'System Background Engine') as actor_name, u.role as actor_role
    FROM audit_entries a
    LEFT JOIN users u ON u.id = a.actor_id
    WHERE a.entity_id = $1::text OR a.entity_id IN (
      SELECT id::text FROM release_requests WHERE deposit_id = $1::uuid
    ) OR a.entity_id IN (
      SELECT id::text FROM deposit_documents WHERE deposit_id = $1::uuid
    )
    ORDER BY a.created_at ASC;
  `, [depositId]);

  const timeline: DepositTimelineEvent[] = auditRes.rows.map(a => ({
    id: a.id,
    action: a.action,
    actorName: a.actor_name,
    actorRole: a.actor_role,
    timestamp: a.created_at,
    reason: a.reason || 'State update recorded',
    beforeState: a.before_state,
    afterState: a.after_state,
  }));

  // 3. Fetch documents
  const docRes = await db.query<any>(`
    SELECT id, file_name as "fileName", document_type as "documentType", 
           sha256_hash as "sha256Hash", file_size as size, uploaded_at as "uploadedAt"
    FROM deposit_documents WHERE deposit_id = $1 ORDER BY uploaded_at ASC;
  `, [depositId]);

  // 4. Fetch verifications
  const verRes = await db.query<any>(`
    SELECT id, method, result, evidence_reference as "evidenceReference", notes, verified_at as "verifiedAt"
    FROM verification_records WHERE deposit_id = $1 ORDER BY verified_at ASC;
  `, [depositId]);

  // 5. Fetch discrepancies
  const discRes = await db.query<any>(`
    SELECT id, field_name as "fieldName", submitted_value as "submittedValue",
           confirmed_value as "confirmedValue", status, resolution_note as "resolutionNote"
    FROM discrepancies WHERE deposit_id = $1 ORDER BY created_at ASC;
  `, [depositId]);

  // 6. Fetch alerts
  const alertRes = await db.query<any>(`
    SELECT id, alert_type as "alertType", scheduled_for as "scheduledFor",
           sent_at as "sentAt", delivery_status as "deliveryStatus", attempts
    FROM alerts WHERE deposit_id = $1 ORDER BY created_at ASC;
  `, [depositId]);

  return {
    deposit,
    timeline,
    documents: docRes.rows,
    verifications: verRes.rows,
    discrepancies: discRes.rows,
    alertsSent: alertRes.rows,
  };
}

/**
 * Generates CSV export for filtered deposits with explicit source provenance tags.
 */
export async function exportDepositsToCSV(
  filters: SearchFilterParams,
  session: { role: UserRole; institutionId?: string },
  dbClient?: PGlite
): Promise<string> {
  const { deposits } = await searchDeposits(filters, session, dbClient);

  const headers = [
    'Reference Number',
    'Institution Name',
    'Institution Code',
    'Deposit Type',
    'Bank Name',
    'Branch',
    'Principal Amount (INR)',
    'Issue Date',
    'Maturity Date',
    'Lock-in End Date',
    'Current State',
    'Source Attribution',
  ];

  const rows = deposits.map(d => [
    `"${d.reference_number.replace(/"/g, '""')}"`,
    `"${d.institution_name.replace(/"/g, '""')}"`,
    `"${d.institution_code.replace(/"/g, '""')}"`,
    `"${d.deposit_type}"`,
    `"${d.bank_name.replace(/"/g, '""')}"`,
    `"${d.branch.replace(/"/g, '""')}"`,
    d.amount,
    d.issue_date,
    d.maturity_date,
    d.lock_in_end_date,
    `"${d.current_state}"`,
    `"${d.metadata?.verification_source || 'INSTITUTION_SUBMITTED'}"`,
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}
