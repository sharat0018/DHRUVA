# AICTE Security Deposit & FDR Portal — Rules & Regulatory Registry

**Document Version:** 1.0.0  
**Governing Standard:** AICTE Approval Process Handbook (APH)  
**Strict Policy:** No rates, penalties, or clearance cell names are treated as official without verified handbook citations (clause and page number). All unverified entries are set to `pending_confirmation`.

---

## 1. Rule Catalog & Seed Registry

| Rule Key | Scope | Edition | Clause | Page | Status | Configured Value | Unit | Description |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `penalty_late_submission_tier1` | GLOBAL | APH 2020-21 | *Pending Verification* | *Pending* | `pending_confirmation` | `10` | `%` | Initial late submission penalty rate |
| `penalty_late_submission_tier2` | GLOBAL | APH 2020-21 | *Pending Verification* | *Pending* | `pending_confirmation` | `50` | `%` | Secondary late submission penalty rate |
| `penalty_late_submission_tier1` | GLOBAL | APH 2024-27 | *Pending Verification* | *Pending* | `pending_confirmation` | `10` | `%` | Revised late submission penalty tier 1 |
| `penalty_late_submission_tier2` | GLOBAL | APH 2024-27 | *Pending Verification* | *Pending* | `pending_confirmation` | `20` | `%` | Revised late submission penalty tier 2 |
| `fdr_statutory_tenure_years` | GLOBAL | APH 2024-27 | *Pending Verification* | *Pending* | `pending_confirmation` | `10` | `Years` | Standard statutory FDR lock-in duration |
| `release_clearance_cells` | GLOBAL | APH 2024-27 | *Pending Verification* | *Pending* | `pending_confirmation` | `["Clearance cell A", "Clearance cell B", "Clearance cell C"]` | `List` | Required multi-cell clearances before release |
| `release_dual_approval_threshold_inr`| GLOBAL | Internal Demo Benchmark | N/A (Team-chosen) | N/A | `pending_confirmation` | `5000000` | `INR` | Threshold above which dual release approvers are required |
| `reminder_window_days_tier1` | GLOBAL | AICTE Ops | *Pending Verification* | *Pending* | `pending_confirmation` | `60` | `Days` | First expiry reminder notice window |
| `reminder_window_days_tier2` | GLOBAL | AICTE Ops | *Pending Verification* | *Pending* | `pending_confirmation` | `30` | `Days` | Second expiry reminder notice window |
| `reminder_window_days_tier3` | GLOBAL | AICTE Ops | *Pending Verification* | *Pending* | `pending_confirmation` | `7` | `Days` | Urgent final expiry reminder notice window |
| `alert_max_retry_attempts` | GLOBAL | AICTE IT Ops | N/A | N/A | `pending_confirmation` | `3` | `Count` | Max notification dispatch attempts before escalation |
| `alert_escalation_grace_days`| GLOBAL | AICTE IT Ops | N/A | N/A | `pending_confirmation` | `3` | `Days` | Days overdue before alert escalates to Regional Officer |

---

## 2. Refund Quote Formula Architecture

The refund quote is calculated dynamically from the rules engine and frozen at the moment of approval. It does not conflate late-submission penalty with release deductions.

### Formula Structure
$$\text{Refund Quote} = \text{Principal} + \text{Accrued Interest Component} - \text{Statutory Deductions} - \text{Early Release Penalty}$$

### Component Definitions
1. **`principal_base`**: The verified face value of the FDR instrument.
2. **`accrued_interest_component`**: Any interest held and due to the institution upon maturity (default: ₹0 if interest is disbursed directly to institution account by bank).
3. **`statutory_deductions`**: Deductions levied under specific AICTE regulatory orders (default: ₹0).
4. **`early_release_penalty`**: Penalty rate levied if an FDR is liquidated prior to lock-in end date (default: 0%, status `pending_confirmation`).

---

## 3. Rule Lifecycle State Machine

Rules transition through three strictly governed states:
1. `pending_confirmation`: Default state for any newly authored or unverified rule. Cannot be applied to official transactions.
2. `active`: Authorized by an `AICTE_ADMINISTRATOR` following physical verification of handbook clause and page.
3. `retired`: Superseded by newer APH edition rule version. Past transactions retain the exact version active at the time of their processing.

