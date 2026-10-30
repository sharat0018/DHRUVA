import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { PGlite } from '@electric-sql/pglite';
import { getDb } from './db';
import { recordAudit } from './audit';
import { UserRole } from './types';

export interface DepositDocument {
  id: string;
  deposit_id: string;
  document_type: string;
  file_name: string;
  file_path: string;
  sha256_hash: string;
  file_size: number;
  mime_type: string;
  uploaded_by?: string | null;
  uploaded_at: string;
}

export interface StoreDocumentParams {
  depositId: string;
  documentType: 'FDR_RECEIPT' | 'NOC' | 'BANK_CONFIRMATION_LETTER' | 'RENEWAL_REQUEST' | 'SCRUTINY_NOTE' | 'OTHER';
  fileName: string;
  fileBuffer: Buffer;
  uploaderId?: string | null;
}

export interface RetrieveDocumentParams {
  documentId: string;
  requesterId: string;
  requesterRole: UserRole;
  requesterInstitutionId?: string;
}

const STORAGE_ROOT = path.resolve(process.cwd(), '.data/storage/documents');

/**
 * Validates file signature (magic bytes) to ensure only valid PDF, JPG, and PNG are processed.
 */
export function validateFileSignature(buffer: Buffer): { isValid: boolean; mimeType: string; extension: string } {
  if (buffer.length < 4) {
    throw new Error('INVALID_FILE_SIGNATURE: File is too small to contain a valid header signature.');
  }

  // PDF signature: %PDF- (0x25 0x50 0x44 0x46 0x2D)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return { isValid: true, mimeType: 'application/pdf', extension: '.pdf' };
  }

  // PNG signature: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { isValid: true, mimeType: 'image/png', extension: '.png' };
  }

  // JPEG signature: 0xFF 0xD8 0xFF
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { isValid: true, mimeType: 'image/jpeg', extension: '.jpg' };
  }

  throw new Error('INVALID_FILE_SIGNATURE: File signature does not match permitted formats (PDF, JPG, PNG).');
}

/**
 * Stores a document, computes its SHA-256 hash, writes to secure storage, and records in database.
 */
export async function storeDocument(
  params: StoreDocumentParams,
  dbClient?: PGlite
): Promise<DepositDocument> {
  const db = dbClient || await getDb();

  // 1. Verify file signature (magic bytes)
  const { mimeType, extension } = validateFileSignature(params.fileBuffer);

  // 2. Compute SHA-256 cryptographic digest
  const hash = crypto.createHash('sha256').update(params.fileBuffer).digest('hex');
  const fileSize = params.fileBuffer.length;

  // 3. Ensure storage directory exists
  if (!fs.existsSync(STORAGE_ROOT)) {
    fs.mkdirSync(STORAGE_ROOT, { recursive: true });
  }

  // 4. Generate random storage key (never use user-supplied filename)
  const randomStorageKey = `${crypto.randomUUID()}${extension}`;
  const diskPath = path.join(STORAGE_ROOT, randomStorageKey);

  // 5. Write to disk
  fs.writeFileSync(diskPath, params.fileBuffer);

  // 6. Insert database metadata record
  const res = await db.query<DepositDocument>(`
    INSERT INTO deposit_documents (
      deposit_id, document_type, file_name, file_path, sha256_hash, file_size, mime_type, uploaded_by
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8
    ) RETURNING *;
  `, [
    params.depositId,
    params.documentType,
    params.fileName,
    diskPath,
    hash,
    fileSize,
    mimeType,
    params.uploaderId || null,
  ]);

  const doc = res.rows[0];

  // 7. Audit document receipt
  await recordAudit({
    actorId: params.uploaderId,
    action: 'DOCUMENT_UPLOADED',
    entityType: 'deposit_document',
    entityId: doc.id,
    afterState: {
      depositId: params.depositId,
      documentType: params.documentType,
      fileName: params.fileName,
      sha256: hash,
      size: fileSize,
    },
    reason: `Uploaded ${params.documentType} (${params.fileName}) with SHA-256 verification`,
  }, db);

  return doc;
}

/**
 * Retrieves a document, validates user authorization, recomputes SHA-256 to ensure tamper-freedom.
 */
export async function retrieveDocument(
  params: RetrieveDocumentParams,
  dbClient?: PGlite
): Promise<{ document: DepositDocument; buffer: Buffer }> {
  const db = dbClient || await getDb();

  // 1. Fetch document and associated deposit
  const res = await db.query<DepositDocument & { institution_id: string }>(`
    SELECT doc.*, dep.institution_id 
    FROM deposit_documents doc
    JOIN deposits dep ON dep.id = doc.deposit_id
    WHERE doc.id = $1;
  `, [params.documentId]);

  if (res.rows.length === 0) {
    throw new Error(`Document not found: ${params.documentId}`);
  }

  const record = res.rows[0];

  // 2. Authorization check
  const isOfficerOrAuditor = [
    'REGIONAL_OFFICER',
    'VERIFICATION_OFFICER',
    'RELEASE_APPROVER',
    'AICTE_ADMINISTRATOR',
    'AUDITOR',
  ].includes(params.requesterRole);

  if (!isOfficerOrAuditor) {
    if (params.requesterRole === 'INSTITUTION_USER') {
      if (!params.requesterInstitutionId || params.requesterInstitutionId !== record.institution_id) {
        throw new Error('UNAUTHORIZED_DOCUMENT_ACCESS: Institution user cannot access documents of another institution.');
      }
    } else {
      throw new Error('UNAUTHORIZED_DOCUMENT_ACCESS: Role not authorized to access deposit documents.');
    }
  }

  // 3. Read file from disk
  if (!fs.existsSync(record.file_path)) {
    throw new Error(`DOCUMENT_FILE_MISSING: Storage file missing at ${record.file_path}`);
  }

  const fileBytes = fs.readFileSync(record.file_path);

  // 4. Cryptographic Tamper Check: recompute SHA-256
  const recomputedHash = crypto.createHash('sha256').update(fileBytes).digest('hex');

  if (recomputedHash !== record.sha256_hash) {
    // Record tamper violation in audit trail immediately
    await recordAudit({
      actorId: params.requesterId,
      action: 'DOCUMENT_TAMPER_DETECTED',
      entityType: 'deposit_document',
      entityId: record.id,
      beforeState: { storedHash: record.sha256_hash },
      afterState: { detectedHash: recomputedHash },
      reason: `Cryptographic checksum divergence detected for ${record.file_name}. Expected ${record.sha256_hash}, found ${recomputedHash}. Access blocked.`,
    }, db);

    throw new Error(
      `TAMPER_DETECTED: Cryptographic checksum divergence detected. Expected: ${record.sha256_hash}, Found: ${recomputedHash}. File access blocked.`
    );
  }

  return {
    document: record,
    buffer: fileBytes,
  };
}

