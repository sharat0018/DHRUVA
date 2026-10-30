---
name: documents-integrity
description: Use for document upload, SHA-256 hashing, storage paths, signed or proxied downloads and tamper detection on download.
---

# Documents and integrity

## Use when
Any upload, download, storage or evidence handling.

## Upload
- Accept PDF, JPG and PNG only. Enforce a size limit from configuration. Check the file signature (magic bytes), not only the extension.
- Compute SHA-256 on receipt, before saving. Store the hash, size, MIME type, uploader and time in deposit_documents.
- Store the file under a random path. Never use the user-supplied filename as the storage key.

## Download
- Never expose storage paths. Use short-lived signed URLs or a streaming endpoint that checks the role first.
- Recompute the hash on download. If it differs from the stored hash, return error code TAMPER_DETECTED, record it in the audit trail, and do not serve the file.

## Tests
- Upload stores a hash equal to an independently computed hash.
- Wrong magic bytes are refused even with a .pdf extension.
- Download by a user without the role is refused.
- Modified stored bytes produce TAMPER_DETECTED and an audit entry.

## Done when
All four tests pass.
