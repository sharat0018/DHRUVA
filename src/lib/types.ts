export type UserRole = 
  | 'INSTITUTION_USER'
  | 'REGIONAL_OFFICER'
  | 'VERIFICATION_OFFICER'
  | 'RELEASE_APPROVER'
  | 'AICTE_ADMINISTRATOR'
  | 'AUDITOR';

export type DepositState = 
  | 'Demanded'
  | 'Furnished'
  | 'Discrepancy'
  | 'Verified'
  | 'Active'
  | 'Expiring'
  | 'Matured'
  | 'Renewal pending'
  | 'Superseded'
  | 'Release requested'
  | 'Cleared'
  | 'Approved'
  | 'Released'
  | 'Rejected';

export type DepositType = 'FDR' | 'BANK_GUARANTEE';

export type VerificationMethod = 'bank_confirmation' | 'manual_review';
export type VerificationResult = 'confirmed' | 'mismatch' | 'pending';
export type DiscrepancyStatus = 'open' | 'resolved';

export type RuleStatus = 'pending_confirmation' | 'active' | 'retired';

export type ClearanceStatus = 'PENDING' | 'CLEARED' | 'REJECTED';

export type AlertType = 
  | 'EXPIRING_REMINDER_60'
  | 'EXPIRING_REMINDER_30'
  | 'EXPIRING_REMINDER_7'
  | 'MATURED_NOTICE'
  | 'DISCREPANCY_NOTICE'
  | 'ESCALATION_OVERDUE';

export type AlertChannel = 'EMAIL' | 'SMS';
export type AlertDeliveryStatus = 'PENDING' | 'SENT' | 'FAILED' | 'ESCALATED';

export type SourceTag = 
  | 'INSTITUTION_SUBMITTED'
  | 'BANK_CONFIRMED'
  | 'MANUALLY_VERIFIED'
  | 'OFFICER_ASSERTED'
  | 'SYSTEM_CALCULATED';

export interface SourceTaggedValue<T> {
  value: T;
  source: SourceTag;
  verifiedAt?: string;
  verifiedBy?: string;
  evidenceRef?: string;
}

export interface Institution {
  id: string;
  name: string;
  code: string;
  institution_type: string;
  programmes: string[];
  status: 'ACTIVE' | 'SUSPENDED' | 'CLOSED';
  region: string;
  is_synthetic?: boolean;
  created_at: string;
}

export interface Deposit {
  id: string;
  institution_id: string;
  deposit_type: DepositType;
  reference_number: string;
  bank_name: string;
  branch: string;
  amount: number;
  issue_date: string;
  maturity_date: string;
  lock_in_end_date: string;
  current_state: DepositState;
  parent_deposit_id?: string | null;
  rule_version_id?: string | null;
  metadata?: Record<string, any>;
  is_synthetic?: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface RuleVersion {
  id: string;
  rule_key: string;
  value: any;
  unit?: string | null;
  scope: string;
  edition: string;
  clause_reference?: string | null;
  page_reference?: string | null;
  effective_from: string;
  effective_to?: string | null;
  status: RuleStatus;
  approved_by?: string | null;
  created_at: string;
}

export interface RefundQuoteSnapshot {
  calculated_at: string;
  deposit_id: string;
  rule_version_edition: string;
  principal: number;
  accrued_interest: number;
  statutory_deductions: number;
  early_release_penalty: number;
  net_refund_amount: number;
  components: {
    rule_key: string;
    description: string;
    amount: number;
    status: RuleStatus;
    clause?: string;
  }[];
}

export interface ReleaseRequest {
  id: string;
  deposit_id: string;
  requested_by: string;
  requested_at: string;
  quote_snapshot?: RefundQuoteSnapshot | null;
  status: 'REQUESTED' | 'CLEARED' | 'APPROVED' | 'RELEASED' | 'REJECTED';
  approver1_id?: string | null;
  approved1_at?: string | null;
  approver2_id?: string | null;
  approved2_at?: string | null;
  rejection_reason?: string | null;
  rejected_by?: string | null;
  rejected_at?: string | null;
  completed_at?: string | null;
}

export interface AuditEntry {
  id: string;
  actor_id?: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  before_state?: Record<string, any> | null;
  after_state?: Record<string, any> | null;
  reason?: string | null;
  created_at: string;
}

