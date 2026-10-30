import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { recordAudit } from './audit';
import { Deposit, VerificationResult } from './types';
import { transitionDepositState } from './state-machine';

export type ConfirmationStatus = 'confirmed' | 'mismatch' | 'pending' | 'failed';

export interface ConfirmedFields {
  amount: number;
  bankName: string;
  branch: string;
  issueDate: string;
  maturityDate: string;
  referenceNumber: string;
}

export interface DifferingField {
  fieldName: string;
  submittedValue: string;
  confirmedValue: string;
}

export type ConfirmationResult =
  | { status: 'confirmed'; confirmedFields: ConfirmedFields; simulated: boolean }
  | { status: 'mismatch'; differingFields: DifferingField[]; simulated: boolean }
  | { status: 'pending'; requestId: string; simulated: boolean }
  | { status: 'failed'; reason: string; simulated: boolean };

export interface BankVerificationAdapter {
  requestConfirmation(deposit: Deposit): Promise<string>;
  getConfirmation(requestId: string): Promise<ConfirmationResult>;
}

export class BankAdapterNotConfigured extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BankAdapterNotConfigured';
  }
}

/**
 * MockBankAdapter: Scripted responses for demo accounts.
 * Always carries simulated: true and writes SIMULATED_MOCK_VERIFICATION audit entries.
 */
export class MockBankAdapter implements BankVerificationAdapter {
  private requests = new Map<string, Deposit>();

  async requestConfirmation(deposit: Deposit): Promise<string> {
    const requestId = `mock-req-${crypto.randomUUID()}`;
    this.requests.set(requestId, deposit);
    return requestId;
  }

  async getConfirmation(requestId: string): Promise<ConfirmationResult> {
    const deposit = this.requests.get(requestId);
    if (!deposit) {
      return {
        status: 'failed',
        reason: `Verification request ${requestId} not found`,
        simulated: true,
      };
    }

    const ref = deposit.reference_number;

    if (ref.includes('MISMATCH')) {
      return {
        status: 'mismatch',
        differingFields: [
          {
            fieldName: 'amount',
            submittedValue: String(deposit.amount),
            confirmedValue: '2000000', // Scripted lower confirmed value
          },
        ],
        simulated: true,
      };
    }

    if (ref.includes('PENDING')) {
      return {
        status: 'pending',
        requestId,
        simulated: true,
      };
    }

    if (ref.includes('FAILED')) {
      return {
        status: 'failed',
        reason: 'SIMULATED: Instrument lien account reported as closed or frozen by issuing bank branch.',
        simulated: true,
      };
    }

    // Default to confirmed
    return {
      status: 'confirmed',
      confirmedFields: {
        amount: Number(deposit.amount),
        bankName: deposit.bank_name,
        branch: deposit.branch,
        issueDate: deposit.issue_date,
        maturityDate: deposit.maturity_date,
        referenceNumber: deposit.reference_number,
      },
      simulated: true,
    };
  }
}

/**
 * HttpBankAdapter: Live bank SFMS / Account Aggregator adapter stub.
 * Must throw BankAdapterNotConfigured if credentials are missing.
 */
export class HttpBankAdapter implements BankVerificationAdapter {
  private gatewayUrl: string;
  private apiKey: string;

  constructor() {
    const gatewayUrl = process.env.SFMS_GATEWAY_URL;
    const apiKey = process.env.BANK_API_KEY;

    if (!gatewayUrl || !apiKey) {
      throw new BankAdapterNotConfigured(
        'HttpBankAdapter configuration missing: Both SFMS_GATEWAY_URL and BANK_API_KEY environment variables are required. Live bank verification cannot proceed without certified SFMS gateway credentials.'
      );
    }

    this.gatewayUrl = gatewayUrl;
    this.apiKey = apiKey;
  }

  async requestConfirmation(deposit: Deposit): Promise<string> {
    // TODO: Connect to official Indian Banking SFMS gateway using Mutual TLS and digital signatures.
    // Real endpoint and credentials must be provided by AICTE and participating PSU banks.
    throw new Error('HttpBankAdapter.requestConfirmation is an unconfigured interface stub.');
  }

  async getConfirmation(requestId: string): Promise<ConfirmationResult> {
    // TODO: Retrieve signed structured confirmation payload from bank SFMS gateway.
    throw new Error('HttpBankAdapter.getConfirmation is an unconfigured interface stub.');
  }
}

export interface ManualVerificationParams {
  depositId: string;
  evidenceDocumentId: string;
  verifiedByUserId: string;
  notes: string;
}

/**
 * Records manual verification with mandatory physical evidence reference.
 * Tagged strictly as MANUALLY_VERIFIED (never BANK_CONFIRMED).
 */
