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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-5xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col font-sans">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-lg">
              📖
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900 tracking-tight">
                  Approval Process Handbook (APH) Statutory Rulebook
                </h3>
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                  Versioned Engine
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Versioned regulations across editions (APH 2020-21, 2024-27). Zero unverified values hardcoded.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1 text-xl font-bold"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border-b border-rose-200 text-xs text-rose-800 flex justify-between items-center">
            <span>• {error}</span>
            <button onClick={() => setError(null)} className="font-bold ml-2">
              Dismiss
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-1">
            <span className="font-bold flex items-center gap-1.5 text-amber-900">
              <span>⚖️</span>
              <span>Statutory Compliance Directive:</span>
            </span>
            <p className="text-slate-700 leading-relaxed text-[11px]">
              Rules without confirmed handbook clause numbers and official gazette page references default strictly to{' '}
              <strong className="text-amber-900 font-semibold">Pending Confirmation</strong>. Administrative activation requires formal authorization by the AICTE Rules Administrator and is recorded in the permanent audit trail.
            </p>
          </div>

          <div className="border border-slate-200/90 rounded-xl overflow-hidden shadow-2xs">
            <table className="min-w-full divide-y divide-slate-200/80 text-left text-xs">
              <thead className="bg-slate-100/80 font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                <tr>
                  <th scope="col" className="px-4 py-3">Regulation &amp; Rule Parameter</th>
                  <th scope="col" className="px-4 py-3">Handbook Edition</th>
                  <th scope="col" className="px-4 py-3">Statutory Value</th>
                  <th scope="col" className="px-4 py-3">Citation Reference</th>
                  <th scope="col" className="px-4 py-3">Enforcement Status</th>
                  {isAdmin && <th scope="col" className="px-4 py-3 text-right">Administrative Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="text-center py-10 text-slate-400">
                      Loading statutory rulebook parameters...
                    </td>
                  </tr>
                ) : rules.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="text-center py-10 text-slate-400">
                      No statutory rules cataloged.
                    </td>
                  </tr>
                ) : (
                  rules.map((r) => {
                    const statusMeta = formatRuleStatus(r.status);
                    return (
                      <tr key={r.id} className="hover:bg-sky-50/40 transition duration-150 group">
                        {/* Rule Name & Category */}
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-900 group-hover:text-[#09233B]">
                            {formatRuleTitle(r.rule_key)}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {formatRuleDescription(r.rule_key)}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-2">
                            <span className="font-medium text-slate-600 bg-slate-100 px-1.5 py-0.2 rounded">
                              {formatRuleCategory(r.rule_key)}
                            </span>
                            <span>• Key: {r.rule_key}</span>
                          </div>
                        </td>

                        {/* Edition */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                            {r.edition}
                          </span>
                        </td>

                        {/* Value & Unit */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="text-sm font-bold text-slate-900">
                            {formatRuleValue(r.value, r.unit, r.rule_key)}
                          </div>
                          {r.unit && (
                            <div className="text-[10px] text-slate-400 capitalize">
                              Unit: {r.unit}
                            </div>
                          )}
                        </td>

                        {/* Citation Reference */}
                        <td className="px-4 py-3.5 text-slate-600">
                          <div className="font-medium text-slate-700">
                            {r.clause_reference && r.clause_reference !== 'TBD'
                              ? `Clause ${r.clause_reference}`
                              : 'Clause Pending Gazette'}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {r.page_reference && r.page_reference !== 'TBD'
                              ? `Page ${r.page_reference}`
                              : 'Page Number Pending'}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] border ${statusMeta.badge}`}
                          >
                            <span>{statusMeta.icon}</span>
                            <span>{statusMeta.label}</span>
                          </span>
                        </td>

                        {/* Admin Action */}
                        {isAdmin && (
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            {r.status === 'pending_confirmation' ? (
                              <button
                                disabled={activatingId === r.id}
                                onClick={() => handleActivate(r.id)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-2xs disabled:opacity-50 transition"
                              >
                                {activatingId === r.id ? 'Activating...' : 'Activate Rule'}
                              </button>
                            ) : (
                              <span className="text-xs font-semibold text-emerald-700 flex items-center justify-end gap-1">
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
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>AICTE Approval Process Handbook Rules Engine • SIH26265</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 shadow-2xs transition"
          >
            Close Rulebook
          </button>
        </div>
      </div>
    </div>
  );
}
