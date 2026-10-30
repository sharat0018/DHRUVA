'use client';

import React from 'react';
import { SourceTag } from '@/lib/types';

interface SourceBadgeProps {
  source?: SourceTag | string;
  isSimulated?: boolean;
  className?: string;
}

export default function SourceBadge({
  source = 'INSTITUTION_SUBMITTED',
  isSimulated = false,
  className = '',
}: SourceBadgeProps) {
  const getBadgeConfig = (tag: string) => {
    switch (tag) {
      case 'INSTITUTION_SUBMITTED':
        return {
          bg: 'bg-[#EEF3F9] text-[#1F497D] border-[#D2DFEE]',
          dot: 'bg-[#1F497D]',
          label: 'Institution Submitted',
        };
      case 'BANK_CONFIRMED':
        return {
          bg: 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2]',
          dot: 'bg-[#107E3E]',
          label: 'Bank Confirmed (Simulated)',
        };
      case 'MANUALLY_VERIFIED':
        return {
          bg: 'bg-[#E6F4F6] text-[#075968] border-[#A8DBE4]',
          dot: 'bg-[#0E7490]',
          label: 'Manually Verified',
        };
      case 'OFFICER_ASSERTED':
        return {
          bg: 'bg-[#FFF8E6] text-[#7A4D05] border-[#F9DC96]',
          dot: 'bg-[#E87A2E]',
          label: 'Officer Asserted',
        };
      case 'SYSTEM_CALCULATED':
        return {
          bg: 'bg-[#F2EDFD] text-[#472288] border-[#D3C4F8]',
          dot: 'bg-[#6B46C1]',
          label: 'System Calculated',
        };
      default: {
        const cleanLabel = tag
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());
        return {
          bg: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
          dot: 'bg-[#64748B]',
          label: cleanLabel,
        };
      }
    }
  };

  const config = getBadgeConfig(source || 'INSTITUTION_SUBMITTED');

  // If isSimulated is set but tag was not BANK_CONFIRMED, format accordingly
  const displayLabel =
    isSimulated && !config.label.includes('(Simulated)') && !config.label.includes('[SIMULATED]')
      ? `${config.label} (Simulated)`
      : config.label;

  return (
    <span
      className={`inline-flex items-center h-[24px] px-2 rounded-full text-[12px] font-semibold tracking-wide border select-none shrink-0 ${config.bg} ${className}`}
      title={`Source Authority: ${displayLabel}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full mr-1.5 shrink-0 ${config.dot}`} aria-hidden="true" />
      <span className="leading-none whitespace-nowrap">{displayLabel}</span>
    </span>
  );
}