export async function performManualVerification(
  params: ManualVerificationParams,
  dbClient?: PGlite
): Promise<{ id: string; method: string; result: string; evidence_reference: string }> {
  const db = dbClient || await getDb();

  // 1. Verify evidence document exists
  const docRes = await db.query<{ id: string; file_name: string; sha256_hash: string }>(`
    SELECT id, file_name, sha256_hash FROM deposit_documents WHERE id = $1;
  `, [params.evidenceDocumentId]);

  if (docRes.rows.length === 0) {
    throw new Error(`EVIDENCE_NOT_FOUND: Evidence document ${params.evidenceDocumentId} does not exist.`);
  }

  const evidenceDoc = docRes.rows[0];

  // 2. Insert verification record
  const res = await db.query<{ id: string; method: string; result: string; evidence_reference: string }>(`
    INSERT INTO verification_records (
      deposit_id, method, result, evidence_reference, notes, verified_by
    ) VALUES (
      $1, 'manual_review', 'confirmed', $2, $3, $4
    ) RETURNING id, method, result, evidence_reference;
  `, [
    params.depositId,
    evidenceDoc.id,
    params.notes,
    params.verifiedByUserId,
  ]);

  const rec = res.rows[0];

  // 3. Update deposit source attribution
  await db.query(`
    UPDATE deposits 
    SET metadata = jsonb_set(
      COALESCE(metadata, '{}'::jsonb),
      '{verification_source}',
      '"MANUALLY_VERIFIED"'
    )
    WHERE id = $1;
  `, [params.depositId]);

  // 4. Record audit entry
  await recordAudit({
    actorId: params.verifiedByUserId,
    action: 'MANUAL_VERIFICATION_RECORDED',
    entityType: 'deposit',
    entityId: params.depositId,
    afterState: {
      method: 'manual_review',
      result: 'confirmed',
      evidenceId: evidenceDoc.id,
      evidenceFile: evidenceDoc.file_name,
      notes: params.notes,
      source: 'MANUALLY_VERIFIED',
    },
    reason: `Manual verification recorded by officer with evidence document ${evidenceDoc.file_name}: ${params.notes}`,
  }, db);

  return rec;
}

/**
 * Executes adapter verification against a deposit, logs simulation badges, and handles discrepancies.
 */
export async function executeAdapterVerification(
  deposit: Deposit,
  adapter: BankVerificationAdapter,
  officerUserId: string,
  dbClient?: PGlite
): Promise<{ result: VerificationResult; differingFields?: DifferingField[] }> {
  const db = dbClient || await getDb();

  const reqId = await adapter.requestConfirmation(deposit);
  const conf = await adapter.getConfirmation(reqId);

  if (conf.status === 'confirmed') {
    // Record verification record
    await db.query(`
      INSERT INTO verification_records (
        deposit_id, method, result, evidence_reference, notes, verified_by
      ) VALUES (
        $1, 'bank_confirmation', 'confirmed', $2, $3, $4
      );
    `, [
      deposit.id,
      reqId,
      conf.simulated ? 'SIMULATED: Bank confirmed instrument face value and branch lien.' : 'Bank confirmed via SFMS',
      officerUserId,
    ]);

    // Update deposit source attribution
    await db.query(`
      UPDATE deposits 
      SET metadata = jsonb_set(
        COALESCE(metadata, '{}'::jsonb),
        '{verification_source}',
        '"BANK_CONFIRMED"'
      )
      WHERE id = $1;
    `, [deposit.id]);

    // Record audit entry
    await recordAudit({
      actorId: officerUserId,
      action: conf.simulated ? 'SIMULATED_MOCK_VERIFICATION' : 'BANK_CONFIRMATION_VERIFIED',
      entityType: 'deposit',
      entityId: deposit.id,
      afterState: {
        result: 'confirmed',
        simulated: conf.simulated,
        confirmedFields: conf.confirmedFields,
      },
      reason: conf.simulated 
        ? '[SIMULATED] Automated bank verification confirmation recorded for demo instrument'
        : 'Bank confirmed instrument via live gateway',
    }, db);

    return { result: 'confirmed' };
  }

  if (conf.status === 'mismatch') {
    // Record verification mismatch
    await db.query(`
      INSERT INTO verification_records (
        deposit_id, method, result, evidence_reference, notes, verified_by
      ) VALUES (
        $1, 'bank_confirmation', 'mismatch', $2, 'Discrepancy detected between submitted and confirmed fields', $3
      );
    `, [deposit.id, reqId, officerUserId]);

    // Record discrepancies in table
    for (const diff of conf.differingFields) {
      await db.query(`
        INSERT INTO discrepancies (
          deposit_id, field_name, submitted_value, confirmed_value, status
        ) VALUES (
          $1, $2, $3, $4, 'open'
        );
      `, [deposit.id, diff.fieldName, diff.submittedValue, diff.confirmedValue]);
    }

    // Move deposit to Discrepancy state
    await transitionDepositState({
      depositId: deposit.id,
      nextState: 'Discrepancy',
      actorId: officerUserId,
      reason: `Verification flagged discrepancies in ${conf.differingFields.map(d => d.fieldName).join(', ')}`,
    }, db);

    // Record audit entry
    await recordAudit({
      actorId: officerUserId,
      action: conf.simulated ? 'SIMULATED_MOCK_VERIFICATION' : 'BANK_CONFIRMATION_MISMATCH',
      entityType: 'deposit',
      entityId: deposit.id,
      afterState: {
        result: 'mismatch',
        simulated: conf.simulated,
        differingFields: conf.differingFields,
      },
      reason: `Discrepancy recorded: submitted values diverge from bank confirmation`,
    }, db);

    return { result: 'mismatch', differingFields: conf.differingFields };
  }

  return { result: 'pending' };
}

