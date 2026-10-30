'use client';

import React from 'react';
import { UserRole } from '@/lib/types';
import { AuthUser } from './LoginScreen';
import { PortalSection, ROLES } from './Sidebar';

interface TopHeaderProps {
  user: AuthUser;
  currentSection: PortalSection;
  onToggleSidebar?: () => void;
  onRoleChange?: (newRole: UserRole) => void;
}

const ROLE_BADGES: Record<
  UserRole,
  {
    icon: string;
    label: string;
    jurisdiction: string;
    style: string;
    dot: string;
  }
> = {
  INSTITUTION_USER: {
    icon: '🎓',
    label: 'Technical Institution',
    jurisdiction: 'Apex Institute of Technology (Code: 1-1002345671)',
    style: 'bg-[#EEF3F9] text-[#1F497D] border-[#BBD8F6]',
    dot: 'bg-[#1F497D]',
  },
  REGIONAL_OFFICER: {
    icon: '🏛️',
    label: 'Regional Officer',
    jurisdiction: 'Northern Regional Office (NRO Directorate)',
    style: 'bg-[#FFF8E6] text-[#7A4D05] border-[#F9DC96]',
    dot: 'bg-[#E87A2E]',
  },
  VERIFICATION_OFFICER: {
    icon: '🔍',
    label: 'Verification Cell',
    jurisdiction: 'AICTE Banking Verification Cell',
    style: 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2]',
    dot: 'bg-[#107E3E]',
  },
  RELEASE_APPROVER: {
    icon: '✍️',
    label: 'Release Approver',
    jurisdiction: 'HQ Financial Directorate (>₹50L Authority)',
    style: 'bg-[#F2EDFD] text-[#472288] border-[#D3C4F8]',
    dot: 'bg-[#6B46C1]',
  },
  AICTE_ADMINISTRATOR: {
    icon: '⚙️',
    label: 'HQ Administrator',
    jurisdiction: 'AICTE Central HQ, New Delhi',
    style: 'bg-[#FDF0F0] text-[#8B1E1E] border-[#F5BEBE]',
    dot: 'bg-[#C53030]',
  },
  AUDITOR: {
    icon: '⚖️',
    label: 'Statutory Auditor',
    jurisdiction: 'CAG Independent Audit Directorate (Read-Only)',
    style: 'bg-[#FFF8E6] text-[#7A4D05] border-[#F9DC96]',
    dot: 'bg-[#D97706]',
  },
};

export default function TopHeader({
  user,
  currentSection,
  onToggleSidebar,
  onRoleChange,
}: TopHeaderProps) {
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

  const badgeMeta = ROLE_BADGES[user.role] || ROLE_BADGES.AUDITOR;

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
      <div className="px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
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

        {/* Right Status & Active Persona Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Active Statutory Persona Badge */}
          <div
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-[13px] font-semibold ${badgeMeta.style}`}
            title={`Statutory Jurisdiction: ${badgeMeta.jurisdiction}`}
          >
            <span aria-hidden="true">{badgeMeta.icon}</span>
            <span className="font-bold">{badgeMeta.label}</span>
            <span className="hidden xl:inline text-current/70 text-[12px] font-normal border-l border-current/25 pl-2">
              {user.institutionName || badgeMeta.jurisdiction}
            </span>
          </div>

          {/* Top Bar Fast Persona Switcher */}
          {onRoleChange && (
            <div className="flex items-center">
              <label htmlFor="top-role-select" className="sr-only">Switch Persona</label>
              <select
                id="top-role-select"
                value={user.role}
                onChange={(e) => onRoleChange(e.target.value as UserRole)}
                className="h-9 rounded-lg bg-white text-[#262626] border border-[#D9E2EC] py-1 px-2.5 text-[12px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#1F497D] cursor-pointer shadow-xs hover:border-[#BBD8F6] transition"
                title="Switch active statutory persona for evaluation"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.icon} {r.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Authenticated Officer Name Pill */}
          <div className="hidden md:flex items-center space-x-2 text-[13px] text-[#595959] bg-[#EEF3F9] py-1.5 px-3 rounded-lg border border-[#D2DFEE]">
            <span className="text-[#595959]">Officer:</span>
            <span className="font-semibold text-[#1F497D] max-w-[180px] truncate" title={user.name}>
              {user.name}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
