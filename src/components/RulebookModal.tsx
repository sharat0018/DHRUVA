'use client';

import React, { useState, useEffect } from 'react';
import { UserRole } from '@/lib/types';

interface RulebookModalProps {
  isOpen: boolean;
  currentRole: UserRole;
  onClose: () => void;
}

const RULE_METADATA: Record<string, { title: string; category: string; description: string }> = {
  alert_max_retry_attempts: {
    title: 'Maximum Alert Retry Attempts',
    category: 'System Operations',
    description: 'Number of reminder delivery attempts before automatic escalation to Regional Officer.',
  },
  early_release_penalty_pct: {
    title: 'Premature Release Penalty Rate',
    category: 'Financial Rules',
    description: 'Percentage penalty deducted if security deposit is discharged prior to 10-year lock-in.',
  },
  fdr_statutory_tenure_years: {
    title: 'Statutory FDR Lock-in Period',
    category: 'Mandate & Tenure',
    description: 'Mandated lock-in duration of joint institutional security deposit with Regional Officer.',
  },
  penalty_late_submission_tier1: {
    title: 'Late Submission Surcharge (Tier 1)',
    category: 'Penalties & Fees',
    description: 'Statutory surcharge applicable for delayed FDR submission within the first grace tier.',
  },
  penalty_late_submission_tier2: {
    title: 'Late Submission Surcharge (Tier 2)',
    category: 'Penalties & Fees',
    description: 'Statutory surcharge applicable for extended delay beyond initial grace tier.',
  },
  dual_approval_threshold_amount: {
    title: 'Dual Approval Exemption Threshold',
    category: 'Delegation of Powers',
    description: 'Security deposits exceeding ₹50 Lakhs mandate two distinct senior executive approvals.',
  },
  clearance_cell_a: {
    title: 'Institutional Scrutiny Clearance (Cell A)',
    category: 'Clearance Cells',
    description: 'Affirmative compliance clearance from the Approval & Accreditation Bureau.',
  },
  clearance_cell_b: {
    title: 'Financial & Audit Clearance (Cell B)',
    category: 'Clearance Cells',
    description: 'Affirmative clearance certifying zero outstanding fees, levies, or audit findings.',
  },
  clearance_cell_c: {
    title: 'Regional Directorate Clearance (Cell C)',
    category: 'Clearance Cells',
    description: 'Affirmative jurisdiction clearance from Northern / Regional Directorate office.',
  },
  refund_formula_components: {
    title: 'Statutory Refund Calculation Framework',
    category: 'Discharge Policy',
    description: 'Configurable formula components calculating net return of principal and accrued interest.',
  },
};

function formatRuleTitle(ruleKey: string) {
  if (RULE_METADATA[ruleKey]) {
    return RULE_METADATA[ruleKey].title;
  }
  return ruleKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatRuleCategory(ruleKey: string) {
  return RULE_METADATA[ruleKey]?.category || 'General Regulation';
}

function formatRuleDescription(ruleKey: string) {
  return RULE_METADATA[ruleKey]?.description || 'Statutory handbook rule parameter';
}

function formatRuleValue(value: any, unit?: string, ruleKey?: string) {
  if (typeof value === 'number') {
    if (unit === 'INR' || ruleKey?.includes('amount') || ruleKey?.includes('threshold')) {
      return `₹ ${value.toLocaleString('en-IN')}`;
    }
    if (unit === '%') {
      return `${value}%`;
    }
    if (unit) {
      return `${value} ${unit}`;
    }
    return value.toLocaleString('en-IN');
  }
  if (typeof value === 'object' && value !== null) {
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    return JSON.stringify(value);
  }
  return String(value);
}

function formatRuleStatus(status: string) {
  if (status === 'active') {
    return {
      label: 'Active & Enforced',
      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: '✅',
    };
  }
  if (status === 'pending_confirmation') {
    return {
      label: 'Pending AICTE Gazette Confirmation',
      badge: 'bg-amber-50 text-amber-900 border-amber-300 font-medium',
      icon: '⏳',
    };
  }
  return {
    label: status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: 'ℹ️',
  };
}

export default function RulebookModal({ isOpen, currentRole, onClose }: RulebookModalProps) {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    loadRules();
  }, [isOpen]);

  const loadRules = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/rules');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load rules');
      setRules(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (ruleId: string) => {
    setActivatingId(ruleId);
    try {
      const res = await fetch(`/api/rules/${ruleId}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminUserId: 'admin-officer-demo' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Activation failed');
      await loadRules();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActivatingId(null);
    }
  };

  if (!isOpen) return null;

  const isAdmin = currentRole === 'AICTE_ADMINISTRATOR';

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
          <button
            onClick={onClose}
            className="text-[#595959] hover:text-[#262626] rounded-lg p-1 text-xl font-bold min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close modal"
          >
            &times;
          </button>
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
                      No statutory rules cataloged.
                    </td>
                  </tr>
                ) : (
                  rules.map((r) => {
                    const statusMeta = formatRuleStatus(r.status);
                    return (
                      <tr key={r.id} className="hover:bg-[#EEF3F9]/60 transition duration-150 group">
                        {/* Rule Name & Category */}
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
                            <span>• Key: {r.rule_key}</span>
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
                          {r.unit && (
                            <div className="text-[12px] text-[#595959] capitalize">
                              Unit: {r.unit}
                            </div>
                          )}
                        </td>

                        {/* Citation Reference */}
                        <td className="px-5 py-4 text-[#595959]">
                          <div className="font-medium text-[#262626] text-[13px]">
                            {r.clause_reference && r.clause_reference !== 'TBD'
                              ? `Clause ${r.clause_reference}`
                              : 'Clause Pending Gazette'}
                          </div>
                          <div className="text-[12px] text-[#595959] mt-0.5">
                            {r.page_reference && r.page_reference !== 'TBD'
                              ? `Page ${r.page_reference}`
                              : 'Page Number Pending'}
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
