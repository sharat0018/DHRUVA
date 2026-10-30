'use client';

import React from 'react';
import { DepositState } from '@/lib/types';

interface StateBadgeProps {
  state: DepositState;
  className?: string;
}

export default function StateBadge({ state, className = '' }: StateBadgeProps) {
  const getBadgeConfig = (s: DepositState | string) => {
    const normalized = String(s || '').toLowerCase().replace(/_/g, ' ').trim();
    switch (normalized) {
      case 'demanded':
        return {
          bg: 'bg-[#FFF8E6] text-[#7A4D05] border-[#F9DC96]',
          dot: 'bg-[#E87A2E]',
          label: 'Demanded',
        };
      case 'furnished':
        return {
          bg: 'bg-[#EDF5FD] text-[#124B88] border-[#BBD8F6]',
          dot: 'bg-[#1F497D]',
          label: 'Furnished',
        };
      case 'discrepancy':
        return {
          bg: 'bg-[#FDF0F0] text-[#8B1E1E] border-[#F5BEBE] font-semibold',
          dot: 'bg-[#C53030]',
          label: 'Discrepancy',
        };
      case 'verified':
        return {
          bg: 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2]',
          dot: 'bg-[#107E3E]',
          label: 'Verified',
        };
      case 'active':
        return {
          bg: 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2] font-semibold',
          dot: 'bg-[#107E3E]',
          label: 'Active',
        };
      case 'expiring':
        return {
          bg: 'bg-[#FFF8E6] text-[#7A4D05] border-[#F9DC96] font-semibold',
          dot: 'bg-[#E87A2E]',
          label: 'Expiring',
        };
      case 'matured':
        return {
          bg: 'bg-[#F2EDFD] text-[#472288] border-[#D3C4F8] font-semibold',
          dot: 'bg-[#6B46C1]',
          label: 'Matured',
        };
      case 'renewal pending':
        return {
          bg: 'bg-[#FFF8E6] text-[#7A4D05] border-[#F9DC96]',
          dot: 'bg-[#E87A2E]',
          label: 'Renewal Pending',
        };
      case 'superseded':
        return {
          bg: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
          dot: 'bg-[#64748B]',
          label: 'Superseded',
        };
      case 'release requested':
        return {
          bg: 'bg-[#F2EDFD] text-[#472288] border-[#D3C4F8]',
          dot: 'bg-[#6B46C1]',
          label: 'Release Requested',
        };
      case 'cleared':
        return {
          bg: 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2]',
          dot: 'bg-[#107E3E]',
          label: 'Cleared',
        };
      case 'approved':
        return {
          bg: 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2] font-bold',
          dot: 'bg-[#107E3E]',
          label: 'Approved',
        };
      case 'released':
        return {
          bg: 'bg-[#F1F5F9] text-[#262626] border-[#94A3B8] font-bold',
          dot: 'bg-[#262626]',
          label: 'Released',
        };
      case 'rejected':
        return {
          bg: 'bg-[#FDF0F0] text-[#8B1E1E] border-[#F5BEBE] font-bold',
          dot: 'bg-[#C53030]',
          label: 'Rejected',
        };
      default:
        return {
          bg: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
          dot: 'bg-[#64748B]',
          label: String(s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        };
    }
  };

  const config = getBadgeConfig(state);

  return (
    <span
      className={`inline-flex items-center h-[24px] px-2 rounded-full text-[13px] border tracking-normal select-none shrink-0 ${config.bg} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full mr-1.5 shrink-0 ${config.dot}`} aria-hidden="true" />
      <span className="leading-none whitespace-nowrap">{config.label}</span>
    </span>
  );
}
