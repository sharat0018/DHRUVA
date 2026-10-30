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

  const getBadgeStyle = (tag: string) => {
    switch (tag) {
      case 'INSTITUTION_SUBMITTED':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'BANK_CONFIRMED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'MANUALLY_VERIFIED':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'OFFICER_ASSERTED':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'SYSTEM_CALCULATED':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  const getLabel = (tag: string) => {
    switch (tag) {
      case 'INSTITUTION_SUBMITTED':
        return 'INSTITUTION SUBMITTED';
      case 'BANK_CONFIRMED':
        return 'BANK CONFIRMED';
      case 'MANUALLY_VERIFIED':
        return 'MANUALLY VERIFIED';
      case 'OFFICER_ASSERTED':
        return 'OFFICER ASSERTED';
      case 'SYSTEM_CALCULATED':
        return 'SYSTEM CALCULATED';
      default:
        return tag;
    }
  };

  return (
    <span className="inline-flex items-center space-x-1">
      <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${getBadgeStyle(source)}`}>
        [{getLabel(source)}]
      </span>
      {(isSimulated || source === 'BANK_CONFIRMED') && (
        <span className="inline-flex items-center px-1 py-0.5 rounded text-[9px] font-bold bg-violet-100 text-violet-800 border border-violet-200" title="Simulated verification result (mock)">
          [SIMULATED]
        </span>
      )}
    </span>
  );
}

