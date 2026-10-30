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
  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Search & Filter Header */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex-1 w-full flex items-center space-x-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search by Institution, FDR Reference #, or Bank..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-3 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-[#0B3B60] focus:ring-1 focus:ring-[#0B3B60]"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  &times;
                </button>
              )}
            </div>

            <select
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className="rounded-md border border-slate-300 bg-white py-1.5 px-2.5 text-xs text-slate-800 focus:border-[#0B3B60] focus:ring-1 focus:ring-[#0B3B60]"
            >
              <option value="">All States ({totalCount})</option>
              {ALL_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              onClick={onExportCSV}
              className="inline-flex items-center px-3 py-1.5 border border-slate-300 text-xs font-semibold rounded-md text-slate-700 bg-white hover:bg-slate-50 shadow-xs transition"
            >
              &darr; Export CSV
            </button>

            {(searchQuery || selectedState || minAmount || maxAmount) && (
              <button
                onClick={onResetFilters}
                className="text-xs text-slate-500 hover:text-slate-800 underline px-1"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Secondary Amount Range Filter */}
        <div className="flex items-center space-x-3 text-xs text-slate-600 pt-1">
          <span className="font-medium text-slate-500">Amount Filter:</span>
          <input
            type="number"
            placeholder="Min &#8377;"
            value={minAmount}
            onChange={(e) => onMinAmountChange(e.target.value)}
            className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
          />
          <span>to</span>
          <input
            type="number"
            placeholder="Max &#8377;"
            value={maxAmount}
            onChange={(e) => onMaxAmountChange(e.target.value)}
            className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
          />
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-100/70 font-semibold text-slate-700">
            <tr>
              <th scope="col" className="px-4 py-3">Reference #</th>
              <th scope="col" className="px-4 py-3">Institution</th>
              <th scope="col" className="px-4 py-3">Bank &amp; Branch</th>
              <th scope="col" className="px-4 py-3">Amount</th>
              <th scope="col" className="px-4 py-3">Maturity Date</th>
              <th scope="col" className="px-4 py-3">Lifecycle State</th>
              <th scope="col" className="px-4 py-3">Source Tag</th>
              <th scope="col" className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="text-center py-10 text-slate-400">
                  Loading registry records...
                </td>
              </tr>
            ) : deposits.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-slate-400">
                  No deposits match the selected criteria.
                </td>
              </tr>
            ) : (
              deposits.map((dep) => (
                <tr
                  key={dep.id}
                  onClick={() => onSelectDeposit(dep.id)}
                  className="hover:bg-slate-50/80 cursor-pointer transition"
                >
                  <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">
                    {dep.reference_number}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-800">{dep.institution_name}</div>
                    <div className="text-[11px] text-slate-400">{dep.institution_code}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    <div>{dep.bank_name}</div>
                    <div className="text-[11px] text-slate-400">{dep.branch}</div>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                    &#8377;{Number(dep.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {dep.maturity_date ? new Date(dep.maturity_date).toLocaleDateString('en-IN') : 'N/A'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StateBadge state={dep.current_state} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <SourceBadge source={dep.source_tag} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectDeposit(dep.id);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 text-xs font-semibold shadow-xs"
                    >
                      View &rarr;
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

