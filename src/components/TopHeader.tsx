'use client';

import React from 'react';
import { AuthUser } from './LoginScreen';
import { PortalSection } from './Sidebar';

interface TopHeaderProps {
  user: AuthUser;
  currentSection: PortalSection;
  onToggleSidebar?: () => void;
}

export default function TopHeader({ user, currentSection, onToggleSidebar }: TopHeaderProps) {
  const getSectionTitle = (s: PortalSection) => {
    switch (s) {
      case 'OVERVIEW':
        return 'Executive Overview & Statutory Dashboard';
      case 'REGISTRY':
        return 'Institutional Security Deposit & FDR Registry';
      case 'QUEUE':
        return 'Priority Scrutiny & Statutory Action Due Queue';
      case 'LIFECYCLE':
        return 'AICTE Statutory 14-State Machine Explorer';
      case 'RULES':
        return 'Approval Process Handbook (APH) Traceable Rulebook';
      default:
        return 'DHRUVA Portal';
    }
  };

  return (
    <header className="bg-white border-b border-[#D2DFEE] sticky top-0 z-30 shadow-2xs">
      {/* Top Gov Ribbon */}
      <div className="bg-[#1F497D] text-white text-[12px] py-1.5 px-4 sm:px-6 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span className="font-semibold">भारत सरकार | Government of India</span>
          <span className="text-white/40">•</span>
          <span className="hidden sm:inline text-white/90">अखिल भारतीय तकनीकी शिक्षा परिषद (AICTE)</span>
        </div>
        <div className="flex items-center space-x-3 text-white/90">
          <span className="hidden md:inline">SIH26265</span>
          <span className="text-[#E87A2E] font-bold">DHRUVA v1.0</span>
        </div>
      </div>

      {/* Main App Bar */}
      <div className="px-4 sm:px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {/* Mobile / Tablet Menu Button */}
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="lg:hidden p-2 rounded-lg border border-[#D9E2EC] text-[#1F497D] hover:bg-[#EEF3F9] transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Toggle navigation menu"
            >
              <span className="text-lg" aria-hidden="true">☰</span>
            </button>
          )}

          <div>
            <div className="flex items-center space-x-2 text-[13px] text-[#595959]">
              <span className="font-medium text-[#1F497D]">DHRUVA</span>
              <span>&rsaquo;</span>
              <span className="font-medium text-[#262626]">{getSectionTitle(currentSection)}</span>
            </div>
            <h1 className="text-[20px] sm:text-[22px] font-bold text-[#262626] tracking-tight mt-0.5 font-serif">
              {getSectionTitle(currentSection)}
            </h1>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="hidden xl:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-[#EAF7EE] border border-[#B6E2C2] text-[13px] text-[#0E5A26] font-medium">
            <span className="h-2 w-2 rounded-full bg-[#107E3E] animate-pulse" aria-hidden="true" />
            <span>PostgreSQL 16 • RLS Active</span>
          </div>

          <div className="flex items-center space-x-2 text-[13px] text-[#595959] bg-[#EEF3F9] py-1.5 px-3 rounded-lg border border-[#D2DFEE]">
            <span className="hidden sm:inline text-[#595959]">Authenticated:</span>
            <span className="font-semibold text-[#1F497D]">{user.name}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
