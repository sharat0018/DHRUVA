import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import { 
  submitDepositInstrument, 
  resolveDiscrepancy, 
  verifyDeposit 
} from '@/lib/deposit-service';
import { storeDocument } from '@/lib/storage';
import { MockBankAdapter, executeAdapterVerification } from '@/lib/bank-adapter';

describe('End-to-End Scenarios PS-1 & PS-5 (e2e-scenarios / M3 Gate)', () => {
  let db: PGlite;
  let institutionId: string;
  let institutionUserId: string;
  let verificationOfficerId: string;
  let regionalOfficerId: string;

  beforeEach(async () => {
    db = await createTestDb();

    // 1. Create Institution
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region, is_synthetic)
      VALUES ('Aryabhatta Engineering College (SYNTHETIC)', 'AEC-SYN-001', 'Private-Self Financed', 'Northern', true)
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;

    // 2. Create Institution User
    const instUserRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, institution_id, is_synthetic)
      VALUES ('principal@aryabhatta.edu', 'hash', 'Principal Aryabhatta', 'INSTITUTION_USER', $1, true)
      RETURNING id;
    `, [institutionId]);
    institutionUserId = instUserRes.rows[0].id;

    // 3. Create Verification Officer
    const verifierRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('verifier@aicte.gov.in', 'hash', 'Verification Officer A', 'VERIFICATION_OFFICER', true)
      RETURNING id;
    `);
    verificationOfficerId = verifierRes.rows[0].id;

    // 4. Create Regional Officer
    const regRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, is_synthetic)
      VALUES ('ro@aicte.gov.in', 'hash', 'Regional Officer North', 'REGIONAL_OFFICER', true)
      RETURNING id;
    `);
    regionalOfficerId = regRes.rows[0].id;
  });

  describe('Scenario PS-1: New FDR Submission and Verification', () => {
    it('executes full path: Demanded -> Furnished -> Verified with mock bank confirmation', async () => {
      // Step 1: Initial Demanded state
      const depRes = await db.query<{ id: string }>(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state, is_synthetic
        ) VALUES (
          $1, 'FDR', 'FDR-PS1-CONFIRMED-888', 'State Bank of India', 'Delhi University',
          2500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded', true
        ) RETURNING id;
      `, [institutionId]);
      const depositId = depRes.rows[0].id;

      // Step 2: Upload FDR scan with SHA-256
      const doc = await storeDocument({
        depositId,
        documentType: 'FDR_RECEIPT',
        fileName: 'Aryabhatta_SBI_FDR_Receipt.pdf',
        fileBuffer: Buffer.from('%PDF-1.4\nAryabhatta College ₹25 Lakhs FDR Instrument Scan\n%%EOF'),
        uploaderId: institutionUserId,
      }, db);
      expect(doc.id).toBeDefined();

      // Step 3: Institution submits instrument (Demanded -> Furnished)
      const furnishedDeposit = await submitDepositInstrument({
        depositId,
        actorId: institutionUserId,
        actorInstitutionId: institutionId,
      }, db);
      expect(furnishedDeposit.current_state).toBe('Furnished');

      // Verify audit for submission
      const subAudit = await db.query<{ action: string }>(`
        SELECT action FROM audit_entries 
        WHERE entity_id = $1 AND action = 'FDR_INSTRUMENT_SUBMITTED';
      `, [depositId]);
      expect(subAudit.rows.length).toBe(1);

      // Step 4: Verification officer executes adapter verification (MockBankAdapter confirmed)
      const adapter = new MockBankAdapter();
      const verifResult = await executeAdapterVerification(
        furnishedDeposit,
        adapter,
        verificationOfficerId,
        db
      );
      expect(verifResult.result).toBe('confirmed');

      // Step 5: Verification officer transitions deposit to Verified
      const verifiedDeposit = await verifyDeposit({
        depositId,
        officerId: verificationOfficerId,
        notes: 'FDR instrument details confirmed by bank verification adapter',
      }, db);

      expect(verifiedDeposit.current_state).toBe('Verified');

      // Verify audit trail captures the complete journey
      const allAudits = await db.query<{ action: string }>(`
        SELECT action FROM audit_entries 
        WHERE entity_id = $1 ORDER BY created_at ASC;
      `, [depositId]);
      
      const actions = allAudits.rows.map(a => a.action);
      expect(actions).toContain('FDR_INSTRUMENT_SUBMITTED');
      expect(actions).toContain('SIMULATED_MOCK_VERIFICATION');
      expect(actions).toContain('DEPOSIT_VERIFIED');
    });
  });

  describe('Scenario PS-5: Discrepancy Identification, Blocking and Resolution', () => {
    it('detects mismatch, moves to Discrepancy, blocks Verify, resolves with note, then reaches Verified', async () => {
      // Step 1: Create Demanded deposit with reference triggering mock mismatch
      const depRes = await db.query<{ id: string }>(`
        INSERT INTO deposits (
          institution_id, deposit_type, reference_number, bank_name, branch,
          amount, issue_date, maturity_date, lock_in_end_date, current_state, is_synthetic
        ) VALUES (
          $1, 'FDR', 'FDR-DEMO-MISMATCH-999', 'Punjab National Bank', 'Connaught Place',
          2500000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded', true
        ) RETURNING id;
      `, [institutionId]);
      const depositId = depRes.rows[0].id;

      // Upload document
      await storeDocument({
        depositId,
        documentType: 'FDR_RECEIPT',
        fileName: 'PNB_Receipt.pdf',
        fileBuffer: Buffer.from('%PDF-1.4\nPNB Instrument Scan\n%%EOF'),
        uploaderId: institutionUserId,
      }, db);

      // Submit instrument -> Furnished
      const furnishedDeposit = await submitDepositInstrument({
        depositId,
        actorId: institutionUserId,
        actorInstitutionId: institutionId,
      }, db);
      expect(furnishedDeposit.current_state).toBe('Furnished');

      // Step 2: Verification triggers discrepancy (Submitted 25L vs Confirmed 20L)
      const adapter = new MockBankAdapter();
      const verifResult = await executeAdapterVerification(
        furnishedDeposit,
        adapter,
        verificationOfficerId,
        db
      );

      expect(verifResult.result).toBe('mismatch');
      expect(verifResult.differingFields).toBeDefined();

      // Check deposit moved to Discrepancy state
      const checkDeposit = await db.query<{ current_state: string }>(`
        SELECT current_state FROM deposits WHERE id = $1;
      `, [depositId]);
      expect(checkDeposit.rows[0].current_state).toBe('Discrepancy');

      // Check discrepancy record created in database
      const discRes = await db.query<{ id: string; status: string; field_name: string; submitted_value: string; confirmed_value: string }>(`
        SELECT id, status, field_name, submitted_value, confirmed_value FROM discrepancies 
        WHERE deposit_id = $1 AND status = 'open';
      `, [depositId]);
      expect(discRes.rows.length).toBe(1);
      const discrepancyId = discRes.rows[0].id;
      expect(discRes.rows[0].field_name).toBe('amount');

      // Step 3: Verification attempt MUST BE BLOCKED while in Discrepancy state
      await expect(
        verifyDeposit({
          depositId,
          officerId: verificationOfficerId,
          notes: 'Premature verification attempt',
        }, db)
      ).rejects.toThrow();

      // Step 4: Authorized officer resolves discrepancy with explanation note
      // (Separation of duties: resolver cannot be the institution user)
      const resolutionResult = await resolveDiscrepancy({
        discrepancyId,
        depositId,
        resolverId: regionalOfficerId,
        resolutionNote: 'Bank certificate verified: initial 20L deposit was enhanced by 5L addendum receipt on 15-Jan-2024. Total confirmed principal is 25L.',
      }, db);

      expect(resolutionResult.status).toBe('resolved');

      // Check deposit returned to Furnished state
      const postResolveDeposit = await db.query<{ current_state: string }>(`
        SELECT current_state FROM deposits WHERE id = $1;
      `, [depositId]);
      expect(postResolveDeposit.rows[0].current_state).toBe('Furnished');

      // Step 5: Now verifyDeposit succeeds
      const finalVerified = await verifyDeposit({
        depositId,
        officerId: verificationOfficerId,
        notes: 'Discrepancy formally resolved by Regional Officer; verification approved.',
      }, db);

      expect(finalVerified.current_state).toBe('Verified');
    });
  });
});
