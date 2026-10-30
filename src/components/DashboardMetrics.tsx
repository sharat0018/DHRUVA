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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 bg-slate-100 rounded-lg border border-slate-200"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:shadow transition">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Deposits</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{counts.total}</p>
          <div className="mt-2 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Demanded: {counts.demanded}</span>
            <span>Furnished: {counts.pendingVerification}</span>
          </div>
        </div>

        <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm hover:shadow transition">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">Active</p>
          <p className="mt-1 text-2xl font-bold text-emerald-900">{counts.active}</p>
          <p className="mt-2 text-[11px] text-emerald-700">Fully verified & locked</p>
        </div>

        <div className="rounded-lg border border-orange-200 bg-orange-50/50 p-4 shadow-sm hover:shadow transition">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-800">Expiring (&lt;60d)</p>
          <p className="mt-1 text-2xl font-bold text-orange-950">{counts.expiring}</p>
          <p className="mt-2 text-[11px] text-orange-700 font-medium">Alert reminders active</p>
        </div>

        <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 shadow-sm hover:shadow transition">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-800">Matured</p>
          <p className="mt-1 text-2xl font-bold text-indigo-950">{counts.matured}</p>
          <p className="mt-2 text-[11px] text-indigo-700">Eligible for renewal/release</p>
        </div>

        <div className="rounded-lg border border-purple-200 bg-purple-50/50 p-4 shadow-sm hover:shadow transition">
          <p className="text-xs font-semibold uppercase tracking-wider text-purple-800">Release Stage</p>
          <p className="mt-1 text-2xl font-bold text-purple-950">
            {counts.releaseRequested + counts.cleared + counts.approved}
          </p>
          <div className="mt-2 text-[10px] text-purple-700 flex justify-between">
            <span>Req: {counts.releaseRequested}</span>
            <span>Clr: {counts.cleared}</span>
            <span>App: {counts.approved}</span>
          </div>
        </div>

        <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-4 shadow-sm hover:shadow transition">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-800">Discrepancies</p>
          <p className="mt-1 text-2xl font-bold text-rose-900">{counts.discrepancy}</p>
          <p className="mt-2 text-[11px] text-rose-700 font-medium">Requires officer review</p>
        </div>
      </div>

      {/* Role Scrutiny Queue / Action Due Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <span>Action Due &amp; Scrutiny Queue</span>
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                  {actionsDue.length} Items
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Priority tasks assigned for current role ({currentRole.replace('_', ' ')})
              </p>
            </div>

            <button
              onClick={onRunDailyCheck}
              disabled={isCheckingAlerts}
              className="inline-flex items-center px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-md text-slate-700 bg-white hover:bg-slate-50 shadow-sm transition disabled:opacity-50"
              title="Runs daily automated cron: checks reminder windows (60d, 30d, 7d) and matures completed deposits"
            >
              {isCheckingAlerts ? 'Running Cron...' : '⚡ Trigger Daily Cron'}
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {actionsDue.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-xs font-medium text-slate-400">Zero pending statutory actions in this queue.</p>
                <p className="text-[11px] text-slate-400 mt-1">All obligations for your role are up to date.</p>
              </div>
            ) : (
              actionsDue.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectDeposit(item.depositId)}
                  className="py-3 px-2 flex items-center justify-between hover:bg-slate-50 cursor-pointer rounded-md transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-slate-800 hover:text-[#0B3B60]">
                        {item.referenceNumber}
                      </span>
                      <StateBadge state={item.currentState} />
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${
                        item.urgency === 'HIGH' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {item.urgency}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-medium">{item.actionTitle}</p>
                    <p className="text-[11px] text-slate-400">{item.institutionName}</p>
                  </div>
                  <div className="text-right">
                    <button
                      className="px-2.5 py-1 text-xs font-medium rounded bg-[#0B3B60] text-white hover:bg-[#082b47] transition shadow-xs"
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

        {/* Quick Statutory Actions */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-2">
            Statutory Functions
          </h3>

          <div className="space-y-2.5">
            <button
              onClick={onOpenNewDepositModal}
              className="w-full text-left p-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50/60 hover:border-sky-300 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 group-hover:text-[#0B3B60]">
                  Submit New FDR Instrument
                </span>
                <span className="text-xs text-slate-400 group-hover:text-[#0B3B60]">&plus;</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Upload bank deposit receipt, validate magic bytes &amp; SHA-256 hash.
              </p>
            </button>

            <button
              onClick={onOpenRulebookModal}
              className="w-full text-left p-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-sky-50/60 hover:border-sky-300 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 group-hover:text-[#0B3B60]">
                  APH Rulebook &amp; Versioning
                </span>
                <span className="text-xs text-slate-400 group-hover:text-[#0B3B60]">&rarr;</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Traceable clauses (APH 2020-21, 2024-27). Admin activation audit.
              </p>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="rounded bg-amber-50 p-3 border border-amber-200 text-[11px] text-amber-800 space-y-1">
              <p className="font-semibold">Statutory Architecture Rules:</p>
              <p>&bull; 14 strictly governed states &amp; 20 allowed transitions.</p>
              <p>&bull; Separation of duties: Verifier &ne; Release Approver.</p>
              <p>&bull; Dual approval required above &#8377;50,000,000 threshold.</p>
              <p>&bull; Append-only audit log: UPDATE and DELETE blocked in DB.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

