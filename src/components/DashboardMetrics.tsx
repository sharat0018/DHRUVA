'use client';

import React from 'react';
import { UserRole } from '@/lib/types';
import { DashboardCounts, ActionDueItem } from '@/lib/dashboard-service';
import StateBadge from './StateBadge';

interface DashboardMetricsProps {
  currentRole: UserRole;
  counts: DashboardCounts | null;
  actionsDue: ActionDueItem[];
  onSelectDeposit: (depositId: string) => void;
  onOpenNewDepositModal: () => void;
  onOpenRulebookModal: () => void;
  onRunDailyCheck: () => void;
  isCheckingAlerts: boolean;
}

export default function DashboardMetrics({
  currentRole,
  counts,
  actionsDue,
  onSelectDeposit,
  onOpenNewDepositModal,
  onOpenRulebookModal,
  onRunDailyCheck,
  isCheckingAlerts,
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

  const ROLE_NAMES: Record<string, string> = {
    INSTITUTION_USER: 'Technical Institution',
    REGIONAL_OFFICER: 'Regional Officer',
    VERIFICATION_OFFICER: 'Bank Verification Cell',
    RELEASE_APPROVER: 'Statutory Release Authority',
    AICTE_ADMINISTRATOR: 'AICTE Headquarters Admin',
    AUDITOR: 'Statutory Audit Wing',
  };
  const roleTitle = ROLE_NAMES[currentRole] || currentRole.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="space-y-6">
      {/* 6 Key Statutory Metric Cards */}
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

      {/* Main Grid: Priority Scrutiny Queue & Statutory Framework */}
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
                  Statutory obligations assigned to: <span className="font-semibold text-[#1F497D]">{roleTitle}</span>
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
                  <p className="text-[14px] text-[#595959] mt-1">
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

        {/* Statutory Framework Overview Card */}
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
