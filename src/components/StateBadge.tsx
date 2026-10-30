'use client';

import React from 'react';
import { DepositState } from '@/lib/types';

interface StateBadgeProps {
  state: DepositState;
}

export default function StateBadge({ state }: StateBadgeProps) {
  const getStyle = (s: DepositState) => {
    switch (s) {
      case 'Demanded':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'Furnished':
        return 'bg-blue-50 text-blue-800 border-blue-300';
      case 'Discrepancy':
        return 'bg-rose-50 text-rose-800 border-rose-300 font-bold';
      case 'Verified':
        return 'bg-cyan-50 text-cyan-800 border-cyan-300';
      case 'Active':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300';
      case 'Expiring':
        return 'bg-orange-50 text-orange-800 border-orange-300 font-semibold';
      case 'Matured':
        return 'bg-indigo-50 text-indigo-800 border-indigo-300 font-semibold';
      case 'Renewal pending':
        return 'bg-yellow-50 text-yellow-800 border-yellow-300';
      case 'Superseded':
        return 'bg-slate-100 text-slate-700 border-slate-300 line-through';
      case 'Release requested':
        return 'bg-purple-50 text-purple-800 border-purple-300';
      case 'Cleared':
        return 'bg-teal-50 text-teal-800 border-teal-300 font-semibold';
      case 'Approved':
        return 'bg-emerald-100 text-emerald-900 border-emerald-400 font-bold';
      case 'Released':
        return 'bg-slate-200 text-slate-900 border-slate-400 font-bold';
      case 'Rejected':
        return 'bg-red-100 text-red-900 border-red-400 font-bold';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getStyle(state)}`}>
      {state}
    </span>
  );
}

