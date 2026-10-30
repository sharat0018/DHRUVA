# DHRUVA – SIH26265 REST API Specification

**Service**: DHRUVA Centralized Statutory Deposit Management API  
**Base URL**: `http://localhost:3000/api`  
**Standard Response Format**: `application/json`  

---

## 1. Authentication & Session API

### `POST /api/auth/login`
Authenticates a user either via credentials or 1-click evaluator persona.

- **Request Body**:
  ```json
  {
    "email": "regional.officer@aicte.gov.in",
    "password": "Regional@AICTE2025!",
    "quickRole": "REGIONAL_OFFICER" // Optional: used for rapid evaluation
  }
  ```
- **Responses**:
  - `200 OK`:
    ```json
    {
      "success": true,
      "user": {
        "id": "uuid",
        "name": "Sh. P. K. Verma",
        "email": "regional.officer@aicte.gov.in",
        "role": "REGIONAL_OFFICER",
        "institutionId": null,
        "institutionName": null
      }
    }
    ```
  - `401 Unauthorized`: `{ "error": "Invalid email or password." }`

---

## 2. Dashboard & Statistics API

### `GET /api/dashboard`
Retrieves aggregated statistics and action items due scoped to the authenticated user's role and institution.

- **Query Parameters**:
  - `role` (required): `INSTITUTION_USER | REGIONAL_OFFICER | VERIFICATION_OFFICER | RELEASE_APPROVER | AICTE_ADMINISTRATOR | AUDITOR`
  - `userId` (optional): User UUID
  - `institutionId` (optional): Mandatory when role is `INSTITUTION_USER`
- **Response `200 OK`**:
  ```json
  {
    "counts": {
      "total": 12,
      "demanded": 2,
      "pendingVerification": 1,
      "active": 4,
      "expiring": 2,
      "matured": 2,
      "releaseRequested": 1,
      "cleared": 0,
      "approved": 0,
      "discrepancy": 1
    },
    "actionsDue": [
      {
        "id": "act-1",
        "depositId": "uuid",
        "referenceNumber": "FDR-2025-001",
        "institutionName": "Apex Institute of Technology",
        "actionTitle": "Bank Confirmation Verification Pending",
        "urgency": "HIGH",
        "currentState": "Furnished"
      }
    ]
  }
  ```

---

## 3. Deposit Registry API

### `GET /api/deposits`
Searches, filters, and paginates registered institutional security deposits.

- **Query Parameters**:
  - `role`: Requesting user's role
  - `institutionId`: Enforces tenant boundary if Institution User
  - `q`: Search substring across reference, bank, branch, or institution
  - `state`: Filter by `DepositState`
  - `minAmount` / `maxAmount`: Filter by principal deposit amount
  - `format`: Set to `csv` for statutory report download
- **Response `200 OK`**:
  ```json
  {
    "deposits": [
      {
        "id": "uuid",
        "reference_number": "FDR-2025-001",
        "institution_name": "Apex Institute of Technology",
        "institution_code": "1-1002345671",
        "bank_name": "State Bank of India",
        "branch": "Parliament Street, New Delhi",
        "amount": 2500000.00,
        "issue_date": "2024-01-01",
        "maturity_date": "2034-01-01",
        "current_state": "Furnished",
        "source_tag": "INSTITUTION_SUBMITTED",
        "is_synthetic": false
      }
    ],
    "total": 1
  }
  ```

### `POST /api/deposits`
Submits a newly created FDR instrument into the statutory registry.

- **Request Body**:
  ```json
  {
    "institutionId": "uuid",
    "depositType": "FDR",
    "referenceNumber": "FDR-2025-998811",
    "bankName": "Punjab National Bank",
    "branch": "Connaught Place, New Delhi",
    "amount": 5000000,
    "issueDate": "2024-01-01",
    "maturityDate": "2034-01-01",
    "lockInEndDate": "2034-01-01",
    "actorId": "uuid",
    "furnishImmediately": true
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "deposit": {
      "id": "uuid",
      "reference_number": "FDR-2025-998811",
      "current_state": "Furnished"
    }
  }
  ```

### `GET /api/deposits/[id]`
Retrieves full details, document records, discrepancy findings, release status, and sequential audit history for a deposit.

