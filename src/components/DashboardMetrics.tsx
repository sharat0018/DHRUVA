'use client';

import React from 'react';
import { UserRole } from '@/lib/types';
import { DashboardCounts, ActionDueItem } from '@/lib/dashboard-service';
import StateBadge from './StateBadge';
import { PortalSection } from './Sidebar';

interface DashboardMetricsProps {
  currentRole: UserRole;
  counts: DashboardCounts | null;
  actionsDue: ActionDueItem[];
  onSelectDeposit: (depositId: string) => void;
  onOpenNewDepositModal: () => void;
  onOpenRulebookModal: () => void;
  onRunDailyCheck: () => void;
  isCheckingAlerts: boolean;
  onSelectSection?: (section: PortalSection) => void;
  onExportCSV?: () => void;
}

const ROLE_MANDATE_CONFIG: Record<
  UserRole,
  {
    icon: string;
    roleName: string;
    jurisdictionLabel: string;
    mandateSummary: string;
    bannerBg: string;
    borderColor: string;
    badgeStyle: string;
    statPills: (counts: DashboardCounts) => { label: string; value: string | number; color: string }[];
  }
> = {
  INSTITUTION_USER: {
    icon: '🎓',
    roleName: 'Technical Institution Authorized Compliance Desk',
    jurisdictionLabel: 'Apex Institute of Technology, New Delhi (Code: 1-1002345671)',
    mandateSummary:
      'Statutory obligation under APH 2024-27 (Clause 4.2): Maintain authentic, non-encumbered Fixed Deposit Receipts in joint name with AICTE. Upload verified bank receipts, monitor lock-in maturity windows, and clear flagged discrepancy notes with the Regional Office.',
    bannerBg: 'bg-[#EDF5FD]',
    borderColor: 'border-[#BBD8F6]',
    badgeStyle: 'bg-[#1F497D] text-white',
    statPills: (c) => [
      { label: 'Active Lock-in', value: c.active, color: 'text-[#0E5A26] bg-[#EAF7EE] border-[#B6E2C2]' },
      { label: 'Action Alerts Due', value: c.expiring + c.matured, color: 'text-[#7A4D05] bg-[#FFF8E6] border-[#F9DC96]' },
      { label: 'Pending Rectification', value: c.discrepancy, color: 'text-[#8B1E1E] bg-[#FDF0F0] border-[#F5BEBE]' },
    ],
  },
  REGIONAL_OFFICER: {
    icon: '🏛️',
    roleName: 'Regional Office Scrutiny Directorate (Northern Region)',
    jurisdictionLabel: 'AICTE Northern Regional Office (Multi-State Jurisdiction)',
    mandateSummary:
      'Statutory authority under AICTE Regulations: First-line administrative scrutiny of all technical institutions within the Northern Region. Scrutinize flagged discrepancy findings, verify compliance documentation, and record formal institutional NOC clearances for release requests.',
    bannerBg: 'bg-[#FFF8E6]',
    borderColor: 'border-[#F9DC96]',
    badgeStyle: 'bg-[#E87A2E] text-white',
    statPills: (c) => [
      { label: 'Flagged Discrepancies', value: c.discrepancy, color: 'text-[#8B1E1E] bg-[#FDF0F0] border-[#F5BEBE]' },
      { label: 'Awaiting Clearances', value: c.releaseRequested, color: 'text-[#472288] bg-[#F2EDFD] border-[#D3C4F8]' },
      { label: 'Council Total Scrutinized', value: c.total, color: 'text-[#1F497D] bg-[#EEF3F9] border-[#D2DFEE]' },
    ],
  },
  VERIFICATION_OFFICER: {
    icon: '🔍',
    roleName: 'Statutory Banking Verification Directorate',
    jurisdictionLabel: 'Central Banking Verification Cell, AICTE HQ',
    mandateSummary:
      'Statutory authority: Independent genuineness verification of all furnished FDR instruments directly with issuing public and scheduled commercial banks. Prevent forged instruments, certify bank confirmation numbers, and flag any discrepancy for Regional Officer scrutiny.',
    bannerBg: 'bg-[#EAF7EE]',
    borderColor: 'border-[#B6E2C2]',
    badgeStyle: 'bg-[#0E7490] text-white',
    statPills: (c) => [
      { label: 'Furnished Awaiting Verification', value: c.pendingVerification, color: 'text-[#0E7490] bg-[#E0F2FE] border-[#BAE6FD]' },
      { label: 'Discrepancies Flagged', value: c.discrepancy, color: 'text-[#8B1E1E] bg-[#FDF0F0] border-[#F5BEBE]' },
      { label: 'Active Council FDRs', value: c.active, color: 'text-[#0E5A26] bg-[#EAF7EE] border-[#B6E2C2]' },
    ],
  },
  RELEASE_APPROVER: {
    icon: '✍️',
    roleName: 'Council Financial Release Directorate (Dual Approval Authority)',
    jurisdictionLabel: 'AICTE Headquarters Financial Directorate (>₹50L Authority)',
    mandateSummary:
      'Statutory authority under APH Chapter VII: High-value dual-approval sign-off on cleared FDR release requests exceeding ₹50 Lakhs. Permanently freeze refund quotes, enforce early encashment penalty deductions, and execute final legal discharge of council deposits.',
    bannerBg: 'bg-[#F2EDFD]',
    borderColor: 'border-[#D3C4F8]',
    badgeStyle: 'bg-[#6B46C1] text-white',
    statPills: (c) => [
      { label: 'Cleared for Dual-Approval', value: c.cleared, color: 'text-[#472288] bg-[#F2EDFD] border-[#D3C4F8]' },
      { label: 'Approved Awaiting Discharge', value: c.approved, color: 'text-[#0E5A26] bg-[#EAF7EE] border-[#B6E2C2]' },
      { label: 'Total Released', value: c.released, color: 'text-[#1F497D] bg-[#EEF3F9] border-[#D2DFEE]' },
    ],
  },
  AICTE_ADMINISTRATOR: {
    icon: '⚙️',
    roleName: 'AICTE Headquarters Policy & Rulebook Administration',
    jurisdictionLabel: 'AICTE Central Headquarters, Nelson Mandela Marg, New Delhi',
    mandateSummary:
      'Central Council Governance: Full oversight of the Approval Process Handbook rules engine, parameter editions (2020-21 vs 2024-27), and system-wide operational thresholds. Authorize pending rule clauses into formal enforcement and monitor automated compliance crons.',
    bannerBg: 'bg-[#FDF0F0]',
    borderColor: 'border-[#F5BEBE]',
    badgeStyle: 'bg-[#C53030] text-white',
    statPills: (c) => [
      { label: 'Total Regulated FDRs', value: c.total, color: 'text-[#1F497D] bg-[#EEF3F9] border-[#D2DFEE]' },
      { label: 'Active Tenures', value: c.active, color: 'text-[#0E5A26] bg-[#EAF7EE] border-[#B6E2C2]' },
      { label: 'Daily Cron Monitored', value: c.expiring + c.matured, color: 'text-[#7A4D05] bg-[#FFF8E6] border-[#F9DC96]' },
    ],
  },
  AUDITOR: {
    icon: '⚖️',
    roleName: 'CAG Statutory Audit & Oversight Directorate',
    jurisdictionLabel: 'Comptroller & Auditor General Empanelled Wing (Independent)',
    mandateSummary:
      'Independent Statutory Audit Oversight: Strict read-only nationwide inspection across all affiliated technical institutions. Verify cryptographic SHA-256 document fingerprints, inspect immutable PostgreSQL audit trails, and export certified reconciliation datasets.',
    bannerBg: 'bg-[#FFFDF5]',
    borderColor: 'border-[#F9DC96]',
    badgeStyle: 'bg-[#D97706] text-white',
    statPills: (c) => [
      { label: 'Cross-Council FDRs', value: c.total, color: 'text-[#1F497D] bg-[#EEF3F9] border-[#D2DFEE]' },
      { label: 'Matured Portfolio', value: c.matured, color: 'text-[#124B88] bg-[#EDF5FD] border-[#BBD8F6]' },
      { label: 'Discrepancy Integrity', value: `${c.discrepancy} Logged`, color: 'text-[#8B1E1E] bg-[#FDF0F0] border-[#F5BEBE]' },
    ],
  },
};

