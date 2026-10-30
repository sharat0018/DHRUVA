---
name: bank-adapter
description: Use for bank verification, manual verification with evidence, the SIMULATED mock, and the HTTP adapter stub. Load when touching verification or any external bank integration.
---

# Bank verification adapter

## Use when
Verification flows, the adapter interface, mock data, or any integration with a bank or SFMS.

## Interface
BankVerificationAdapter with:
- requestConfirmation(deposit): Promise of a request id
- getConfirmation(requestId): Promise of a ConfirmationResult

ConfirmationResult is a discriminated union: confirmed (with confirmed field values), mismatch (with the differing fields), pending, or failed (with a reason).

## MockBankAdapter
- Default in development and demo.
- Returns scripted results keyed by the synthetic deposit reference, so demo scenarios are repeatable.
- Every result carries simulated: true. The UI shows a SIMULATED badge, and the audit action is SIMULATED_MOCK_VERIFICATION.
- It must never produce a BANK_CONFIRMED value without the simulated marking.

## HttpBankAdapter
- A stub in this build. It reads its configuration from environment variables.
- If required configuration is missing, it throws BankAdapterNotConfigured at construction. Never fall back to the mock silently.
- Contains a TODO marker and no real endpoint. Do not invent a URL, certificate or API shape.
- Tests check that construction fails without configuration. Do not write tests against a live endpoint.

## Manual verification
- A verifier can record manual_review with an evidence reference (a document id from deposit_documents) and a note.
- The field is tagged MANUALLY_VERIFIED, never BANK_CONFIRMED.
- Evidence must exist, and its hash must match before the record is saved.

## Discrepancy handling
- Compare submitted and confirmed values field by field: amount, reference, dates, bank, branch.
- Any mismatch creates a discrepancy row with status open and blocks the transition to Verified.
- Resolution requires a note and an actor other than the one who raised it.

## Tests
- Mock confirmed path, mock mismatch path, pending path, failed path.
- HTTP stub throws without configuration.
- Manual verification without evidence is refused.
- SIMULATED badge and audit action present for every mock result.

## Done when
All four mock paths, the stub guard, the manual evidence rule and discrepancy blocking have passing tests.
