# AICTE Security Deposit & FDR Portal (SIH26265) — Demo Walkthrough Script (DEMO.md)

This walkthrough script guides evaluators through live demonstration of the **six core statutory scenarios (PS-1 through PS-6)** defined in the SIH26265 problem statement.

---

## 0. Quick Start & Demo Setup

1. Start the portal application:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.
2. In the top navbar, click **"↻ Reset / Seed Demo"**.
   - This seeds the synthetic institutions, all 6 demo accounts, and sets up the 6 Problem Statement benchmark scenarios automatically!
3. Notice the **Role View** dropdown in the navbar. Switching roles instantly updates the active actor, permissions, and Scrutiny Queue.

---

## Scenario PS-1: New FDR Submission & Bank Verification

**Objective:** Demonstrate compliant submission from an institution, cryptographic document hashing, and mock bank confirmation.

1. **Switch Role to `INSTITUTION_USER`** (Registrar, Apex Institute).
2. Click **"Submit New FDR Instrument"**.
   - Enter Reference: `FDR-SBI-2025-001`
   - Bank: `State Bank of India`
   - Amount: `₹2,500,000`
   - Click **Submit FDR**.
   - The deposit appears in the registry in state **`Furnished`** with tag `[INSTITUTION_SUBMITTED]`.
3. **Switch Role to `VERIFICATION_OFFICER`** (Smt. Anjali Roy).
   - In the **Action Due & Scrutiny Queue**, click `FDR-SBI-2025-001` or click **View** in the table.
   - Switch to the **Documents** tab: verify that the PDF receipt has its cryptographic SHA-256 hash verified with badge `[SHA-256 INTACT]`.
   - Click the green button **"Simulate Bank Confirmation [SIMULATED]"**.
   - **Result:** Deposit instantly transitions to **`Verified`**, tagged with `[BANK_CONFIRMED] [SIMULATED]`, and an immutable entry is recorded in the **Audit Trail** tab.

---

## Scenario PS-2: Validity Tracking with Tiered Reminder Windows

**Objective:** Demonstrate automated cron detection of approaching maturity within reminder windows (60d, 30d, 7d) and idempotency.

1. In the registry table, find deposit `FDR-DEMO-PS2-EXPIRING-45D` (currently in `Active` state with maturity date in 45 days).
2. Click **"⚡ Trigger Daily Cron"** in the top-right of the dashboard panel.
3. **Result:**
   - The daily cron check moves `FDR-DEMO-PS2-EXPIRING-45D` from `Active` $\to$ **`Expiring`**.
   - The 60-day reminder alert is scheduled and sent.
4. Click **"⚡ Trigger Daily Cron"** a second time.
   - **Idempotency Proof:** Notice zero duplicate alerts are generated and zero redundant state changes occur.

---

## Scenario PS-3: Approaching Maturity & Alert Retry Escalation

**Objective:** Demonstrate alert retry failure escalating to the Regional Officer scrutiny queue, followed by maturity transition.

1. In the registry table, locate deposit `FDR-DEMO-PS3-MATURING-7D`.
2. Inspect the audit trail: an alert delivery failure was triggered, retried up to 3 times, and marked `ESCALATED`.
3. **Switch Role to `REGIONAL_OFFICER`** (Sh. P. K. Verma).
   - Look at the **Action Due & Scrutiny Queue**: notice the high-urgency escalation notice for `FDR-DEMO-PS3-MATURING-7D` appears directly in the Regional Officer's priority queue for scrutiny.
4. Triggering the cron on maturity date moves the deposit from `Expiring` $\to$ **`Matured`**.

---

## Scenario PS-4: Renewal with Replacement Linked to Parent FDR

**Objective:** Demonstrate replacement FDR linkage via `parent_deposit_id`, reminder cessation, and automatic superseding of parent deposit.

1. **Switch Role to `INSTITUTION_USER`**.
2. In the table, find the matured deposit `FDR-DEMO-PS4-PARENT-MATURED`. Click **View**.
3. In the toolbar, click **"Initiate Renewal Chain (PS-4)"**.
   - Enter replacement FDR reference: `FDR-DEMO-PS4-REPLACEMENT-2025`
   - Bank: `Punjab National Bank`
   - Amount: `₹1,000,000`
   - Click **Initiate Renewal**.