- **Response `200 OK`**:
  ```json
  {
    "deposit": { ... },
    "documents": [ ... ],
    "discrepancies": [ ... ],
    "releaseRequest": { ... },
    "timeline": [
      {
        "id": "audit-uuid",
        "action": "DEPOSIT_FURNISHED",
        "actorName": "Registrar",
        "actorRole": "INSTITUTION_USER",
        "timestamp": "2024-01-02T10:00:00Z",
        "reason": "Instrument documentation uploaded"
      }
    ]
  }
  ```

---

## 4. Verification & Scrutiny Workflows

### `POST /api/deposits/[id]/verify`
Records an officer scrutiny decision or mock bank confirmation.

- **Request Body**:
  ```json
  {
    "method": "bank_confirmation", // or "manual_review"
    "mockScenario": "CONFIRMED", // or "DISCREPANCY_AMOUNT", "FAILED"
    "officerId": "uuid",
    "evidenceDocumentId": "doc-uuid" // required for manual review
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "newState": "Verified", // or "Discrepancy" if mismatched
    "verificationSource": "BANK_CONFIRMED (Simulated)"
  }
  ```

### `POST /api/deposits/[id]/resolve-discrepancy`
Scrutinizes and resolves an open discrepancy finding.

- **Request Body**:
  ```json
  {
    "discrepancyId": "uuid",
    "resolverId": "uuid",
    "resolutionNote": "Confirmed endorsement slip received and verified with bank branch."
  }
  ```
- **Response `200 OK`**: Transitions deposit back to `Furnished` for final verification.

---

## 5. Renewal & Release Workflows

### `POST /api/deposits/[id]/renew`
Initiates a renewal chain by linking a replacement FDR to the parent instrument.

- **Request Body**:
  ```json
  {
    "actorId": "uuid",
    "referenceNumber": "FDR-2025-001-RNW",
    "bankName": "State Bank of India",
    "branch": "Parliament Street",
    "amount": 2500000,
    "issueDate": "2034-01-01",
    "maturityDate": "2044-01-01",
    "lockInEndDate": "2044-01-01"
  }
  ```
- **Response `201 Created`**: Transitions parent deposit to `Renewal pending` and creates replacement in `Furnished`.

### `POST /api/deposits/[id]/release`
Requests statutory release and discharge of obligation.

- **Request Body**: `{ "actorId": "uuid", "reason": "10-Year statutory mandate completed" }`

### `POST /api/release/[id]/clearance`
Affirms institutional clearance for one of the three statutory cells.

- **Request Body**:
  ```json
  {
    "cellName": "CELL_A_APPROVAL", // or "CELL_B_FINANCE", "CELL_C_REGIONAL"
    "officerId": "uuid",
    "status": "CLEARED" // or "REJECTED"
  }
  ```

### `POST /api/release/[id]/approve`
Records executive dual approval.

- **Request Body**: `{ "approverId": "uuid", "note": "All clearances verified" }`

### `POST /api/release/[id]/complete`
Executes final discharge and transitions deposit to `Released`.

---

## 6. Regulatory Rules API

### `GET /api/rules`
Lists versioned Approval Process Handbook regulations and active parameters.

- **Response `200 OK`**:
  ```json
  {
    "rules": [
      {
        "id": "uuid",
        "rule_key": "fdr_statutory_tenure_years",
        "value": 10,
        "unit": "Years",
        "edition": "APH 2024-27",
        "clause_reference": "Pending Verification",
        "page_reference": "Pending",
        "status": "pending_confirmation"
      }
    ]
  }
  ```

### `POST /api/rules/[id]/activate`
Authorizes statutory activation of a pending rule version (restricted to `AICTE_ADMINISTRATOR`).

---

## 7. Automation & Background Jobs API

### `POST /api/cron/daily-check`
Idempotent scheduled job evaluating 60d, 30d, 7d alert windows and updating maturities.

- **Response `200 OK`**:
  ```json
  {
    "result": {
      "depositsChecked": 12,
      "maturedCount": 2,
      "alertsGenerated": 4,
      "alertsEscalated": 1
    }
  }
  ```

