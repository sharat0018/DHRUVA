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
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-28 bg-slate-200/70 rounded-2xl"></div>
        ))}
      </div>
    );
  }

  const roleTitle = currentRole.replace(/_/g, ' ');

  return (
    <div className="space-y-6">
      {/* 6 Key Statutory Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Registry */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:shadow-xs transition duration-150">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Deposits</span>
            <span className="text-base">📋</span>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 tracking-tight">{counts.total}</p>
          <div className="mt-2 text-[10px] text-slate-500 flex items-center justify-between pt-1.5 border-t border-slate-100">
            <span>Demanded: {counts.demanded}</span>
            <span>Furnished: {counts.pendingVerification}</span>
          </div>
        </div>

        {/* Active Lock-in */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-2xs hover:shadow-xs transition duration-150">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[10px] font-bold uppercase tracking-wider">Active Lock-in</span>
            <span className="text-base">🔒</span>
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-950 tracking-tight">{counts.active}</p>
          <div className="mt-2 text-[10px] text-emerald-700 font-medium pt-1.5 border-t border-emerald-100">
            10-Year Statutory Period
          </div>
        </div>

        {/* Expiring (<60d) */}
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4 shadow-2xs hover:shadow-xs transition duration-150">
          <div className="flex items-center justify-between text-amber-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">Expiring (&lt;60d)</span>
            <span className="text-base">⏳</span>
          </div>
          <p className="mt-2 text-2xl font-black text-amber-950 tracking-tight">{counts.expiring}</p>
          <div className="mt-2 text-[10px] text-amber-700 font-medium pt-1.5 border-t border-amber-100">
            Automated Alerts Active
          </div>
        </div>

        {/* Matured */}
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-2xs hover:shadow-xs transition duration-150">
          <div className="flex items-center justify-between text-indigo-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">Matured</span>
            <span className="text-base">📅</span>
          </div>
          <p className="mt-2 text-2xl font-black text-indigo-950 tracking-tight">{counts.matured}</p>
          <div className="mt-2 text-[10px] text-indigo-700 font-medium pt-1.5 border-t border-indigo-100">
            Eligible for Release / Renew
          </div>
        </div>

        {/* Release Stage */}
        <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-4 shadow-2xs hover:shadow-xs transition duration-150">
          <div className="flex items-center justify-between text-purple-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">Release Stage</span>
            <span className="text-base">✍️</span>
          </div>
          <p className="mt-2 text-2xl font-black text-purple-950 tracking-tight">
            {counts.releaseRequested + counts.cleared + counts.approved}
          </p>
          <div className="mt-2 text-[9px] text-purple-700 flex justify-between pt-1.5 border-t border-purple-100">
            <span>Req: {counts.releaseRequested}</span>
            <span>Clr: {counts.cleared}</span>
            <span>App: {counts.approved}</span>
          </div>
        </div>

        {/* Discrepancies */}
        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 shadow-2xs hover:shadow-xs transition duration-150">
          <div className="flex items-center justify-between text-rose-800">
            <span className="text-[10px] font-bold uppercase tracking-wider">Discrepancies</span>
            <span className="text-base">⚠️</span>
          </div>
          <p className="mt-2 text-2xl font-black text-rose-950 tracking-tight">{counts.discrepancy}</p>
          <div className="mt-2 text-[10px] text-rose-700 font-medium pt-1.5 border-t border-rose-100">
            Requires Scrutiny Action
          </div>
        </div>
      </div>

      {/* Main Grid: Priority Scrutiny Queue & Statutory Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scrutiny Queue Panel */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Priority Action Due &amp; Scrutiny Queue
                </h3>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                  {actionsDue.length} Urgent Items
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Statutory duties assigned for your current designation: <span className="font-semibold text-slate-700 capitalize">{roleTitle.toLowerCase()}</span>
              </p>
            </div>

            <button
              onClick={onRunDailyCheck}
              disabled={isCheckingAlerts}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-xl text-slate-700 bg-white hover:bg-slate-50 shadow-2xs transition disabled:opacity-50"
              title="Runs automated daily check: 60d, 30d, 7d alerts and matures completed deposits"
            >
              <span>⚡</span>
              <span>{isCheckingAlerts ? 'Evaluating...' : 'Trigger Daily Check'}</span>
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
            {actionsDue.length === 0 ? (
              <div className="text-center py-10">
                <span className="text-3xl block">✅</span>
                <p className="text-xs font-bold text-slate-700 mt-2">All Statutory Obligations Current</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  No pending scrutinies or actions currently awaiting action for this role.
                </p>
              </div>
            ) : (
              actionsDue.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectDeposit(item.depositId)}
                  className="py-3 px-2.5 flex items-center justify-between hover:bg-sky-50/50 cursor-pointer rounded-xl transition duration-150 group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold font-mono text-slate-900 group-hover:text-[#09233B]">
                        {item.referenceNumber}
                      </span>
                      <StateBadge state={item.currentState} />
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                          item.urgency === 'HIGH'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.urgency}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-medium">{item.actionTitle}</p>
                    <p className="text-[11px] text-slate-400">{item.institutionName}</p>
                  </div>

                  <div>
                    <button
                      className="px-3 py-1 text-xs font-semibold rounded-lg bg-[#09233B] text-white hover:bg-[#061828] transition shadow-2xs"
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

        {/* Statutory Framework Overview Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              Statutory Governance Engine
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Approval Process Handbook (APH) Framework
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={onOpenNewDepositModal}
              className="w-full text-left p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-300 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 group-hover:text-[#09233B]">
                  Submit New FDR Instrument
                </span>
                <span className="text-xs text-slate-400 group-hover:text-[#09233B] font-bold">&plus;</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Furnish bank receipt with cryptographic SHA-256 hash &amp; magic-bytes inspection.
              </p>
            </button>

            <button
              onClick={onOpenRulebookModal}
              className="w-full text-left p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-sky-50/60 hover:border-sky-300 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 group-hover:text-[#09233B]">
                  APH Rulebook &amp; Active Versions
                </span>
                <span className="text-xs text-slate-400 group-hover:text-[#09233B]">&rarr;</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Versioned regulations: 2020-21 &amp; 2024-27 handbook editions with zero hardcoding.
              </p>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="rounded-xl bg-amber-50/70 p-3.5 border border-amber-200/80 text-[11px] text-amber-900 space-y-1.5">
              <div className="flex items-center space-x-1 font-bold">
                <span>🛡️</span>
                <span>Statutory Core Guarantees:</span>
              </div>
              <p>• 14 strictly governed states &amp; 20 legal transitions.</p>
              <p>• Separation of duties: Verifier &ne; Release Approver.</p>
              <p>• Dual-approval required on deposits exceeding &#8377;50 Lakhs.</p>
              <p>• Append-only immutable audit trail guarded in PostgreSQL.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
