'use client';

import React from 'react';
import { DepositState, UserRole } from '@/lib/types';
import StateBadge from './StateBadge';
import SourceBadge from './SourceBadge';

export interface DepositRow {
  id: string;
  reference_number: string;
  institution_name: string;
  institution_code: string;
  bank_name: string;
  branch: string;
  amount: number | string;
  issue_date: string;
  maturity_date: string;
  current_state: DepositState;
  source_tag?: string;
  is_synthetic?: boolean;
}

interface DepositsTableProps {
  deposits: DepositRow[];
  totalCount: number;
  isLoading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedState: string;
  onStateChange: (state: string) => void;
  minAmount: string;
  onMinAmountChange: (amt: string) => void;
  maxAmount: string;
  onMaxAmountChange: (amt: string) => void;
  onSelectDeposit: (depositId: string) => void;
  onExportCSV: () => void;
  onResetFilters: () => void;
}

const ALL_STATES: DepositState[] = [
  'Demanded',
  'Furnished',
  'Discrepancy',
  'Verified',
  'Active',
  'Expiring',
  'Matured',
  'Renewal pending',
  'Superseded',
  'Release requested',
  'Cleared',
  'Approved',
  'Released',
  'Rejected',
];

export default function DepositsTable({
  deposits,
  totalCount,
  isLoading,
  searchQuery,
  onSearchChange,
  selectedState,
  onStateChange,
  minAmount,
  onMinAmountChange,
  maxAmount,
  onMaxAmountChange,
  onSelectDeposit,
  onExportCSV,
  onResetFilters,
}: DepositsTableProps) {
  const hasActiveFilters = Boolean(searchQuery || selectedState || minAmount || maxAmount);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
      {/* Search & Multi-Criteria Filter Header */}
      <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-slate-50/70 space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Main Search Bar */}
          <div className="flex-1 w-full flex items-center space-x-2.5">
            <div className="relative flex-1">
              <span className="absolute left-3 top-2.5 text-slate-400 text-xs">🔍</span>
              <input
                type="text"
                placeholder="Search by Institution Name, FDR Reference, or Bank..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-[#09233B] focus:ring-2 focus:ring-[#09233B]/10 outline-none shadow-2xs"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  &times;
                </button>
              )}
            </div>

            {/* State Filter */}
            <select
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white py-2 px-3 text-xs font-medium text-slate-800 focus:border-[#09233B] focus:ring-2 focus:ring-[#09233B]/10 outline-none shadow-2xs cursor-pointer"
            >
              <option value="">All Lifecycle States ({totalCount})</option>
              {ALL_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Action Tools */}
          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              onClick={onExportCSV}
              className="inline-flex items-center space-x-1.5 px-3 py-2 border border-slate-300 text-xs font-semibold rounded-xl text-slate-700 bg-white hover:bg-slate-50 shadow-2xs transition"
              title="Export filtered records as statutory CSV report"
            >
              <span>📥</span>
              <span>Export CSV</span>
            </button>

            {hasActiveFilters && (
              <button
                onClick={onResetFilters}
                className="text-xs text-rose-600 hover:text-rose-800 font-semibold px-2 py-1 rounded-lg hover:bg-rose-50 transition"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Amount Range Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600">
          <span className="font-semibold text-slate-500">Filter by Principal Amount:</span>
          <div className="flex items-center space-x-1.5">
            <input
              type="number"
              placeholder="Min ₹"
              value={minAmount}
              onChange={(e) => onMinAmountChange(e.target.value)}
              className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-[#09233B]"
            />
            <span className="text-slate-400">to</span>
            <input
              type="number"
              placeholder="Max ₹"
              value={maxAmount}
              onChange={(e) => onMaxAmountChange(e.target.value)}
              className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-[#09233B]"
            />
          </div>
          {minAmount || maxAmount ? (
            <span className="text-[11px] text-amber-800 font-medium bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              Active amount range filter applied
            </span>
          ) : null}
        </div>
      </div>

      {/* Table Data Grid */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200/80 text-left text-xs">
          <thead className="bg-slate-100/80 font-bold text-slate-700 uppercase tracking-wider text-[10px]">
            <tr>
              <th scope="col" className="px-5 py-3.5">FDR Reference #</th>
              <th scope="col" className="px-5 py-3.5">Technical Institution</th>
              <th scope="col" className="px-5 py-3.5">Bank &amp; Branch</th>
              <th scope="col" className="px-5 py-3.5">Deposit Amount</th>
              <th scope="col" className="px-5 py-3.5">Maturity Date</th>
              <th scope="col" className="px-5 py-3.5">Lifecycle State</th>
              <th scope="col" className="px-5 py-3.5">Source Tag</th>
              <th scope="col" className="px-5 py-3.5 text-right">Scrutiny Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="h-6 w-6 border-2 border-slate-300 border-t-[#09233B] rounded-full animate-spin" />
                    <span className="text-xs font-medium">Retrieving statutory deposit registry records...</span>
                  </div>
                </td>
              </tr>
            ) : deposits.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-14 text-slate-400">
                  <div className="max-w-sm mx-auto space-y-2">
                    <span className="text-3xl block">📋</span>
                    <p className="font-semibold text-slate-700 text-sm">No matching deposits found</p>
                    <p className="text-xs text-slate-500">
                      Try clearing or adjusting your search filters, or click &quot;Reset Demo&quot; from the sidebar to populate test scenarios.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              deposits.map((dep) => (
                <tr
                  key={dep.id}
                  onClick={() => onSelectDeposit(dep.id)}
                  className="hover:bg-sky-50/40 cursor-pointer transition duration-150 group"
                >
                  {/* Reference # */}
                  <td className="px-5 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-mono text-xs bg-slate-100 group-hover:bg-white px-2 py-0.5 rounded border border-slate-200">
                        {dep.reference_number}
                      </span>
                    </div>
                  </td>

                  {/* Institution */}
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900 group-hover:text-[#09233B]">
                      {dep.institution_name}
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium">
                      Code: {dep.institution_code}
                    </div>
                  </td>

                  {/* Bank & Branch */}
                  <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                    <div className="font-medium">{dep.bank_name}</div>
                    <div className="text-[11px] text-slate-400">{dep.branch}</div>
                  </td>

                  {/* Amount (Properly formatted INR) */}
                  <td className="px-5 py-3.5 whitespace-nowrap font-bold text-slate-900">
                    <span className="text-slate-500 font-normal mr-1">₹</span>
                    {Number(dep.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>

                  {/* Maturity Date */}
                  <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                    {dep.maturity_date
                      ? new Date(dep.maturity_date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Pending Lock-in'}
                  </td>

                  {/* State Badge */}
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <StateBadge state={dep.current_state} />
                  </td>

                  {/* Source Tag Badge */}
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <SourceBadge source={dep.source_tag} />
                  </td>

                  {/* Action Button */}
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDeposit(dep.id);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 hover:text-slate-900 text-xs font-semibold shadow-2xs transition"
                    >
                      Inspect &rarr;
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer Summary */}
      <div className="px-5 py-3 border-t border-slate-200/80 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500">
        <span>Showing {deposits.length} of {totalCount} total registered security deposits</span>
        <span className="text-[11px] text-slate-500 font-medium">Approval Process Handbook Governed</span>
      </div>
    </div>
  );
}
