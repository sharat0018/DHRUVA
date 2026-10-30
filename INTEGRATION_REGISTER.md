# DHRUVA – External Integration Register & Dependencies

**System**: DHRUVA (Digital Handling & Regulatory Unified Verification for AICTE)  
**Problem Statement ID**: SIH26265  
**Date**: October 2026  

---

## 1. Current Prototype Integrations (Active in Codebase)

| System / Adapter | Type | Implementation Status | Behavioral Description | Source File |
| :--- | :--- | :--- | :--- | :--- |
| **`MockBankAdapter`** | Bank Reconciliation | **Active (Simulated)** | Provides deterministic, scripted bank confirmation responses (`CONFIRMED`, `DISCREPANCY_AMOUNT`, `FAILED`). All responses are stamped with `simulated: true` and displayed with a `[Simulated]` visual badge. | `src/lib/bank-adapter.ts` |
| **`HttpBankAdapter`** | Bank API Stub | **Active (Stub Guard)** | Production stub for commercial bank REST/mTLS connections. Fails closed and raises `BankAdapterNotConfigured` when external bank credentials are not present in `.env`. | `src/lib/bank-adapter.ts` |
| **`ManualReviewAdapter`** | Officer Verification | **Active (Production-Ready)** | Allows an authorized Regional Officer or Verification Officer to record independent scrutiny findings referencing verified physical certificates. | `src/lib/bank-adapter.ts` |
| **Cryptographic Storage Engine** | Document Integrity | **Active (Production-Ready)** | Validates file magic bytes (rejects spoofed `.pdf` extensions) and computes SHA-256 digests. If stored bytes are altered, triggers `TAMPER_DETECTED` security alerts. | `src/lib/storage.ts` |
| **ElectricSQL PGlite** | Embedded Database | **Active (Dev/Test Baseline)** | Runs full PostgreSQL 16 engine compiled to WASM/Native C inside Node.js, executing identical SQL triggers, foreign keys, and RLS policies. | `src/lib/db.ts` |
| **Notification Dispatcher** | Statutory Alerts | **Active (Console / Log)** | Emits structured alert notifications with attempt counting, retry dispatch, and escalation to Regional Officer upon 3 consecutive failures. | `src/lib/alerts-service.ts` |

---

## 2. Future Production Integrations (Roadmap to Production)

```mermaid
flowchart LR
    DHRUVA["DHRUVA Core Engine"]
    CBS["Scheduled Commercial Banks (CBS)"]
    DL["DigiLocker / NAD"]
    PFMS["PFMS / RBI e-Kuber"]
    EGOV["AICTE e-Governance Portal"]

    DHRUVA -.->|"ISO 20022 / SFTP Reconciliation"| CBS
    DHRUVA -.->|"Digitally Signed FDR Extraction"| DL
    DHRUVA -.->|"RTGS/NEFT Financial Release Rail"| PFMS
    DHRUVA -.->|"Institution Accreditation Sync"| EGOV
```

### 2.1 Commercial Bank Core Banking Integration (CBS)
- **Target Protocol**: ISO 20022 XML messages / SFTP encrypted batch reconciliation / NPCI e-Mandate.
- **Prerequisite**: Bilateral agreements between AICTE and scheduled commercial banks (SBI, PNB, Canara Bank, HDFC, ICICI).
- **Interface Target**: Automated verification of principal amount, joint lien endorsement, maturity date, and encumbrance-free status.

### 2.2 DigiLocker & National Academic Depository (NAD)
- **Target Protocol**: REST API with XML digital signature verification.
- **Use Case**: Direct ingestion of digitally signed fixed deposit receipts issued by partner financial institutions.

### 2.3 Public Financial Management System (PFMS) & RBI e-Kuber
- **Target Protocol**: Government payment gateway secure web service.
- **Use Case**: Execution of electronic fund transfers (RTGS/NEFT) upon final approval of statutory refund obligations.

### 2.4 AICTE e-Governance Portal
- **Target Protocol**: REST OAuth 2.0 institutional single sign-on.
- **Use Case**: Continuous synchronization of institution approval status, intake changes, and closure mandates.

