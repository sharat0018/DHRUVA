import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { 
  getRoleDashboard, 
  searchDeposits, 
  getDepositTimeline, 
  exportDepositsToCSV 
} from '@/lib/dashboard-service';
import { recordAudit } from '@/lib/audit';

describe('Dashboard, Search, Reports & Audit View (Milestone M6)', () => {
  let db: PGlite;
  let instAId: string;
  let instBId: string;
  let instAUserId: string;
  let auditorUserId: string;
  let verifierUserId: string;
  let depositAId: string;
  let depositBId: string;

  beforeEach(async () => {
    db = await createTestDb();

    // 1. Institution A and B
    const instARes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('IIT Bombay', 'IITB-001', 'Govt', 'Western')
      RETURNING id;
    `);
    instAId = instARes.rows[0].id;

    const instBRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('College of Engineering Pune', 'COEP-002', 'Govt-Aided', 'Western')
      RETURNING id;
    `);
    instBId = instBRes.rows[0].id;

    // 2. Users
    const instUserRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, institution_id)
      VALUES ('registrar@iitb.ac.in', 'hash', 'Registrar IITB', 'INSTITUTION_USER', $1)
      RETURNING id;
    `, [instAId]);
    instAUserId = instUserRes.rows[0].id;

    const auditorRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role)
      VALUES ('auditor@aicte.gov.in', 'hash', 'Principal Auditor', 'AUDITOR')
      RETURNING id;
    `);
    auditorUserId = auditorRes.rows[0].id;

    const verifierRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role)
      VALUES ('verifier@aicte.gov.in', 'hash', 'Scrutiny Officer', 'VERIFICATION_OFFICER')
      RETURNING id;
    `);
    verifierUserId = verifierRes.rows[0].id;

    // 3. Deposits
    const depARes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', 'FDR-IITB-SEARCH-001', 'State Bank of India', 'Powai',
        2500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Active'
      ) RETURNING id;
    `, [instAId]);
    depositAId = depARes.rows[0].id;

    const depBRes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', 'FDR-COEP-SEARCH-002', 'Bank of Maharashtra', 'Shivajinagar',
        1500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Furnished'
      ) RETURNING id;
    `, [instBId]);
    depositBId = depBRes.rows[0].id;
  });

  it('1. Role Dashboard: Institution User sees only their institution counts, Auditor sees all', async () => {
    // Institution User Dashboard
    const instDash = await getRoleDashboard(instAUserId, 'INSTITUTION_USER', instAId, db);
    expect(instDash.counts.total).toBe(1);
    expect(instDash.counts.active).toBe(1);
    expect(instDash.counts.pendingVerification).toBe(0); // COEP deposit is hidden

    // Auditor Dashboard
    const auditorDash = await getRoleDashboard(auditorUserId, 'AUDITOR', undefined, db);
    expect(auditorDash.counts.total).toBe(2);
    expect(auditorDash.counts.active).toBe(1);
    expect(auditorDash.counts.pendingVerification).toBe(1);
  });

  it('2. Search & Filters: Role-based scoping isolates Institution User, while Auditor queries across all', async () => {
    // Institution user searches with no filter: only gets Inst A deposit
    const instSearch = await searchDeposits({}, { role: 'INSTITUTION_USER', institutionId: instAId }, db);
    expect(instSearch.deposits.length).toBe(1);
    expect(instSearch.deposits[0].id).toBe(depositAId);

    // Auditor searches with minAmount = 2,000,000: only gets Inst A deposit
    const auditorSearchFiltered = await searchDeposits(
      { minAmount: 2000000.00 },
      { role: 'AUDITOR' },
      db
    );
    expect(auditorSearchFiltered.deposits.length).toBe(1);
    expect(auditorSearchFiltered.deposits[0].reference_number).toBe('FDR-IITB-SEARCH-001');

    // Auditor searches by state = 'Furnished': gets Inst B deposit
    const auditorStateSearch = await searchDeposits(
      { state: 'Furnished' },
      { role: 'AUDITOR' },
      db
    );
    expect(auditorStateSearch.deposits.length).toBe(1);
    expect(auditorStateSearch.deposits[0].id).toBe(depositBId);
  });

  it('3. Deposit Timeline: Reconstructs sequential audit history for deposit detail view', async () => {
    // Create audit entries for Deposit A
    await recordAudit({
      actorId: instAUserId,
      action: 'FDR_INSTRUMENT_SUBMITTED',
      entityType: 'deposit',
      entityId: depositAId,
      reason: 'FDR receipt scanned and submitted',
    }, db);

    await recordAudit({
      actorId: verifierUserId,
      action: 'DEPOSIT_VERIFIED',
      entityType: 'deposit',
      entityId: depositAId,
      reason: 'Branch confirmation verified via adapter',
    }, db);

    const history = await getDepositTimeline(
      depositAId,
      { role: 'AUDITOR' },
      db
    );

    expect(history.deposit.id).toBe(depositAId);
    expect(history.deposit.institution_name).toBe('IIT Bombay');
    expect(history.timeline.length).toBeGreaterThanOrEqual(2);

    const actionList = history.timeline.map(t => t.action);
    expect(actionList).toContain('FDR_INSTRUMENT_SUBMITTED');
    expect(actionList).toContain('DEPOSIT_VERIFIED');
  });

  it('4. CSV Export: Produces valid CSV with headers and source attribution tags', async () => {
    const csv = await exportDepositsToCSV(
      {},
      { role: 'AUDITOR' },
      db
    );

    expect(csv).toContain('Reference Number,Institution Name,Institution Code');
    expect(csv).toContain('"FDR-IITB-SEARCH-001"');
    expect(csv).toContain('"IIT Bombay"');
    expect(csv).toContain('2500000.00');
    expect(csv).toContain('"INSTITUTION_SUBMITTED"');
  });
});

