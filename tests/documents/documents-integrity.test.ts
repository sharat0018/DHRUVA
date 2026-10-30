import { describe, it, expect, beforeEach } from 'vitest';
import { createTestDb } from '@/lib/db';
import { PGlite } from '@electric-sql/pglite';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { 
  storeDocument, 
  retrieveDocument, 
  validateFileSignature 
} from '@/lib/storage';

describe('Document Storage & Cryptographic Tamper Detection (documents-integrity)', () => {
  let db: PGlite;
  let institutionId: string;
  let depositId: string;
  let uploaderUserId: string;

  beforeEach(async () => {
    db = await createTestDb();

    // 1. Create institution
    const instRes = await db.query<{ id: string }>(`
      INSERT INTO institutions (name, code, institution_type, region)
      VALUES ('IIT Delhi Test Campus', 'IITD-TEST-DOCS', 'Govt', 'Northern')
      RETURNING id;
    `);
    institutionId = instRes.rows[0].id;

    // 2. Create uploader user (Institution User)
    const userRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role, institution_id)
      VALUES ('registrar@iitd.ac.in', 'hash', 'Registrar IITD', 'INSTITUTION_USER', $1)
      RETURNING id;
    `, [institutionId]);
    uploaderUserId = userRes.rows[0].id;

    // 3. Create Demanded deposit
    const depRes = await db.query<{ id: string }>(`
      INSERT INTO deposits (
        institution_id, deposit_type, reference_number, bank_name, branch,
        amount, issue_date, maturity_date, lock_in_end_date, current_state
      ) VALUES (
        $1, 'FDR', 'FDR-DOC-TEST-001', 'State Bank of India', 'IIT Campus',
        1000000.00, '2024-01-01', '2034-01-01', '2034-01-01', 'Demanded'
      ) RETURNING id;
    `, [institutionId]);
    depositId = depRes.rows[0].id;
  });

  it('1. Upload stores a SHA-256 hash equal to an independently computed hash', async () => {
    // Valid PDF buffer: starts with %PDF-
    const pdfContent = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
    const expectedHash = crypto.createHash('sha256').update(pdfContent).digest('hex');

    const doc = await storeDocument({
      depositId,
      documentType: 'FDR_RECEIPT',
      fileName: 'SBI_FDR_Receipt_Original.pdf',
      fileBuffer: pdfContent,
      uploaderId: uploaderUserId,
    }, db);

    expect(doc.id).toBeDefined();
    expect(doc.sha256_hash).toBe(expectedHash);
    expect(doc.mime_type).toBe('application/pdf');
    expect(doc.file_size).toBe(pdfContent.length);

    // Verify stored path is NOT the user-supplied filename
    expect(doc.file_path).not.toContain('SBI_FDR_Receipt_Original.pdf');
  });

  it('2. Wrong magic bytes are refused even with a .pdf extension', async () => {
    // Plain text disguised as .pdf
    const fakePdfContent = Buffer.from('This is completely fake binary content not starting with PDF magic bytes');

    await expect(
      storeDocument({
        depositId,
        documentType: 'FDR_RECEIPT',
        fileName: 'malicious_spoof.pdf',
        fileBuffer: fakePdfContent,
        uploaderId: uploaderUserId,
      }, db)
    ).rejects.toThrow(/INVALID_FILE_SIGNATURE/);
  });

  it('3. Download by an unauthorized user without proper role or ownership is refused', async () => {
    const pdfContent = Buffer.from('%PDF-1.5\nValid PDF body for access control test\n%%EOF');
    const doc = await storeDocument({
      depositId,
      documentType: 'FDR_RECEIPT',
      fileName: 'Secure_FDR.pdf',
      fileBuffer: pdfContent,
      uploaderId: uploaderUserId,
    }, db);

    // Create an unrelated institution user
    const otherUserRes = await db.query<{ id: string }>(`
      INSERT INTO users (email, password_hash, name, role)
      VALUES ('stranger@other.edu', 'hash', 'Stranger User', 'INSTITUTION_USER')
      RETURNING id;
    `);
    const strangerId = otherUserRes.rows[0].id;

    await expect(
      retrieveDocument({
        documentId: doc.id,
        requesterId: strangerId,
        requesterRole: 'INSTITUTION_USER',
        requesterInstitutionId: '00000000-0000-0000-0000-000000000099', // Different institution
      }, db)
    ).rejects.toThrow(/UNAUTHORIZED_DOCUMENT_ACCESS/);
  });

  it('4. Modified/tampered stored bytes produce TAMPER_DETECTED and an audit entry', async () => {
    const pdfContent = Buffer.from('%PDF-1.4\nGenuine Untampered Instrument Document\n%%EOF');
    const doc = await storeDocument({
      depositId,
      documentType: 'FDR_RECEIPT',
      fileName: 'Untampered_FDR.pdf',
      fileBuffer: pdfContent,
      uploaderId: uploaderUserId,
    }, db);

    // Tamper directly with the underlying file on disk
    expect(fs.existsSync(doc.file_path)).toBe(true);
    fs.writeFileSync(doc.file_path, Buffer.from('%PDF-1.4\nTAMPERED MALICIOUS OVERWRITE\n%%EOF'));

    // Attempt retrieval by an authorized Regional Officer
    await expect(
      retrieveDocument({
        documentId: doc.id,
        requesterId: uploaderUserId,
        requesterRole: 'REGIONAL_OFFICER',
      }, db)
    ).rejects.toThrow(/TAMPER_DETECTED/);

    // Verify audit entry was created for DOCUMENT_TAMPER_DETECTED
    const auditRes = await db.query<{ action: string; reason: string }>(`
      SELECT action, reason FROM audit_entries 
      WHERE entity_id = $1 AND action = 'DOCUMENT_TAMPER_DETECTED';
    `, [doc.id]);

    expect(auditRes.rows.length).toBe(1);
    expect(auditRes.rows[0].reason).toContain('Cryptographic checksum divergence detected');
  });
});
