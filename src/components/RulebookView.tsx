'use client';

import React, { useState, useEffect } from 'react';
import { UserRole } from '@/lib/types';

interface RulebookViewProps {
  currentRole: UserRole;
  currentUserId?: string;
  onOpenModal?: () => void;
}

export const RULE_METADATA: Record<string, { title: string; category: string; description: string; refCode: string }> = {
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

export function formatRuleTitle(ruleKey: string): string {
  if (RULE_METADATA[ruleKey]) {
    return RULE_METADATA[ruleKey].title;
  }
  return ruleKey
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatRuleCategory(ruleKey: string): string {
  return RULE_METADATA[ruleKey]?.category || 'General Regulation';
}

export function formatRuleDescription(ruleKey: string): string {
  return RULE_METADATA[ruleKey]?.description || 'Statutory handbook regulation parameter';
}

export function formatRuleRefCode(ruleKey: string, edition: string): string {
  if (RULE_METADATA[ruleKey]?.refCode) {
    return RULE_METADATA[ruleKey].refCode;
  }
  const cleanEdition = edition.replace(/[^a-zA-Z0-9]/g, '');
  return `REG-${cleanEdition}`;
}

export function formatRuleValue(value: any, unit?: string, ruleKey?: string): string {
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

export function formatRuleStatus(status: string) {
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

export default function RulebookView({ currentRole, currentUserId }: RulebookViewProps) {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEdition, setSelectedEdition] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  useEffect(() => {
    loadRules();
  }, []);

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

  const isAdmin = currentRole === 'AICTE_ADMINISTRATOR';

  const editions = Array.from(new Set(rules.map((r) => r.edition))).filter(Boolean);
  const categories = Array.from(new Set(rules.map((r) => formatRuleCategory(r.rule_key)))).filter(Boolean);

  const filteredRules = rules.filter((r) => {
    if (selectedEdition && r.edition !== selectedEdition) return false;
    if (selectedCategory && formatRuleCategory(r.rule_key) !== selectedCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const title = formatRuleTitle(r.rule_key).toLowerCase();
      const desc = formatRuleDescription(r.rule_key).toLowerCase();
      const cat = formatRuleCategory(r.rule_key).toLowerCase();
      const ed = String(r.edition || '').toLowerCase();
      const ref = formatRuleRefCode(r.rule_key, r.edition).toLowerCase();
      const clause = String(r.clause_reference || '').toLowerCase();
      const page = String(r.page_reference || '').toLowerCase();
      if (
        !title.includes(q) &&
        !desc.includes(q) &&
        !cat.includes(q) &&
        !ed.includes(q) &&
        !ref.includes(q) &&
        !clause.includes(q) &&
        !page.includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const activeCount = rules.filter((r) => r.status === 'active').length;
  const pendingCount = rules.filter((r) => r.status === 'pending_confirmation').length;

  return (
    <div className="space-y-6 w-full">
      {/* Page Header */}
      <div className="rounded-xl border border-[#D2DFEE] bg-white p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-[22px] sm:text-[24px] font-bold text-[#262626] font-serif tracking-tight">
              Approval Process Handbook (APH) Statutory Regulations &amp; Rule Engine
            </h2>
            <span className="rounded-full bg-[#EEF3F9] px-3 py-0.5 text-[12px] font-semibold text-[#1F497D] border border-[#D2DFEE]">
              Versioned Engine
            </span>
          </div>
          <p className="text-[14px] text-[#595959] mt-1.5 max-w-[85ch] leading-relaxed">
            Statutory governance parameters cataloged directly from official AICTE Approval Process Handbooks.
            Zero arbitrary values or unverified penalties are enforced without explicit administrative confirmation.
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0">
          <button
            onClick={loadRules}
            disabled={loading}
            className="h-10 px-4 rounded-lg border border-[#D9E2EC] text-[13px] font-semibold text-[#1F497D] bg-white hover:bg-[#EEF3F9] transition flex items-center gap-2 shadow-xs disabled:opacity-50"
            title="Refresh statutory rules catalog from database"
          >
            <span className={loading ? 'animate-spin' : ''} aria-hidden="true">↻</span>
            <span>{loading ? 'Refreshing...' : 'Refresh Rulebook'}</span>
          </button>
        </div>
      </div>

      {/* Compliance Directive Banner */}
      <div className="rounded-xl border border-[#F9DC96] bg-[#FFF8E6] p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 font-bold text-[#7A4D05] text-[15px]">
            <span aria-hidden="true">⚖️</span>
            <span>Statutory Compliance Directive (APH Enforcement Framework)</span>
          </div>
          <p className="text-[13px] text-[#595959] max-w-[90ch] leading-relaxed">
            Rules without confirmed handbook clause numbers and official gazette page references default strictly to{' '}
            <strong className="text-[#7A4D05] font-semibold">Pending AICTE Gazette Confirmation</strong>.
            Administrative activation requires formal authorization by the AICTE Rules Administrator and is permanently recorded in the append-only audit trail.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="px-3 py-1 rounded-full text-[12px] font-bold bg-[#EAF7EE] text-[#0E5A26] border border-[#B6E2C2]">
            {activeCount} Active &amp; Enforced
          </span>
          <span className="px-3 py-1 rounded-full text-[12px] font-bold bg-[#FFF8E6] text-[#7A4D05] border border-[#F9DC96]">
            {pendingCount} Pending Confirmation
          </span>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#FDF0F0] border border-[#F5BEBE] text-[14px] text-[#8B1E1E] flex items-center justify-between">
          <span className="font-medium">• Error loading rulebook: {error}</span>
          <button onClick={() => setError(null)} className="font-bold ml-2 text-base" aria-label="Dismiss">
            &times;
          </button>
        </div>
      )}

      {/* Interactive Search, Edition & Category Filter Bar */}
      <div className="rounded-xl border border-[#D2DFEE] bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Main Search Input */}
          <div className="relative flex-1">
            <label htmlFor="rule-search" className="sr-only">Search statutory regulations</label>
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#595959] text-sm pointer-events-none" aria-hidden="true">
              🔍
            </span>
            <input
              id="rule-search"
              type="text"
              placeholder="Search by regulation title, category, reference code, or official clause..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D9E2EC] bg-white py-2 pl-10 pr-9 text-[14px] text-[#262626] placeholder-[#595959] focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 outline-none transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595959] hover:text-[#262626] text-base font-bold p-1"
                aria-label="Clear search"
              >
                &times;
              </button>
            )}
          </div>

          {/* Handbook Edition Selector */}
          <div className="w-full lg:w-72">
            <label htmlFor="edition-select" className="sr-only">Filter by Handbook Edition</label>
            <select
              id="edition-select"
              value={selectedEdition}
              onChange={(e) => setSelectedEdition(e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D9E2EC] bg-white px-3 text-[14px] font-medium text-[#262626] focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 outline-none cursor-pointer"
            >
              <option value="">All Handbook Editions ({rules.length})</option>
              {editions.map((ed) => (
                <option key={ed} value={ed}>
                  {ed}
                </option>
              ))}
            </select>
          </div>

          {(searchQuery || selectedEdition || selectedCategory) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedEdition('');
                setSelectedCategory('');
              }}
              className="h-11 px-3 text-[13px] text-[#8B1E1E] hover:text-[#500F0F] font-semibold rounded-lg hover:bg-[#FDF0F0] transition shrink-0"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#EEF3F9]">
          <span className="text-[12px] font-semibold text-[#595959] uppercase tracking-[0.04em] mr-1">
            Category Filter:
          </span>
          <button
            onClick={() => setSelectedCategory('')}
            className={`px-2.5 py-1 rounded-full text-[12px] font-semibold transition ${
              selectedCategory === ''
                ? 'bg-[#1F497D] text-white shadow-xs'
                : 'bg-[#EEF3F9] text-[#1F497D] hover:bg-[#D2DFEE]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(selectedCategory === cat ? '' : cat)}
              className={`px-2.5 py-1 rounded-full text-[12px] font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-[#1F497D] text-white shadow-xs'
                  : 'bg-[#EEF3F9] text-[#595959] hover:bg-[#D2DFEE] hover:text-[#262626]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Full-Page Dynamic Statutory Rules Data Grid */}
      <div className="rounded-xl border border-[#D2DFEE] bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#D2DFEE] text-left">
            <thead className="bg-[#EEF3F9] sticky top-0 z-10 text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em] border-b border-[#D2DFEE]">
              <tr>
                <th scope="col" className="px-6 py-4 min-w-[320px]">
                  Regulation &amp; Statutory Parameter
                </th>
                <th scope="col" className="px-6 py-4 whitespace-nowrap min-w-[140px]">
                  Handbook Edition
                </th>
                <th scope="col" className="px-6 py-4 whitespace-nowrap min-w-[140px]">
                  Statutory Value
                </th>
                <th scope="col" className="px-6 py-4 min-w-[200px]">
                  Official Citation
                </th>
                <th scope="col" className="px-6 py-4 whitespace-nowrap min-w-[180px]">
                  Enforcement Status
                </th>
                {isAdmin && (
                  <th scope="col" className="px-6 py-4 text-right whitespace-nowrap min-w-[140px]">
                    Admin Action
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9] bg-white text-[14px] text-[#262626]">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center py-16 text-[#595959]">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="h-7 w-7 border-2 border-[#1F497D]/30 border-t-[#1F497D] rounded-full animate-spin" />
                      <span className="text-[14px] font-medium text-[#595959]">
                        Retrieving versioned Approval Process Handbook regulations...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center py-16 text-[#595959]">
                    <div className="max-w-md mx-auto space-y-3 text-center">
                      <span className="text-3xl block" aria-hidden="true">📖</span>
                      <p className="text-[16px] font-semibold text-[#262626]">No statutory rules cataloged</p>
                      <p className="text-[14px] text-[#595959]">
                        Click below to fetch the standard Approval Process Handbook catalog from the database.
                      </p>
                      <button
                        onClick={loadRules}
                        className="h-10 px-4 rounded-lg bg-[#1F497D] text-white text-[13px] font-semibold hover:bg-[#16365C] transition shadow-xs"
                      >
                        ↻ Load Statutory Rulebook
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredRules.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 6 : 5} className="text-center py-16 text-[#595959]">
                    <p className="text-[15px] font-semibold text-[#262626]">
                      No statutory regulations match your filter criteria.
                    </p>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedEdition('');
                        setSelectedCategory('');
                      }}
                      className="mt-3 text-[13px] text-[#1F497D] font-semibold hover:underline"
                    >
                      Clear search and category filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredRules.map((r) => {
                  const statusMeta = formatRuleStatus(r.status);
                  return (
                    <tr key={r.id} className="hover:bg-[#EEF3F9]/60 transition duration-150 group">
                      {/* Regulation Title, Category & Description */}
                      <td className="px-6 py-4">
                        <div className="font-semibold text-[#262626] text-[15px] group-hover:text-[#1F497D] leading-snug">
                          {formatRuleTitle(r.rule_key)}
                        </div>
                        <div className="text-[13px] text-[#595959] mt-1 leading-relaxed">
                          {formatRuleDescription(r.rule_key)}
                        </div>
                        <div className="text-[12px] text-[#595959] mt-2 flex flex-wrap items-center gap-2">
                          <span className="font-medium text-[#1F497D] bg-[#EEF3F9] px-2.5 py-0.5 rounded border border-[#D2DFEE]">
                            {formatRuleCategory(r.rule_key)}
                          </span>
                          <span className="text-[#595959] font-medium">• Ref: {formatRuleRefCode(r.rule_key, r.edition)}</span>
                        </div>
                      </td>

                      {/* Handbook Edition */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-[13px] font-semibold bg-[#EEF3F9] text-[#1F497D] border border-[#D2DFEE]">
                          {r.edition}
                        </span>
                      </td>

                      {/* Statutory Value */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-[16px] font-bold text-[#262626] tabular-nums">
                          {formatRuleValue(r.value, r.unit, r.rule_key)}
                        </div>
                        {r.scope && (
                          <div className="text-[11px] text-[#595959] uppercase tracking-wider mt-0.5 font-medium">
                            Scope: {r.scope}
                          </div>
                        )}
                      </td>

                      {/* Citation Reference */}
                      <td className="px-6 py-4 text-[#595959]">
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

                      {/* Enforcement Status Badge */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold border ${statusMeta.badge}`}
                        >
                          <span>{statusMeta.icon}</span>
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>

                      {/* Admin Action */}
                      {isAdmin && (
                        <td className="px-6 py-4 text-right whitespace-nowrap">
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

        {/* Footer Summary Bar */}
        <div className="px-6 py-4 border-t border-[#D2DFEE] bg-[#EEF3F9]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[13px] text-[#595959]">
          <span>
            Showing {filteredRules.length} of {rules.length} versioned statutory handbook parameters
          </span>
          <span className="font-medium text-[#1F497D]">
            All India Council for Technical Education • Statutory Engine
          </span>
        </div>
      </div>
    </div>
  );
}