4. **Immediate Result:**
   - Parent deposit `FDR-DEMO-PS4-PARENT-MATURED` moves to **`Renewal pending`**. Reminder alerts stop.
   - New replacement deposit `FDR-DEMO-PS4-REPLACEMENT-2025` is created in **`Furnished`** state, linked via `parent_deposit_id`.
5. **Switch Role to `VERIFICATION_OFFICER`**.
   - Open `FDR-DEMO-PS4-REPLACEMENT-2025` and click **"Simulate Bank Confirmation [SIMULATED]"**.
   - **Result:** Replacement deposit moves to **`Verified`**, and the parent deposit automatically transitions from `Renewal pending` $\to$ **`Superseded`**!

---

## Scenario PS-5: Discrepancy Identification, Blocking & Officer Resolution

**Objective:** Demonstrate mismatch detection, verification blocking, and formal officer scrutiny resolution.

1. In the table, click on `FDR-DEMO-PS5-DISCREPANCY-MISMATCH`.
2. Notice the current state is **`Discrepancy`** with a red warning banner.
3. Switch to the **Instrument & Provenance** tab:
   - Notice the Discrepancy Scrutiny Findings:
     - Field: `amount`
     - Institution Submitted: `2,500,000`
     - Bank Confirmed: `2,000,000`
   - Any attempt to verify is strictly blocked while open discrepancies exist.
4. **Switch Role to `REGIONAL_OFFICER`**.
   - Click **"Resolve Discrepancy Note &rarr;"**.
   - Enter Explanation: *"Institution furnished branch reconciliation slip confirming amendment of deposit face value to ₹2,500,000."*
   - Click **Confirm Resolution**.
5. **Result:**
   - Discrepancy is resolved with an audit entry.
   - Deposit returns from `Discrepancy` $\to$ **`Furnished`**.
6. **Switch Role to `VERIFICATION_OFFICER`** and click **Simulate Bank Confirmation**.
   - Deposit now advances cleanly to **`Verified`**!

---

## Scenario PS-6: Authorized Release with Clearances & Dual Approvals

**Objective:** Demonstrate prerequisite blocking, clearance cells A/B/C, quote snapshot freezing, separation of duties, and dual approval for deposits $> ₹50\text{L}$.

1. In the table, find the high-value deposit `FDR-DEMO-PS6-HIGHVALUE-DUAL-60L` (`₹6,000,000`, which exceeds the ₹50 Lakh threshold).
2. Click **View**.
3. **Step 1: Request Release**
   - Click **"Request Release (PS-6)"**.
   - System validates that verified NOC exists, zero discrepancies exist, and deposit is matured.
   - Deposit transitions to **`Release requested`**.
4. **Step 2: Clear Mandatory Clearance Cells**
   - Notice the clearance buttons in the toolbar: `Cell A: PENDING`, `Cell B: PENDING`, `Cell C: PENDING`.
   - Click **Clearance cell A: PENDING** $\to$ status updates to `CLEARED`.
   - Click **Clearance cell B: PENDING** $\to$ status updates to `CLEARED`.
   - Click **Clearance cell C: PENDING** $\to$ all 3 cells are cleared!
   - Deposit automatically advances to **`Cleared`**!
5. **Step 3: Approval 1 & Quote Freeze**
   - **Switch Role to `RELEASE_APPROVER`** (Prof. S. N. Bose).
   - Click **"Approve Release & Freeze Quote"**.
   - The statutory refund quote is calculated and **permanently frozen into an immutable JSON snapshot**:
     $$\text{Net Refund} = \text{Principal (₹60L)} + \text{Accrued Interest} - \text{Deductions}$$
   - Switch to the **Refund Quote Snapshot** tab to inspect the frozen breakdown and APH clauses.
6. **Step 4: Separation of Duties & Dual Approval Check**
   - Because the deposit is ₹60 Lakhs (> ₹50L threshold), dual approval is mandatory.
   - If Approver 1 attempts to approve again, the system blocks them with `DUAL_APPROVAL_SAME_APPROVER`.
   - If the officer who verified this deposit attempts to approve, the system blocks them with `APPROVER_IS_VERIFIER`.
   - Switch identity / click **"Approve Release & Freeze Quote"** as Member Secretary (Approver 2).
   - Deposit advances to **`Approved`**!
7. **Step 5: Completion & Statutory Discharge**
   - Click **"Complete Discharge & Release"**.
   - Deposit transitions to terminal state **`Released`**. Obligation is discharged!

