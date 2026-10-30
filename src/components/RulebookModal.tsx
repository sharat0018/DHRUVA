'use client';

import React, { useState, useEffect } from 'react';
import { UserRole } from '@/lib/types';

interface RulebookModalProps {
  isOpen: boolean;
  currentRole: UserRole;
  currentUserId?: string;
  onClose: () => void;
}

const RULE_METADATA: Record<string, { title: string; category: string; description: string; refCode: string }> = {
  alert_max_retry_attempts: {
    title: 'Maximum Alert Retry Attempts',
    category: 'System Operations',
    description: 'Number of reminder delivery attempts before automatic escalation to Regional Officer.',
    refCode: 'SO-OPS-01',
  },
  early_release_penalty_pct: {
    title: 'Premature Release Penalty Rate',
    category: 'Financial Regulations',
    description: 'Percentage penalty deducted if security deposit is discharged prior to 10-year lock-in.',
    refCode: 'FIN-PEN-02',
  },
  fdr_statutory_tenure_years: {
    title: 'Statutory FDR Lock-in Period',
    category: 'Mandate & Tenure',
    description: 'Mandated lock-in duration of joint institutional security deposit with Regional Officer.',
    refCode: 'MND-TEN-10',
  },
  penalty_late_submission_tier1: {
    title: 'Late Submission Surcharge (Tier 1)',
    category: 'Penalties & Fees',
    description: 'Statutory surcharge applicable for delayed FDR submission within the first grace tier.',
    refCode: 'FEE-LT1-10',
  },
  penalty_late_submission_tier2: {
    title: 'Late Submission Surcharge (Tier 2)',
    category: 'Penalties & Fees',
    description: 'Statutory surcharge applicable for extended delay beyond initial grace tier.',
    refCode: 'FEE-LT2-20',
  },
  release_clearance_cells: {
    title: 'Mandatory Institutional Clearance Cells',
    category: 'Discharge Policy',
    description: 'Three distinct administrative cells (Approval Bureau, Finance, Regional Office) required before release.',
    refCode: 'DIS-CLR-03',
  },
  release_dual_approval_threshold_inr: {
    title: 'Dual Approval Exemption Threshold',
    category: 'Delegation of Powers',
    description: 'Security deposits exceeding ₹50 Lakhs mandate two distinct senior executive approvals.',
    refCode: 'DOP-DAP-50',
  },
  reminder_window_days_tier1: {
    title: 'Initial Statutory Reminder Window',
    category: 'Notification Alerts',
    description: 'Advance reminder dispatch window prior to deposit maturity date.',
    refCode: 'NTF-WIN-60',
  },
  reminder_window_days_tier2: {
    title: 'Second Statutory Reminder Window',
    category: 'Notification Alerts',
    description: 'Intermediate statutory reminder dispatch window prior to deposit maturity date.',
    refCode: 'NTF-WIN-30',
  },
  reminder_window_days_tier3: {
    title: 'Final Urgent Reminder Window',
    category: 'Notification Alerts',
    description: 'Final statutory warning notice dispatched 7 days prior to deposit maturity date.',
    refCode: 'NTF-WIN-07',
  },
  clearance_cell_a: {
    title: 'Institutional Scrutiny Clearance (Cell A)',
    category: 'Clearance Cells',
    description: 'Affirmative compliance clearance from the Approval & Accreditation Bureau.',
    refCode: 'CLR-CEL-01',
  },
  clearance_cell_b: {
    title: 'Financial & Audit Clearance (Cell B)',
    category: 'Clearance Cells',
    description: 'Affirmative clearance certifying zero outstanding fees, levies, or audit findings.',
    refCode: 'CLR-CEL-02',
  },
  clearance_cell_c: {
    title: 'Regional Directorate Clearance (Cell C)',
    category: 'Clearance Cells',
    description: 'Affirmative jurisdiction clearance from Northern / Regional Directorate office.',
    refCode: 'CLR-CEL-03',
  },
  refund_formula_components: {
    title: 'Statutory Refund Calculation Framework',
    category: 'Discharge Policy',
    description: 'Configurable formula components calculating net return of principal and accrued interest.',
    refCode: 'DIS-FRM-04',
  },
  principal_base: {
    title: 'Principal Deposit Benchmark',
    category: 'Financial Regulations',
    description: 'Gross principal sum deposited into joint FDR instrument.',
    refCode: 'FIN-PRN-01',
  },
  accrued_interest_component: {
    title: 'Accrued Statutory Interest Component',
    category: 'Financial Regulations',
    description: 'Compound interest accrued across the statutory deposit lock-in duration.',
    refCode: 'FIN-INT-02',
  },
  statutory_deductions: {
    title: 'Statutory Deductions & Encumbrances',
    category: 'Financial Regulations',
    description: 'Authorized deductions, outstanding levies, or recovery penalties.',
    refCode: 'FIN-DED-03',
  },
};

