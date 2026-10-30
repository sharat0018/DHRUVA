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
  currentRole?: UserRole;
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
  currentRole,
}: DepositsTableProps) {
  const hasActiveFilters = Boolean(searchQuery || selectedState || minAmount || maxAmount);

  return (
    <div className="rounded-xl border border-[#D2DFEE] bg-white shadow-xs overflow-hidden">
      {/* Search & Multi-Criteria Filter Controls */}
      <div className="p-4 sm:p-6 border-b border-[#D2DFEE] bg-[#EEF3F9]/60 space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Main Search Input */}
          <div className="relative flex-1">
            <label htmlFor="search-input" className="sr-only">Search Deposits</label>
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#595959] text-sm pointer-events-none" aria-hidden="true">
              🔍
            </span>
            <input
              id="search-input"
              type="text"
              placeholder="Search by Institution, FDR Reference #, or Bank..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D9E2EC] bg-white py-2 pl-10 pr-9 text-[14px] text-[#262626] placeholder-[#595959] focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 outline-none transition"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595959] hover:text-[#262626] text-base font-bold p-1"
                aria-label="Clear search query"
              >
                &times;
              </button>
            )}
          </div>

          {/* Lifecycle State Filter Dropdown */}
          <div className="w-full lg:w-72">
            <label htmlFor="state-filter" className="sr-only">Filter by Lifecycle State</label>
            <select
              id="state-filter"
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D9E2EC] bg-white px-3 text-[14px] font-medium text-[#262626] focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 outline-none cursor-pointer"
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
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={onExportCSV}
              className="h-11 inline-flex items-center space-x-2 px-4 border border-[#D9E2EC] text-[14px] font-semibold rounded-lg text-[#1F497D] bg-white hover:bg-[#EEF3F9] active:bg-[#D2DFEE] transition"
              title="Export filtered records as statutory CSV report"
            >
              <span aria-hidden="true">📥</span>
              <span>Export CSV</span>
            </button>

            {hasActiveFilters && (
              <button
                onClick={onResetFilters}
                className="h-11 px-3 text-[13px] text-[#8B1E1E] hover:text-[#500F0F] font-semibold rounded-lg hover:bg-[#FDF0F0] transition"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Amount Range Filter */}
        <div className="flex flex-wrap items-center gap-3 pt-1 text-[13px] text-[#595959]">
          <span className="font-semibold text-[#262626]">Filter Principal Amount (INR):</span>
          <div className="flex items-center space-x-2">
            <input
              type="number"
              placeholder="Min ₹"
              value={minAmount}
              onChange={(e) => onMinAmountChange(e.target.value)}
              className="w-32 h-9 rounded-lg border border-[#D9E2EC] bg-white px-3 text-[14px] text-[#262626] tabular-nums outline-none focus:border-[#1F497D]"
              aria-label="Minimum amount filter"
            />
            <span className="text-[#595959]">to</span>
            <input
              type="number"
              placeholder="Max ₹"
              value={maxAmount}
              onChange={(e) => onMaxAmountChange(e.target.value)}
              className="w-32 h-9 rounded-lg border border-[#D9E2EC] bg-white px-3 text-[14px] text-[#262626] tabular-nums outline-none focus:border-[#1F497D]"
              aria-label="Maximum amount filter"
            />
          </div>
          {(minAmount || maxAmount) && (
            <span className="text-[12px] font-semibold text-[#7A4D05] bg-[#FFF8E6] px-2.5 py-1 rounded-full border border-[#F9DC96]">
              Amount filter active
            </span>
          )}
        </div>
      </div>

      {/* Responsive Table Data Grid */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#D2DFEE] text-left">
          <thead className="sticky top-0 bg-[#EEF3F9] z-10 text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em] border-b border-[#D2DFEE]">
            <tr>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap min-w-[150px]">FDR Reference #</th>
              <th scope="col" className="px-5 py-3.5 min-w-[220px]">Technical Institution</th>
              <th scope="col" className="px-5 py-3.5 min-w-[180px]">Bank &amp; Branch</th>
              <th scope="col" className="px-5 py-3.5 text-right whitespace-nowrap min-w-[140px]">Deposit Amount</th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap min-w-[130px]">Maturity Date</th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap min-w-[140px]">Lifecycle State</th>
              <th scope="col" className="px-5 py-3.5 whitespace-nowrap min-w-[160px]">Source Tag</th>
              <th scope="col" className="px-5 py-3.5 text-right whitespace-nowrap min-w-[100px]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF3F9] bg-white text-[14px] text-[#262626]">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="text-center py-16 text-[#595959]">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="h-7 w-7 border-2 border-[#1F497D]/30 border-t-[#1F497D] rounded-full animate-spin" />
                    <span className="text-[14px] font-medium text-[#595959]">
                      Retrieving statutory deposit registry records...
                    </span>
                  </div>
                </td>
              </tr>
            ) : deposits.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-16">
                  <div className="max-w-md mx-auto space-y-3 text-center">
                    <span className="text-3xl block" aria-hidden="true">📋</span>
                    <p className="text-[16px] font-semibold text-[#262626]">No matching deposits found</p>
                    <p className="text-[14px] text-[#595959] leading-relaxed">
                      Adjust your search filters or click &quot;Reset Demo&quot; to restore the standard statutory benchmark dataset.
                    </p>
                    {hasActiveFilters && (
                      <div className="pt-2">
                        <button
                          onClick={onResetFilters}
                          className="h-10 px-4 rounded-lg bg-[#1F497D] text-white text-[13px] font-semibold hover:bg-[#16365C] transition shadow-xs"
                        >
                          Clear All Filters
                        </button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              deposits.map((dep) => (
                <tr
                  key={dep.id}
                  onClick={() => onSelectDeposit(dep.id)}
                  className="hover:bg-[#EEF3F9]/70 cursor-pointer transition duration-150 group"
                >
                  {/* Reference # */}
                  <td className="px-5 py-4 whitespace-nowrap min-w-[150px]">
                    <span className="text-[13px] font-semibold bg-[#EEF3F9] text-[#1F497D] px-2.5 py-1 rounded border border-[#D2DFEE] tracking-wide tabular-nums">
                      {dep.reference_number}
                    </span>
                  </td>

                  {/* Institution */}
                  <td className="px-5 py-4">
                    <div className="font-semibold text-[#262626] group-hover:text-[#1F497D]">
                      {dep.institution_name}
                    </div>
                    <div className="text-[13px] text-[#595959] font-normal mt-0.5">
                      Code: {dep.institution_code}
                    </div>
                  </td>

                  {/* Bank & Branch */}
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="font-medium text-[#262626]">{dep.bank_name}</div>
                    <div className="text-[13px] text-[#595959] mt-0.5">{dep.branch}</div>
                  </td>

                  {/* Amount (Right aligned with tabular numbers) */}
                  <td className="px-5 py-4 text-right whitespace-nowrap font-semibold tabular-nums text-[15px] text-[#262626]">
                    <span className="text-[#595959] font-normal mr-1">₹</span>
                    {Number(dep.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>

                  {/* Maturity Date */}
                  <td className="px-5 py-4 text-[#262626] whitespace-nowrap tabular-nums text-[14px]">
                    {dep.maturity_date
                      ? new Date(dep.maturity_date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Pending Lock-in'}
                  </td>

                  {/* State Badge */}
                  <td className="px-5 py-4 whitespace-nowrap">
                    <StateBadge state={dep.current_state} />
                  </td>

                  {/* Source Tag Badge */}
                  <td className="px-5 py-4 whitespace-nowrap">
                    <SourceBadge source={dep.source_tag} isSimulated={dep.is_synthetic} />
                  </td>

                  {/* Action Button */}
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDeposit(dep.id);
                      }}
                      className="h-8 px-3 rounded-lg border border-[#D9E2EC] text-[#1F497D] bg-white hover:bg-[#EEF3F9] text-[13px] font-semibold transition"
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
      <div className="px-6 py-3.5 border-t border-[#D2DFEE] bg-[#EEF3F9]/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[13px] text-[#595959]">
        <span>
          Showing {deposits.length} of {totalCount} total registered security deposits{' '}
          <span className="font-semibold text-[#1F497D]">
            ({currentRole === 'INSTITUTION_USER'
              ? 'Apex Institute Scope'
              : currentRole === 'AUDITOR'
              ? 'CAG Cross-Institutional Audit Scope'
              : 'Council-Wide Directorate Scope'})
          </span>
        </span>
        <span className="font-medium text-[#1F497D]">Approval Process Handbook Governed</span>
      </div>
    </div>
  );
}