export default function DashboardMetrics({
  currentRole,
  counts,
  actionsDue,
  onSelectDeposit,
  onOpenNewDepositModal,
  onOpenRulebookModal,
  onRunDailyCheck,
  isCheckingAlerts,
  onSelectSection,
  onExportCSV,
}: DashboardMetricsProps) {
  if (!counts) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-28 bg-[#EEF3F9] rounded-xl border border-[#D2DFEE]"></div>
        ))}
      </div>
    );
  }

  const roleMeta = ROLE_MANDATE_CONFIG[currentRole] || ROLE_MANDATE_CONFIG.AUDITOR;
  const statPills = roleMeta.statPills(counts);

  return (
    <div className="space-y-6">
      {/* 1. Official Role Operational Mandate Banner */}
      <div className={`rounded-xl border ${roleMeta.borderColor} ${roleMeta.bannerBg} p-5 shadow-xs transition-all duration-200`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xl" aria-hidden="true">{roleMeta.icon}</span>
              <span className={`text-[12px] font-bold px-2.5 py-0.5 rounded-full ${roleMeta.badgeStyle}`}>
                {roleMeta.roleName}
              </span>
              <span className="text-[12px] text-[#595959] font-medium border-l border-[#D2DFEE] pl-2">
                Jurisdiction: <span className="font-semibold text-[#262626]">{roleMeta.jurisdictionLabel}</span>
              </span>
            </div>
            <p className="text-[13px] text-[#262626]/80 leading-relaxed max-w-[120ch]">
              {roleMeta.mandateSummary}
            </p>
          </div>

          {/* Quick Status Focus Pills */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {statPills.map((pill, idx) => (
              <div
                key={idx}
                className={`flex flex-col px-3 py-1.5 rounded-lg border text-center ${pill.color} shadow-2xs`}
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider">{pill.label}</span>
                <span className="text-[18px] font-bold tabular-nums leading-tight">{pill.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. 6 Key Statutory Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Registry */}
        <div className="rounded-xl border border-[#D2DFEE] bg-white p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#595959]">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em]">Total Deposits</span>
            <span className="text-base" aria-hidden="true">📋</span>
          </div>
          <p className="my-2 text-[28px] font-bold text-[#262626] tabular-nums leading-none">{counts.total}</p>
          <div className="text-[13px] text-[#595959] flex items-center justify-between pt-2 border-t border-[#EEF3F9] tabular-nums">
            <span>Demanded: {counts.demanded}</span>
            <span>Furnished: {counts.pendingVerification}</span>
          </div>
        </div>

        {/* Active Lock-in */}
        <div className="rounded-xl border border-[#B6E2C2] bg-[#EAF7EE] p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#0E5A26]">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em]">Active Lock-in</span>
            <span className="text-base" aria-hidden="true">🔒</span>
          </div>
          <p className="my-2 text-[28px] font-bold text-[#0E5A26] tabular-nums leading-none">{counts.active}</p>
          <div className="text-[13px] text-[#0E5A26] font-medium pt-2 border-t border-[#B6E2C2]/60">
            10-Year Statutory Period
          </div>
        </div>

        {/* Expiring (<60d) */}
        <div className="rounded-xl border border-[#F9DC96] bg-[#FFF8E6] p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#7A4D05]">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em]">Expiring (&lt;60d)</span>
            <span className="text-base" aria-hidden="true">⏳</span>
          </div>
          <p className="my-2 text-[28px] font-bold text-[#7A4D05] tabular-nums leading-none">{counts.expiring}</p>
          <div className="text-[13px] text-[#7A4D05] font-medium pt-2 border-t border-[#F9DC96]/60">
            Automated Alerts Active
          </div>
        </div>

        {/* Matured */}
        <div className="rounded-xl border border-[#BBD8F6] bg-[#EDF5FD] p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#124B88]">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em]">Matured</span>
            <span className="text-base" aria-hidden="true">📅</span>
          </div>
          <p className="my-2 text-[28px] font-bold text-[#124B88] tabular-nums leading-none">{counts.matured}</p>
          <div className="text-[13px] text-[#124B88] font-medium pt-2 border-t border-[#BBD8F6]/60">
            Eligible for Release/Renewal
          </div>
        </div>

        {/* Release Stage */}
        <div className="rounded-xl border border-[#D3C4F8] bg-[#F2EDFD] p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#472288]">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em]">Release Stage</span>
            <span className="text-base" aria-hidden="true">✍️</span>
          </div>
          <p className="my-2 text-[28px] font-bold text-[#472288] tabular-nums leading-none">
            {counts.releaseRequested + counts.cleared + counts.approved}
          </p>
          <div className="text-[13px] text-[#472288] flex justify-between pt-2 border-t border-[#D3C4F8]/60 tabular-nums">
            <span>Req: {counts.releaseRequested}</span>
            <span>Clr: {counts.cleared}</span>
            <span>App: {counts.approved}</span>
          </div>
        </div>

        {/* Discrepancies */}
        <div className="rounded-xl border border-[#F5BEBE] bg-[#FDF0F0] p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#8B1E1E]">
            <span className="text-[13px] font-semibold uppercase tracking-[0.04em]">Discrepancies</span>
            <span className="text-base" aria-hidden="true">⚠️</span>
          </div>
          <p className="my-2 text-[28px] font-bold text-[#8B1E1E] tabular-nums leading-none">{counts.discrepancy}</p>
          <div className="text-[13px] text-[#8B1E1E] font-medium pt-2 border-t border-[#F5BEBE]/60">
            Requires Scrutiny Action
          </div>
        </div>
      </div>

      {/* 3. Main Grid: Priority Scrutiny Queue & Role Governance Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scrutiny Queue Panel */}
        <div className="lg:col-span-2 rounded-xl border border-[#D2DFEE] bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EEF3F9]">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-[16px] font-semibold text-[#262626]">
                    Priority Scrutiny &amp; Action Due Queue
                  </h3>
                  <span className="rounded-full bg-[#FDF0F0] px-2.5 py-0.5 text-[12px] font-bold text-[#8B1E1E] border border-[#F5BEBE]">
                    {actionsDue.length} Items
                  </span>
                </div>
                <p className="text-[14px] text-[#595959] mt-1 leading-normal">
                  Statutory obligations assigned to: <span className="font-semibold text-[#1F497D]">{roleMeta.roleName}</span>
                </p>
              </div>

              <button
                onClick={onRunDailyCheck}
                disabled={isCheckingAlerts}
                className="h-10 inline-flex items-center space-x-2 px-3.5 border border-[#D9E2EC] text-[13px] font-semibold rounded-lg text-[#1F497D] bg-white hover:bg-[#EEF3F9] active:bg-[#D2DFEE] transition disabled:opacity-50 shrink-0"
                title="Evaluates 60d, 30d, 7d statutory alert windows and processes maturation"
              >
                <span aria-hidden="true">⚡</span>
                <span>{isCheckingAlerts ? 'Evaluating...' : 'Trigger Daily Check'}</span>
              </button>
            </div>

            <div className="mt-4 divide-y divide-[#EEF3F9] max-h-80 overflow-y-auto pr-1">
              {actionsDue.length === 0 ? (
                <div className="text-center py-12">
                  <span className="text-3xl block" aria-hidden="true">✅</span>
                  <p className="text-[16px] font-semibold text-[#262626] mt-2">All Statutory Obligations Current</p>
                  <p className="text-[14px] text-[#595959] mt-1 max-w-[50ch] mx-auto">
                    No pending scrutinies or urgent actions currently awaiting processing for this designation.
                  </p>
                </div>
              ) : (
                actionsDue.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onSelectDeposit(item.depositId)}
                    className="py-3.5 px-3 flex items-center justify-between hover:bg-[#EEF3F9]/70 cursor-pointer rounded-lg transition duration-150 group"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-[13px] font-semibold text-[#1F497D] bg-[#EEF3F9] px-2.5 py-0.5 rounded border border-[#D2DFEE] tracking-wide tabular-nums">
                          {item.referenceNumber}
                        </span>
                        <StateBadge state={item.currentState} />
                        <span
                          className={`text-[12px] px-2 py-0.5 rounded-full font-bold ${
                            item.urgency === 'HIGH'
                              ? 'bg-[#FDF0F0] text-[#8B1E1E] border border-[#F5BEBE]'
                              : 'bg-[#EEF3F9] text-[#1F497D] border border-[#D2DFEE]'
                          }`}
                        >
                          {item.urgency}
                        </span>
                      </div>
                      <p className="text-[15px] font-medium text-[#262626]">{item.actionTitle}</p>
                      <p className="text-[13px] text-[#595959]">{item.institutionName}</p>
                    </div>

                    <div className="pl-3 shrink-0">
                      <button
                        className="h-8 px-3.5 text-[13px] font-semibold rounded-lg bg-[#1F497D] text-white hover:bg-[#16365C] transition shadow-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDeposit(item.depositId);
                        }}
                      >
                        Process &rarr;
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Role Operational Governance Card */}
        <div className="rounded-xl border border-[#D2DFEE] bg-white p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div className="border-b border-[#EEF3F9] pb-3">
            <h3 className="text-[16px] font-semibold text-[#262626]">
              Statutory Governance Engine
            </h3>
            <p className="text-[14px] text-[#595959] mt-0.5">
              Approval Process Handbook (APH) Framework
            </p>
          </div>

          <div className="space-y-3">
            {/* Button 1 tailored by role */}
            {currentRole === 'INSTITUTION_USER' && (
              <button
                onClick={onOpenNewDepositModal}
                className="w-full text-left p-4 rounded-lg border border-[#D2DFEE] bg-[#EEF3F9]/40 hover:bg-[#EEF3F9] transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#262626] group-hover:text-[#1F497D]">
                    Submit New FDR Instrument
                  </span>
                  <span className="text-base text-[#1F497D] font-bold" aria-hidden="true">&plus;</span>
                </div>
                <p className="text-[13px] text-[#595959] mt-1 leading-relaxed">
                  Furnish bank receipt with cryptographic SHA-256 hash &amp; magic-bytes inspection.
                </p>
              </button>
            )}

            {currentRole === 'VERIFICATION_OFFICER' && (
              <button
                onClick={() => onSelectSection && onSelectSection('QUEUE')}
                className="w-full text-left p-4 rounded-lg border border-[#B6E2C2] bg-[#EAF7EE]/50 hover:bg-[#EAF7EE] transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#0E5A26]">
                    Bank Verification Queue ({counts.pendingVerification} Pending)
                  </span>
                  <span className="text-base text-[#0E5A26] font-bold" aria-hidden="true">&rarr;</span>
                </div>
                <p className="text-[13px] text-[#595959] mt-1 leading-relaxed">
                  Verify authentic FDR numbers directly with issuing banks or sign officer scrutiny.
                </p>
              </button>
            )}

            {currentRole === 'REGIONAL_OFFICER' && (
              <button
                onClick={() => onSelectSection && onSelectSection('QUEUE')}
                className="w-full text-left p-4 rounded-lg border border-[#F9DC96] bg-[#FFF8E6]/60 hover:bg-[#FFF8E6] transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#7A4D05]">
                    Scrutinize Discrepancies ({counts.discrepancy} Flagged)
                  </span>
                  <span className="text-base text-[#7A4D05] font-bold" aria-hidden="true">&rarr;</span>
                </div>
                <p className="text-[13px] text-[#595959] mt-1 leading-relaxed">
                  Review discrepancy findings and certify resolution notes with regional seal.
                </p>
              </button>
            )}

            {currentRole === 'RELEASE_APPROVER' && (
              <button
                onClick={() => onSelectSection && onSelectSection('QUEUE')}
                className="w-full text-left p-4 rounded-lg border border-[#D3C4F8] bg-[#F2EDFD]/50 hover:bg-[#F2EDFD] transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#472288]">
                    Dual-Approval Release Desk ({counts.cleared} Cleared)
                  </span>
                  <span className="text-base text-[#472288] font-bold" aria-hidden="true">&rarr;</span>
                </div>
                <p className="text-[13px] text-[#595959] mt-1 leading-relaxed">
                  Review 3-point clearances, freeze refund quotes, and sign dual-approval for &gt;₹50L.
                </p>
              </button>
            )}

            {currentRole === 'AUDITOR' && (
              <button
                onClick={onExportCSV}
                className="w-full text-left p-4 rounded-lg border border-[#F9DC96] bg-[#FFF8E6]/50 hover:bg-[#FFF8E6] transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#7A4D05]">
                    Export Full Statutory Audit (CSV)
                  </span>
                  <span className="text-base text-[#7A4D05] font-bold" aria-hidden="true">📥</span>
                </div>
                <p className="text-[13px] text-[#595959] mt-1 leading-relaxed">
                  Download certified reconciliation CSV with SHA-256 hashes and source attribution.
                </p>
              </button>
            )}

            {currentRole === 'AICTE_ADMINISTRATOR' && (
              <button
                onClick={onOpenRulebookModal}
                className="w-full text-left p-4 rounded-lg border border-[#F5BEBE] bg-[#FDF0F0]/50 hover:bg-[#FDF0F0] transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#8B1E1E]">
                    Manage APH Statutory Rulebook
                  </span>
                  <span className="text-base text-[#8B1E1E] font-bold" aria-hidden="true">&rarr;</span>
                </div>
                <p className="text-[13px] text-[#595959] mt-1 leading-relaxed">
                  Configure handbook editions, activate pending clauses, and enforce compliance rules.
                </p>
              </button>
            )}

            {/* Button 2: Rulebook & Framework */}
            <button
              onClick={onOpenRulebookModal}
              className="w-full text-left p-4 rounded-lg border border-[#D2DFEE] bg-[#EEF3F9]/40 hover:bg-[#EEF3F9] transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-semibold text-[#262626] group-hover:text-[#1F497D]">
                  APH Rulebook &amp; Active Versions
                </span>
                <span className="text-base text-[#1F497D]" aria-hidden="true">&rarr;</span>
              </div>
              <p className="text-[13px] text-[#595959] mt-1 leading-relaxed">
                Versioned regulations: 2020-21 &amp; 2024-27 handbook editions with zero hardcoding.
              </p>
            </button>
          </div>

          <div className="pt-2 border-t border-[#EEF3F9]">
            <div className="rounded-lg bg-[#FFF8E6] p-4 border border-[#F9DC96] text-[13px] text-[#7A4D05] space-y-1.5">
              <div className="flex items-center space-x-1.5 font-bold text-[#7A4D05]">
                <span aria-hidden="true">🛡️</span>
                <span>Statutory Core Guarantees:</span>
              </div>
              <p className="leading-snug">• 14 strictly governed states &amp; 20 legal transitions.</p>
              <p className="leading-snug">• Separation of duties: Verifier &ne; Release Approver.</p>
              <p className="leading-snug">• Dual-approval required on deposits exceeding &#8377;50 Lakhs.</p>
              <p className="leading-snug">• Append-only immutable audit trail guarded in PostgreSQL.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
