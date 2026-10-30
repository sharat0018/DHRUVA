import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { 
  MockBankAdapter, 
  HttpBankAdapter, 
  BankAdapterNotConfigured,
  performManualVerification,
  executeAdapterVerification 
} from '@/lib/bank-adapter';
import { storeDocument } from '@/lib/storage';
import { Deposit } from '@/lib/types';

describe('Bank Verification Adapters & Manual Verification (bank-adapter)', () => {
  let db: PGlite;
  let institutionId: string;
  let verificationOfficerId: string;

  beforeEach(async () => {
    db = await createTestDb();

    // Create institution
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('Birla Institute of Technology Test', 'BITS-TEST-001', 'Private-Self Financed', 'Western')
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;

    // Create Verification Officer
    const officerRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role)
      VALUES ('verifier@aicte.gov.in', 'hash', 'Sh. Senior Verifier', 'VERIFICATION_OFFICER')
      RETURNING id;
    `);
    verificationOfficerId = officerRes.rows[0].id;
  });

  function createDepositStub(ref: string, amount: number = 2500000.00): Deposit {
    return {
      id: '00000000-0000-0000-0000-000000000001',
      institution_id: institutionId,
      deposit_type: 'FDR',
      reference_number: ref,
      bank_name: 'State Bank of India',
      branch: 'Main Branch',
      amount,
      issue_date: '2024-01-01',
      maturity_date: '2034-01-01',
      lock_in_end_date: '2034-01-01',
      current_state: 'Furnished',
      created_at: '2024-01-01',
      updated_at: '2024-01-01',
    };
  }

  describe('MockBankAdapter (Scripted & Explicitly SIMULATED)', () => {
    const adapter = new MockBankAdapter();

    it('1. Confirmed path: returns confirmed fields with SIMULATED badge and audit log', async () => {
      // Insert deposit into database first
      const depRes = await db.query<{ id: string }>(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state
        ) VALUES (
          $1, 'FDR', 'FDR-DEMO-CONFIRMED-101', 'State Bank of India', 'Main Branch',
          2500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Furnished'
        ) RETURNING *;
      `, [institutionId]);
      const deposit = depRes.rows[0] as unknown as Deposit;

      const reqId = await adapter.requestConfirmation(deposit);
      const result = await adapter.getConfirmation(reqId);

      expect(result.status).toBe('confirmed');
      expect(result.simulated).toBe(true);
      if (result.status === 'confirmed') {
        expect(result.confirmedFields.amount).toBe(2500000.00);
        expect(result.confirmedFields.bankName).toBe('State Bank of India');
      }

      // Execute verification in workflow and verify audit action
      const rec = await executeAdapterVerification(deposit, adapter, verificationOfficerId, db);
      expect(rec.result).toBe('confirmed');

      const auditRes = await db.query<{ action: string }>(`
        SELECT action FROM audit_entries 
        WHERE entity_id = $1 AND action = 'SIMULATED_MOCK_VERIFICATION';
      `, [deposit.id]);
      expect(auditRes.rows.length).toBe(1);
    });

    it('2. Mismatch path: returns differing fields and simulated: true', async () => {
      const deposit = createDepositStub('FDR-DEMO-MISMATCH-202', 2500000.00);
      const reqId = await adapter.requestConfirmation(deposit);
      const result = await adapter.getConfirmation(reqId);

      expect(result.status).toBe('mismatch');
      expect(result.simulated).toBe(true);
      if (result.status === 'mismatch') {
        expect(result.differingFields.length).toBeGreaterThan(0);
        const amountDiff = result.differingFields.find(f => f.fieldName === 'amount');
        expect(amountDiff).toBeDefined();
        expect(amountDiff?.submittedValue).toBe('2500000');
        expect(amountDiff?.confirmedValue).toBe('2000000');
      }
    });

    it('3. Pending and Failed paths return discriminated union status', async () => {
      const pendingDep = createDepositStub('FDR-DEMO-PENDING-303');
      const pendingReq = await adapter.requestConfirmation(pendingDep);
      const pendingRes = await adapter.getConfirmation(pendingReq);
      expect(pendingRes.status).toBe('pending');
      expect(pendingRes.simulated).toBe(true);

      const failedDep = createDepositStub('FDR-DEMO-FAILED-404');
      const failedReq = await adapter.requestConfirmation(failedDep);
      const failedRes = await adapter.getConfirmation(failedReq);
      expect(failedRes.status).toBe('failed');
      expect(failedRes.simulated).toBe(true);
      if (failedRes.status === 'failed') {
        expect(failedRes.reason).toBeDefined();
      }
    });
  });

  describe('HttpBankAdapter (Stub Safety Guard)', () => {
    it('throws BankAdapterNotConfigured when required environment variables are absent', () => {
      // Ensure environment variables are not set
      delete process.env.SFMS_GATEWAY_URL;
      delete process.env.BANK_API_KEY;

      expect(() => {
        new HttpBankAdapter();
      }).toThrowError(BankAdapterNotConfigured);
    });
  });

  describe('Manual Verification with Evidence Reference', () => {
    it('refuses manual verification if evidence document does not exist', async () => {
      await expect(
        performManualVerification({
          depositId: '00000000-0000-0000-0000-000000000001',
          evidenceDocumentId: '00000000-0000-0000-0000-000000000099', // Missing
          verifiedByUserId: verificationOfficerId,
          notes: 'Attempt with non-existent evidence',
        }, db)
      ).rejects.toThrow(/EVIDENCE_NOT_FOUND/);
    });

    it('records manual verification tagged MANUALLY_VERIFIED when evidence is valid', async () => {
      // Insert deposit into database
      const depRes = await db.query<{ id: string }>(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state
        ) VALUES (
          $1, 'FDR', 'FDR-MANUAL-VERIFY-001', 'Bank of Baroda', 'Main',
          1500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Furnished'
        ) RETURNING id;
      `, [institutionId]);
      const depId = depRes.rows[0].id;

      // Upload genuine verification letter
      const doc = await storeDocument({
        depositId: depId,
        documentType: 'BANK_CONFIRMATION_LETTER',
        fileName: 'Official_Branch_Confirmation.pdf',
        fileBuffer: Buffer.from('%PDF-1.4\nOfficial Bank Manager Signoff\n%%EOF'),
        uploaderId: verificationOfficerId,
      }, db);

      // Perform manual verification citing the evidence document
      const rec = await performManualVerification({
        depositId: depId,
        evidenceDocumentId: doc.id,
        verifiedByUserId: verificationOfficerId,
        notes: 'Verified against physically stamped bank endorsement letter',
      }, db);

      expect(rec.id).toBeDefined();
      expect(rec.method).toBe('manual_review');
      expect(rec.result).toBe('confirmed');
      expect(rec.evidence_reference).toBe(doc.id);

      // Verify audit record
      const auditRes = await db.query<{ action: string; reason: string }>(`
        SELECT action, reason FROM audit_entries 
        WHERE entity_id = $1 AND action = 'MANUAL_VERIFICATION_RECORDED';
      `, [depId]);
      expect(auditRes.rows.length).toBe(1);
      expect(auditRes.rows[0].reason).toContain('physically stamped bank endorsement');
    });
  });
});
