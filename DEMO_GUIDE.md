# DHRUVA – SIH Evaluation Demonstration Script & Guide

**Problem Statement ID**: SIH26265  
**Project**: DHRUVA (AICTE Security Deposit & FDR Portal)  
**Target Audience**: Smart India Hackathon Jury / Ministry of Education Evaluators  

---

## 1. Demonstration Environment Preparation

1. Open terminal in workspace root and verify dependencies:
   ```bash
   npm run build
   npm run start
   ```
2. Open browser to `http://localhost:3000`.
3. If necessary, click **"↻ Reset Demo"** in the sidebar to reset the benchmark dataset to the deterministic baseline.

---

## 2. Six Mandatory Demonstration Scenarios

### SCENARIO 1: Technical Institution FDR Submission
1. **Login**:
   - In the **Official Portal Sign-In** screen, click **Technical Institution** (*Registrar, Apex Institute of Technology*).
2. **Review Institution Dashboard**:
   - Notice the scoped metrics: only Apex Institute's deposits are displayed.
3. **Submit New FDR**:
   - Click the orange **"+ Submit New FDR"** button in the sidebar or top banner.
   - Enter Reference Number: `FDR-SBI-2026-889900`.
   - Enter Bank Name: `State Bank of India`, Branch: `Parliament Street`.
   - Amount: `2500000` (₹ 25 Lakhs).
   - Issue Date: `2024-01-01`, Maturity Date: `2034-01-01` (10-year statutory tenure).
   - Click **"Submit FDR Instrument"**.
4. **Verification**:
   - A green banner confirms successful creation in the `Furnished` state.

---

### SCENARIO 2: Document Integrity & Bank Reconciliation
1. **Switch Persona**:
   - In the sidebar bottom selector, switch statutory persona to **Verification Officer** (*Smt. Anjali Roy*).
2. **Open Submitted Instrument**:
   - Navigate to **Deposits Registry** or click `FDR-2025-001`.
3. **Inspect Document & SHA-256 Digest**:
   - Click the **"Documents"** tab inside the inspection modal.
   - Show the SHA-256 digest calculation (`Digest Verified` badge) and magic-bytes validation.
4. **Demonstrate Automated Bank Confirmation (Simulated)**:
   - In the statutory action bar, click **"✓ Bank Confirmation (Simulated)"**.
   - Show that the response is explicitly tagged as `BANK_CONFIRMED (Simulated)`.
   - Click **"✓ Assert Verified Status"** to transition the deposit to `Verified`.
5. **Activate Lock-In**:
   - Switch persona to **Regional Officer** (*Sh. P. K. Verma*).
   - Click **"🔒 Activate 10-Year Lock-in"** to transition the deposit to `Active`.

---

### SCENARIO 3: Discrepancy Detection & Scrutiny Resolution
1. **Trigger Discrepancy Scenario**:
   - Locate deposit `FDR-2025-002` (National College of Engineering).
   - Note the red **"Discrepancy"** badge: Bank asserted ₹ 48,00,000 vs Institution submitted ₹ 50,00,000.
2. **Review Verification Blocker**:
   - Show that the deposit is strictly blocked from entering `Verified` while open discrepancies exist.
3. **Resolve Discrepancy**:
   - As **Regional Officer**, click **"⚖️ Scrutinize & Resolve Discrepancy"**.
   - Review submitted vs confirmed values.
   - Enter Official Resolution Note:
     > *"Reviewed bank endorsement slip dated 15-Jan-2025. Bank confirmed correct principal is ₹50,00,000. Reconciled."*
   - Click **"Confirm Resolution"**.
4. **Result**:
   - Discrepancy is marked as `Resolved`. Deposit returns to `Furnished` for officer sign-off.

---

### SCENARIO 4: Statutory Maturity Monitoring & Idempotent Alerts
1. **Review Expiring & Matured Indicators**:
   - Look at the dashboard metric cards: **Expiring (<60d)** and **Matured**.
2. **Trigger Automated Daily Cron**:
   - Click **"⚡ Daily Cron"** in the sidebar Quick Actions box.
3. **Show Execution Result Banner**:
   - Notice the banner output:
     > *"Automated Daily Cron Complete: Checked 12 deposits. Matured: 2, Alerts Sent: 4, Escalated: 1."*
4. **Audit Log Verification**:
   - Open deposit `FDR-2025-003` and click the **"Audit Timeline"** tab.
   - Show the recorded alert dispatches (`EXPIRING_REMINDER_60`, `MATURED_NOTICE`).

---

### SCENARIO 5: Renewal Chain & Parent-Child Relational Linking
1. **Select Expiring/Matured Instrument**:
   - Open deposit `FDR-2025-004` (*IIT Delhi Technological Campus*).
2. **Initiate Renewal**:
   - In the action bar, click **"🔄 Initiate Renewal Chain"**.
   - Replacement FDR reference: `FDR-2025-004-RNW`.
   - Click **"Submit Replacement FDR"**.
3. **Verify Relational State**:
   - Parent FDR moves to `Renewal pending`. Notice that reminder alerts automatically halt.
   - Replacement FDR is created in `Furnished` with `parent_deposit_id` linked to the original.
4. **Automatic Supersession**:
   - When the replacement is verified by an officer, the parent automatically transitions to the terminal state `Superseded`.

---

### SCENARIO 6: Statutory Release Processing & Dual Approval
1. **Open Matured Instrument**:
   - Open deposit `FDR-2025-005` (Amount: ₹ 75,00,000).
2. **Submit Release Request**:
   - As Institution Registrar, click **"📤 Submit Release Request"**.
   - Notice the frozen **Refund Calculation Snapshot**:
     - Principal: ₹ 75,00,000.00
     - Accrued Interest: ₹ 45,00,000.00
     - Early Release Penalty: ₹ 0.00
     - Statutory Deductions: ₹ 0.00
     - **Net Refund Amount**: ₹ 1,20,00,000.00
3. **Record 3-Cell Clearances**:
   - Switch to **Regional Officer**. Click **"✓ Affirm Institutional Clearances"**.
   - Clear Cell A (Approval Bureau), Cell B (Finance), Cell C (Regional Directorate).
   - Deposit transitions from `Release requested` to `Cleared`.
4. **Demonstrate Separation of Duties & Dual Approval**:
   - Switch persona to **Release Approver** (*Prof. S. N. Bose / Member Secretary*).
   - Because the deposit exceeds ₹ 50 Lakhs, it mandates **2 distinct executive approvals**.
   - First Approver grants approval.
   - Second Approver (*Vice Chairman*) grants secondary approval.
   - Deposit transitions to `Approved`.
5. **Final Discharge**:
   - Member Secretary confirms final discharge. Deposit transitions to terminal state `Released`.
6. **Immutable Audit Trail**:
   - Click the **"Timeline"** tab to view the complete chronological sequence from initial submission to final discharge, fully protected by database triggers.

