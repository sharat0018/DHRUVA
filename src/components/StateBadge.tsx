'use client';

import React from 'react';
import { DepositState } from '@/lib/types';

interface StateBadgeProps {
  state: DepositState;
}

export default function StateBadge({ state }: StateBadgeProps) {
  const getBadgeConfig = (s: DepositState) => {
    switch (s) {
      case 'Demanded':
        return {
          bg: 'bg-amber-50 text-amber-900 border-amber-200/80',
          dot: 'bg-amber-500',
          label: 'Demanded',
        };
      case 'Furnished':
        return {
          bg: 'bg-sky-50 text-sky-900 border-sky-200/80',
          dot: 'bg-sky-500',
          label: 'Furnished',
        };
      case 'Discrepancy':
        return {
          bg: 'bg-rose-50 text-rose-900 border-rose-300 font-semibold',
          dot: 'bg-rose-500 animate-pulse',
          label: 'Discrepancy Flagged',
        };
      case 'Verified':
        return {
          bg: 'bg-teal-50 text-teal-900 border-teal-200/80 font-medium',
          dot: 'bg-teal-500',
          label: 'Verified Instrument',
        };
      case 'Active':
        return {
          bg: 'bg-emerald-50 text-emerald-900 border-emerald-200/80 font-medium',
          dot: 'bg-emerald-500',
          label: 'Active Lock-in',
        };
      case 'Expiring':
        return {
          bg: 'bg-amber-50 text-amber-950 border-amber-300 font-semibold',
          dot: 'bg-amber-500 animate-pulse',
          label: 'Expiring (<60d)',
        };
      case 'Matured':
        return {
          bg: 'bg-indigo-50 text-indigo-950 border-indigo-200 font-semibold',
          dot: 'bg-indigo-500',
          label: 'Matured (Action Due)',
        };
      case 'Renewal pending':
        return {
          bg: 'bg-yellow-50 text-yellow-900 border-yellow-300 font-medium',
          dot: 'bg-yellow-500',
          label: 'Renewal Pending',
        };
      case 'Superseded':
        return {
          bg: 'bg-slate-100 text-slate-500 border-slate-200',
          dot: 'bg-slate-400',
          label: 'Superseded (Replaced)',
        };
      case 'Release requested':
        return {
          bg: 'bg-purple-50 text-purple-900 border-purple-200/80 font-medium',
          dot: 'bg-purple-500',
          label: 'Release In Scrutiny',
        };
      case 'Cleared':
        return {
          bg: 'bg-cyan-50 text-cyan-900 border-cyan-300 font-semibold',
          dot: 'bg-cyan-500',
          label: 'Statutory Cleared',
        };
      case 'Approved':
        return {
          bg: 'bg-emerald-100/80 text-emerald-950 border-emerald-300 font-bold',
          dot: 'bg-emerald-600',
          label: 'Release Approved',
        };
      case 'Released':
        return {
          bg: 'bg-slate-100 text-slate-900 border-slate-300 font-bold',
          dot: 'bg-slate-700',
          label: 'Discharged & Released',
        };
      case 'Rejected':
        return {
          bg: 'bg-red-50 text-red-900 border-red-200 font-bold',
          dot: 'bg-red-500',
          label: 'Rejected',
        };
      default:
        return {
          bg: 'bg-gray-50 text-gray-800 border-gray-200',
          dot: 'bg-gray-400',
          label: s,
        };
    }
  };

  const config = getBadgeConfig(state);

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] border tracking-tight ${config.bg}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