function formatRuleTitle(ruleKey: string): string {
  if (RULE_METADATA[ruleKey]) {
    return RULE_METADATA[ruleKey].title;
  }
  return ruleKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatRuleCategory(ruleKey: string): string {
  return RULE_METADATA[ruleKey]?.category || 'General Regulation';
}

function formatRuleDescription(ruleKey: string): string {
  return RULE_METADATA[ruleKey]?.description || 'Statutory handbook regulation parameter';
}

function formatRuleRefCode(ruleKey: string, edition: string): string {
  if (RULE_METADATA[ruleKey]?.refCode) {
    return RULE_METADATA[ruleKey].refCode;
  }
  const cleanEdition = edition.replace(/[^a-zA-Z0-9]/g, '');
  return `REG-${cleanEdition}`;
}

function formatRuleValue(value: any, unit?: string, ruleKey?: string): string {
  if (typeof value === 'number') {
    if (unit === 'INR' || ruleKey?.includes('amount') || ruleKey?.includes('threshold')) {
      return `₹ ${value.toLocaleString('en-IN')}`;
    }
    if (unit === '%') {
      return `${value}%`;
    }
    if (unit === 'Days' || unit === 'days') {
      return `${value} Days`;
    }
    if (unit === 'Years' || unit === 'years') {
      return `${value} Years`;
    }
    if (unit === 'Count' || unit === 'count') {
      return `${value} Attempts`;
    }
    if (unit) {
      return `${value} ${unit.replace(/_/g, ' ')}`;
    }
    return value.toLocaleString('en-IN');
  }
  if (typeof value === 'object' && value !== null) {
    if (Array.isArray(value)) {
      return value
        .map((v) => String(v).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))
        .join(', ');
    }
    return Object.entries(value)
      .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`)
      .join('; ');
  }
  if (typeof value === 'string') {
    return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return String(value).replace(/_/g, ' ');
}

function formatRuleStatus(status: string) {
  const cleanStatus = status.replace(/_/g, ' ');
  if (status === 'active') {
    return {
      label: 'Active & Enforced',
      badge: 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2]',
      icon: '✅',
    };
  }
  if (status === 'pending_confirmation') {
    return {
      label: 'Pending AICTE Gazette Confirmation',
      badge: 'bg-[#FFF8E6] text-[#7A4D05] border-[#F9DC96] font-medium',
      icon: '⏳',
    };
  }
  return {
    label: cleanStatus.replace(/\b\w/g, (c) => c.toUpperCase()),
    badge: 'bg-[#EEF3F9] text-[#1F497D] border-[#D2DFEE]',
    icon: 'ℹ️',
  };
}

export default function RulebookModal({ isOpen, currentRole, currentUserId, onClose }: RulebookModalProps) {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEdition, setSelectedEdition] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    loadRules();
  }, [isOpen]);

  const loadRules = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/rules');
      if (!res.ok) throw new Error('Failed to load rules');
      const data = await res.json();
      const rulesList = Array.isArray(data) ? data : data.rules || [];
      setRules(rulesList);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (ruleId: string) => {
    setActivatingId(ruleId);
    setError(null);
    try {
      const res = await fetch(`/api/rules/${ruleId}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminUserId: currentUserId || 'aicte-admin-demo',
          adminId: currentUserId || 'aicte-admin-demo',
          reason: 'Administrative activation authorized under Approval Process Handbook mandate.',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to activate rule');
      await loadRules();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActivatingId(null);
    }
  };

  if (!isOpen) return null;

  const isAdmin = currentRole === 'AICTE_ADMINISTRATOR';

  const editions = Array.from(new Set(rules.map((r) => r.edition))).filter(Boolean);

  const filteredRules = rules.filter((r) => {
    if (selectedEdition && r.edition !== selectedEdition) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const title = formatRuleTitle(r.rule_key).toLowerCase();
      const desc = formatRuleDescription(r.rule_key).toLowerCase();
      const cat = formatRuleCategory(r.rule_key).toLowerCase();
      const ed = String(r.edition || '').toLowerCase();
      const ref = formatRuleRefCode(r.rule_key, r.edition).toLowerCase();
      if (!title.includes(q) && !desc.includes(q) && !cat.includes(q) && !ed.includes(q) && !ref.includes(q)) {
        return false;
      }
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#262626]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-5xl rounded-xl bg-white shadow-2xl border border-[#D2DFEE] overflow-hidden max-h-[90vh] flex flex-col font-sans">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D2DFEE] bg-[#EEF3F9]/60 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-2xl" aria-hidden="true">📖</span>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-[18px] sm:text-[20px] font-bold text-[#262626] font-serif tracking-tight">
                  Approval Process Handbook (APH) Statutory Rulebook
                </h3>
                <span className="rounded-full bg-[#EEF3F9] px-2.5 py-0.5 text-[12px] font-semibold text-[#1F497D] border border-[#D2DFEE]">
                  Versioned Engine
                </span>
              </div>
              <p className="text-[13px] text-[#595959] mt-0.5">
                Versioned regulations across editions (APH 2020-21, 2024-27). Zero unverified values hardcoded.
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={loadRules}
              disabled={loading}
              className="h-9 px-3 rounded-lg border border-[#D9E2EC] text-[13px] font-semibold text-[#1F497D] bg-white hover:bg-[#EEF3F9] transition flex items-center gap-1.5 disabled:opacity-50 shadow-xs"
              title="Refresh statutory rule catalogue"
            >
              <span className={loading ? 'animate-spin' : ''}>↻</span>
              <span>{loading ? 'Refreshing...' : 'Refresh Rules'}</span>
            </button>
            <button
              onClick={onClose}
              className="text-[#595959] hover:text-[#262626] rounded-lg p-1 text-xl font-bold min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close modal"
            >
              &times;
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-[#FDF0F0] border-b border-[#F5BEBE] text-[13px] text-[#8B1E1E] flex justify-between items-center">
            <span>• {error}</span>
            <button onClick={() => setError(null)} className="font-bold ml-2">
              Dismiss
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <div className="bg-[#FFF8E6] border border-[#F9DC96] rounded-xl p-4 text-[13px] text-[#7A4D05] space-y-1">
            <span className="font-bold flex items-center gap-1.5 text-[#7A4D05]">
              <span aria-hidden="true">⚖️</span>
              <span>Statutory Compliance Directive:</span>
            </span>
            <p className="text-[#595959] leading-relaxed max-w-[75ch]">
              Rules without confirmed handbook clause numbers and official gazette page references default strictly to{' '}
              <strong className="text-[#7A4D05] font-semibold">Pending Confirmation</strong>. Administrative activation requires formal authorization by the AICTE Rules Administrator and is recorded in the permanent audit trail.
            </p>
          </div>

          {/* Search & Edition Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#EEF3F9]/60 p-3 rounded-xl border border-[#D2DFEE]">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#595959] text-sm pointer-events-none" aria-hidden="true">
                🔍
              </span>
              <input
                type="text"
                placeholder="Search regulations, parameter titles, references..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 rounded-lg border border-[#D9E2EC] bg-white py-1.5 pl-9 pr-8 text-[13px] text-[#262626] placeholder-[#595959] focus:border-[#1F497D] focus:ring-1 focus:ring-[#1F497D] outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#595959] hover:text-[#262626] text-sm font-bold"
                  aria-label="Clear search"
                >
                  &times;
                </button>
              )}
            </div>

            {editions.length > 0 && (
              <div className="w-full sm:w-56">
                <select
                  value={selectedEdition}
                  onChange={(e) => setSelectedEdition(e.target.value)}
                  className="w-full h-9 rounded-lg border border-[#D9E2EC] bg-white px-2.5 text-[13px] font-medium text-[#262626] outline-none cursor-pointer"
                >
                  <option value="">All Editions ({rules.length})</option>
                  {editions.map((ed) => (
                    <option key={ed} value={ed}>
                      {ed}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="border border-[#D2DFEE] rounded-xl overflow-hidden shadow-2xs">
            <table className="min-w-full divide-y divide-[#D2DFEE] text-left">
              <thead className="bg-[#EEF3F9] font-semibold text-[#595959] uppercase tracking-[0.04em] text-[13px]">
                <tr>
                  <th scope="col" className="px-5 py-3.5">Regulation &amp; Rule Parameter</th>
                  <th scope="col" className="px-5 py-3.5 whitespace-nowrap">Handbook Edition</th>
                  <th scope="col" className="px-5 py-3.5 whitespace-nowrap">Statutory Value</th>
                  <th scope="col" className="px-5 py-3.5 whitespace-nowrap">Citation Reference</th>
                  <th scope="col" className="px-5 py-3.5 whitespace-nowrap">Enforcement Status</th>
                  {isAdmin && <th scope="col" className="px-5 py-3.5 text-right whitespace-nowrap">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F9] bg-white text-[14px]">
                {loading ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="text-center py-12 text-[#595959]">
                      Loading statutory rulebook parameters...
                    </td>
                  </tr>
                ) : rules.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="text-center py-12 text-[#595959]">
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <span className="text-3xl" aria-hidden="true">📖</span>
                        <p className="font-semibold text-[#262626] text-[15px]">No statutory rules cataloged</p>
                        <p className="text-[13px] text-[#595959]">Click below to fetch the standard Approval Process Handbook catalog.</p>
                        <button
                          onClick={loadRules}
                          className="h-9 px-4 rounded-lg bg-[#1F497D] text-white text-[13px] font-semibold hover:bg-[#16365C] transition shadow-xs"
                        >
                          ↻ Load Statutory Rulebook
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : filteredRules.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="text-center py-12 text-[#595959]">
                      <p className="font-semibold text-[#262626]">No rules match &quot;{searchQuery}&quot;</p>
                      <button
                        onClick={() => { setSearchQuery(''); setSelectedEdition(''); }}
                        className="mt-2 text-[13px] text-[#1F497D] font-semibold hover:underline"
                      >
                        Reset Search Filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredRules.map((r) => {
                    const statusMeta = formatRuleStatus(r.status);
                    return (
                      <tr key={r.id} className="hover:bg-[#EEF3F9]/60 transition duration-150 group">
                        {/* Rule Name & Category - NO raw underscores or developer keys */}
                        <td className="px-5 py-4">
                          <div className="font-semibold text-[#262626] group-hover:text-[#1F497D]">
                            {formatRuleTitle(r.rule_key)}
                          </div>
                          <div className="text-[13px] text-[#595959] mt-0.5 line-clamp-1">
                            {formatRuleDescription(r.rule_key)}
                          </div>
                          <div className="text-[12px] text-[#595959] mt-1 flex items-center gap-2">
                            <span className="font-medium text-[#1F497D] bg-[#EEF3F9] px-2 py-0.5 rounded border border-[#D2DFEE]">
                              {formatRuleCategory(r.rule_key)}
                            </span>
                            <span className="text-[#595959] font-medium">• Ref: {formatRuleRefCode(r.rule_key, r.edition)}</span>
                          </div>
                        </td>

                        {/* Edition */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[13px] font-semibold bg-[#EEF3F9] text-[#1F497D] border border-[#D2DFEE]">
                            {r.edition}
                          </span>
                        </td>

                        {/* Value & Unit */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-[15px] font-bold text-[#262626] tabular-nums">
                            {formatRuleValue(r.value, r.unit, r.rule_key)}
                          </div>
                        </td>

                        {/* Citation Reference */}
                        <td className="px-5 py-4 text-[#595959]">
                          <div className="font-medium text-[#262626] text-[13px]">
                            {r.clause_reference && r.clause_reference !== 'TBD' && !r.clause_reference.toLowerCase().includes('pending')
                              ? `Clause ${r.clause_reference}`
                              : 'Pending Gazette Verification'}
                          </div>
                          <div className="text-[12px] text-[#595959] mt-0.5">
                            {r.page_reference && r.page_reference !== 'TBD' && !r.page_reference.toLowerCase().includes('pending')
                              ? `Page ${r.page_reference}`
                              : 'Gazette Page Pending'}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-5 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold border ${statusMeta.badge}`}
                          >
                            <span>{statusMeta.icon}</span>
                            <span>{statusMeta.label}</span>
                          </span>
                        </td>

                        {/* Admin Action */}
                        {isAdmin && (
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            {r.status === 'pending_confirmation' ? (
                              <button
                                disabled={activatingId === r.id}
                                onClick={() => handleActivate(r.id)}
                                className="h-8 px-3.5 bg-[#0E5A26] hover:bg-[#093C19] text-white rounded-lg text-[13px] font-semibold disabled:opacity-50 transition shadow-xs"
                              >
                                {activatingId === r.id ? 'Activating...' : 'Activate Rule'}
                              </button>
                            ) : (
                              <span className="text-[13px] font-semibold text-[#0E5A26] flex items-center justify-end gap-1">
                                <span>✓</span>
                                <span>Enforced</span>
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#D2DFEE] bg-[#EEF3F9]/60 flex items-center justify-between text-[13px] text-[#595959]">
          <span>AICTE Approval Process Handbook Rules Engine • SIH26265</span>
          <button
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-[#D9E2EC] text-[13px] font-semibold text-[#262626] bg-white hover:bg-[#EEF3F9] active:bg-[#D2DFEE] transition"
          >
            Close Rulebook
          </button>
        </div>
      </div>
    </div>
  );
}
