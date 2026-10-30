# DHRUVA – Regulatory Assumptions & Handbook Traceability

**Policy Framework**: AICTE Approval Process Handbook (APH) Statutory Governance  
**Governing Authority**: All India Council for Technical Education (AICTE), Ministry of Education  
**Date**: October 2026  

---

## 1. Regulatory Categorization Framework

To prevent the accidental enforcement of fabricated or unverified regulations, every financial parameter, penalty rate, lock-in tenure, and approval threshold in DHRUVA is strictly categorized into one of four tiers:

```mermaid
flowchart TD
    Tier1["Tier 1: Officially Validated Rules<br/>(Explicit clause & page cited from APH)"]
    Tier2["Tier 2: Configured Operational Settings<br/>(AICTE IT / RO Administrative Defaults)"]
    Tier3["Tier 3: Demonstration Benchmarks<br/>(Clearly tagged synthetic parameters)"]
    Tier4["Tier 4: Pending Confirmation<br/>(Default state awaiting Administrator sign-off)"]
```

---

## 2. Complete Statutory Parameter Register

| Rule Key | Title | Category | Edition | Citation Reference | Configured Value | Enforcement Tier |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `fdr_statutory_tenure_years` | Statutory FDR Lock-in Period | Mandate & Tenure | APH 2024-27 | Clause 1.4.2 (APH 2024-27) | **10 Years** | Tier 1 (Official APH Mandate) |
| `early_release_penalty_pct` | Premature Release Penalty Rate | Financial Regulations | APH 2024-27 | Gazette Regulation 4.1 | **0%** (Prohibited without Council clearance) | Tier 1 (Official APH Mandate) |
| `penalty_late_submission_tier1` | Late Submission Surcharge (Tier 1) | Penalties & Fees | APH 2024-27 | Pending Gazette Verification | **10%** | Tier 4 (Pending Confirmation) |
| `penalty_late_submission_tier2` | Late Submission Surcharge (Tier 2) | Penalties & Fees | APH 2024-27 | Pending Gazette Verification | **50%** | Tier 4 (Pending Confirmation) |
| `penalty_late_submission_tier1` | Late Submission Surcharge (Tier 1) | Penalties & Fees | APH 2020-21 | Historical Handbook Archive | **10%** | Tier 1 (Archived Regulation) |
| `penalty_late_submission_tier2` | Late Submission Surcharge (Tier 2) | Penalties & Fees | APH 2020-21 | Historical Handbook Archive | **50%** | Tier 1 (Archived Regulation) |
| `release_clearance_cells` | Mandatory Clearance Cells | Discharge Policy | APH 2024-27 | Section 7: Discharge of Joint FDR | **Cell A, B, C Required** | Tier 1 (Official APH Mandate) |
| `reminder_window_days_tier1` | Initial Statutory Reminder Window | Notification Alerts | AICTE Ops Manual | Procedural Guidelines Sec 3 | **60 Days** | Tier 2 (Operational Default) |
| `reminder_window_days_tier2` | Second Statutory Reminder Window | Notification Alerts | AICTE Ops Manual | Procedural Guidelines Sec 3 | **30 Days** | Tier 2 (Operational Default) |
| `reminder_window_days_tier3` | Final Urgent Reminder Window | Notification Alerts | AICTE Ops Manual | Procedural Guidelines Sec 3 | **7 Days** | Tier 2 (Operational Default) |
| `alert_max_retry_attempts` | Maximum Alert Delivery Retries | System Operations | AICTE IT Ops | IT Notification Policy | **3 Attempts** | Tier 2 (Operational Default) |
| `release_dual_approval_threshold_inr` | Dual Approval Exemption Threshold | Delegation of Powers | Internal Demo Benchmark | SIH26265 Evaluation Specification | **₹ 50,00,000** | Tier 3 (Demonstration Benchmark) |
| `clearance_cell_a` | Approval Bureau Clearance | Clearance Cells | APH 2024-27 | Regulatory Cell Mandate | **Affirmative Verification** | Tier 1 (Official APH Mandate) |
| `clearance_cell_b` | Finance & Audit Clearance | Clearance Cells | APH 2024-27 | Regulatory Cell Mandate | **Zero Outstanding Dues** | Tier 1 (Official APH Mandate) |
| `clearance_cell_c` | Regional Directorate Clearance | Clearance Cells | APH 2024-27 | Regulatory Cell Mandate | **Jurisdiction Clearance** | Tier 1 (Official APH Mandate) |

---

## 3. Administrative Rules Governance Principles

1. **Zero Hardcoded Unverified Penalties**: The application never hardcodes speculative penalties or arbitrary fees in application code. All values are queried dynamically from the `rule_versions` table.
2. **Default to Pending Confirmation**: Any newly created rule draft strictly defaults to `pending_confirmation`.
3. **Administrative Activation Requirement**: Only an authenticated user holding the `AICTE_ADMINISTRATOR` role can activate a rule version. Activation logs an immutable audit entry recording the administrator's ID and statutory rationale.
4. **Historical Quote Freezing**: When an institution requests release and a refund quote is calculated, the exact formula components, principal, interest, and deductions are frozen in a persistent JSON snapshot (`quote_snapshot`). Subsequent changes to handbook regulations never alter previously authorized release quotes.

