'use client';

import React from 'react';
import { SourceTag } from '@/lib/types';

interface SourceBadgeProps {
  source?: SourceTag | string;
  isSimulated?: boolean;
}

export default function SourceBadge({ source, isSimulated = false }: SourceBadgeProps) {
  if (!source) {
    source = 'INSTITUTION_SUBMITTED';
  }

  const getBadgeConfig = (tag: string) => {
    switch (tag) {
      case 'INSTITUTION_SUBMITTED':
        return {
          icon: '🏛️',
          label: 'Institution Certified',
          style: 'bg-slate-50 text-slate-700 border-slate-200',
        };
      case 'BANK_CONFIRMED':
        return {
          icon: '🏦',
          label: 'Bank Confirmed',
          style: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 'MANUALLY_VERIFIED':
        return {
          icon: '🔍',
          label: 'Officer Scrutinized',
          style: 'bg-teal-50 text-teal-800 border-teal-200',
        };
      case 'OFFICER_ASSERTED':
        return {
          icon: '✍️',
          label: 'Officer Attested',
          style: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'SYSTEM_CALCULATED':
        return {
          icon: '⚙️',
          label: 'System Calculated',
          style: 'bg-purple-50 text-purple-800 border-purple-200',
        };
      default:
        return {
          icon: '📄',
          label: tag,
          style: 'bg-slate-50 text-slate-700 border-slate-200',
        };
    }
  };

  const config = getBadgeConfig(source);

  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border ${config.style}`}
      >
        <span>{config.icon}</span>
        <span>{config.label}</span>
      </span>
      {(isSimulated || source === 'BANK_CONFIRMED') && (
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-violet-50 text-violet-700 border border-violet-200"
          title="Bank API response generated via Simulated Sandbox Adapter"
        >
          Mock Adapter
        </span>
      )}
    </span>
  );
}
