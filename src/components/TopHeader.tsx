'use client';

import React from 'react';
import { AuthUser } from './LoginScreen';
import { PortalSection } from './Sidebar';

interface TopHeaderProps {
  user: AuthUser;
  currentSection: PortalSection;
}

export default function TopHeader({ user, currentSection }: TopHeaderProps) {
  const getSectionTitle = (s: PortalSection) => {
    switch (s) {
      case 'OVERVIEW':
        return 'Executive Overview & Statutory Dashboard';
      case 'REGISTRY':
        return 'Institutional Security Deposit & FDR Registry';
      case 'QUEUE':
        return 'Priority Scrutiny & Statutory Action Due Queue';
      case 'LIFECYCLE':
        return 'AICTE Statutory 14-State Machine Lifecycle Explorer';
      case 'RULES':
        return 'Approval Process Handbook (APH) Traceable Rulebook';
      default:
        return 'DHRUVA Portal';
    }
  };

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-2xs">
      {/* Top Gov Ribbon */}
      <div className="bg-[#09233B] text-white text-[11px] py-1 px-6 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span className="font-semibold">भारत सरकार | Government of India</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-300">अखिल भारतीय तकनीकी शिक्षा परिषद (AICTE)</span>
        </div>
        <div className="flex items-center space-x-3 text-slate-300">
          <span>Smart India Hackathon (SIH26265)</span>
          <span className="font-mono text-amber-400 font-semibold">DHRUVA v1.0</span>
        </div>
      </div>

      {/* Main App Bar */}
      <div className="px-6 py-3.5 flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <span>DHRUVA</span>
            <span>&rsaquo;</span>
            <span className="font-semibold text-slate-800">{getSectionTitle(currentSection)}</span>
          </div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight mt-0.5">
            {getSectionTitle(currentSection)}
          </h1>
        </div>

        <div className="flex items-center space-x-3">
          <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Database Engine: PostgreSQL 16 • RLS Active</span>
          </div>

          <div className="flex items-center space-x-2 text-xs text-slate-600 bg-slate-100 py-1.5 px-3 rounded-xl border border-slate-200">
            <span className="text-slate-400">Authenticated:</span>
            <span className="font-bold text-slate-900">{user.name}</span>
          </div>
        </div>
      </div>
    </header>
  );
}

