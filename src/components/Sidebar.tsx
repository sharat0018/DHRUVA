'use client';

import React from 'react';
import { UserRole } from '@/lib/types';
import { AuthUser } from './LoginScreen';

export type PortalSection = 'OVERVIEW' | 'REGISTRY' | 'QUEUE' | 'LIFECYCLE' | 'RULES';

interface SidebarProps {
  currentSection: PortalSection;
  onSelectSection: (section: PortalSection) => void;
  currentUser: AuthUser;
  onRoleChange: (role: UserRole) => void;
  onSignOut: () => void;
  onOpenNewDepositModal: () => void;
  onTriggerCron: () => void;
  isCheckingAlerts: boolean;
  onSeedDemo: () => void;
  isSeeding: boolean;
  pendingActionsCount: number;
  totalDepositsCount: number;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const ROLES: { id: UserRole; label: string; actorName: string; desc: string; icon: string }[] = [
  {
    id: 'INSTITUTION_USER',
    label: 'Technical Institution',
    actorName: 'Registrar, Apex Institute of Technology',
    desc: 'Submits FDR, uploads docs, requests renewal/release',
    icon: '🎓',
  },
  {
    id: 'REGIONAL_OFFICER',
    label: 'Regional Officer',
    actorName: 'Sh. P. K. Verma, RO Northern Region',
    desc: 'Reviews submissions, resolves discrepancies, scrutinizes',
    icon: '🏛️',
  },
  {
    id: 'VERIFICATION_OFFICER',
    label: 'Verification Officer',
    actorName: 'Smt. Anjali Roy, Verification Directorate',
    desc: 'Records bank confirmations & discrepancy findings',
    icon: '🔍',
  },
  {
    id: 'RELEASE_APPROVER',
    label: 'Release Approver',
    actorName: 'Prof. S. N. Bose / Member Secretary',
    desc: 'Reviews clearances, freezes quote, dual approval',
    icon: '✍️',
  },
  {
    id: 'AICTE_ADMINISTRATOR',
    label: 'AICTE Administrator',
    actorName: 'Dr. R. K. Sharma, HQ Rules & Policy',
    desc: 'Manages rules, activates versions, sets policies',
    icon: '⚙️',
  },
  {
    id: 'AUDITOR',
    label: 'Statutory Auditor',
    actorName: 'CAG / Statutory Audit Team',
    desc: 'Read-only access across all records and immutable audit logs',
    icon: '⚖️',
  },
];

export default function Sidebar({
  currentSection,
  onSelectSection,
  currentUser,
  onRoleChange,
  onSignOut,
  onOpenNewDepositModal,
  onTriggerCron,
  isCheckingAlerts,
  onSeedDemo,
  isSeeding,
  pendingActionsCount,
  totalDepositsCount,
  isOpenMobile = false,
  onCloseMobile,
}: SidebarProps) {
  const currentRoleMeta = ROLES.find((r) => r.id === currentUser.role) || ROLES[0];

  const NAV_ITEMS: { id: PortalSection; label: string; icon: string; count?: number }[] = [
    { id: 'OVERVIEW', label: 'Executive Dashboard', icon: '📊' },
    { id: 'REGISTRY', label: 'Deposits Registry', icon: '📋', count: totalDepositsCount },
    { id: 'QUEUE', label: 'Priority Action Queue', icon: '⚡', count: pendingActionsCount },
    { id: 'LIFECYCLE', label: '14-State Lifecycle Machine', icon: '🔄' },
    { id: 'RULES', label: 'APH Rulebook Engine', icon: '📖' },
  ];

  const handleNavClick = (section: PortalSection) => {
    onSelectSection(section);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-[#262626]/50 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Docked Static Sidebar Container: Always fixed in viewport, never scrolls away */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 w-72 lg:w-64 h-screen bg-[#1F497D] text-white flex flex-col justify-between shrink-0 border-r border-[#16365C] shadow-lg select-none transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Scrollable Portion for Small Vertical Screens */}
        <div className="flex-1 overflow-y-auto min-h-0 flex flex-col justify-start">
          {/* Brand Header */}
          <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-3">
              <div className="h-11 w-11 rounded-lg bg-[#E87A2E] flex flex-col items-center justify-center text-white shadow-xs shrink-0">
                <span className="text-base font-bold tracking-tight leading-none">ध्रुव</span>
                <span className="text-[8px] font-bold tracking-widest uppercase opacity-95">AICTE</span>
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <span className="text-base font-bold tracking-tight text-white font-serif">DHRUVA</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/20 text-white border border-white/30">
                    GovTech
                  </span>
                </div>
                <p className="text-[12px] text-white/80 font-normal truncate max-w-[150px]">
                  AICTE Security Deposit Portal
                </p>
              </div>
            </div>

            {/* Close Button for Mobile */}
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="lg:hidden p-2 text-white/80 hover:text-white rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label="Close navigation sidebar"
              >
                &times;
              </button>
            )}
          </div>

          {/* Navigation Items */}
          <nav className="p-3 space-y-1">
            <div className="px-3 py-2 text-[12px] font-semibold uppercase tracking-[0.04em] text-white/70">
              Portal Navigation
            </div>

            {NAV_ITEMS.map((item) => {
              const isActive = currentSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[14px] font-semibold transition duration-150 min-h-[44px] ${
                    isActive
                      ? 'bg-white/20 text-white shadow-xs border border-white/20'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-base" aria-hidden="true">{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  {item.count !== undefined && item.count > 0 && (
                    <span
                      className={`text-[12px] font-bold px-2 py-0.5 rounded-full ${
                        item.id === 'QUEUE'
                          ? 'bg-[#E87A2E] text-white'
                          : 'bg-white/20 text-white'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Statutory Actions Box */}
          <div className="p-3.5 mx-3 my-2 rounded-xl bg-white/10 border border-white/15 space-y-2.5">
            <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#E87A2E]">
              Quick Actions
            </div>

            <button
              onClick={() => {
                onOpenNewDepositModal();
                if (onCloseMobile) onCloseMobile();
              }}
              className="w-full min-h-[44px] py-2 px-3 rounded-lg bg-[#E87A2E] hover:bg-[#C6621B] text-white font-bold text-[14px] transition flex items-center justify-center space-x-1.5 shadow-xs"
            >
              <span aria-hidden="true">+</span>
              <span>Submit New FDR</span>
            </button>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={onTriggerCron}
                disabled={isCheckingAlerts}
                className="min-h-[40px] py-1.5 px-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold transition disabled:opacity-50 text-center"
                title="Evaluates 60d, 30d, 7d statutory alert windows"
              >
                {isCheckingAlerts ? 'Running...' : '⚡ Daily Cron'}
              </button>
              <button
                onClick={onSeedDemo}
                disabled={isSeeding}
                className="min-h-[40px] py-1.5 px-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold transition disabled:opacity-50 text-center"
                title="Resets benchmark dataset PS-1 through PS-6"
              >
                {isSeeding ? 'Seeding...' : '↻ Reset Demo'}
              </button>
            </div>
          </div>
        </div>

        {/* User Session Profile & Role Switcher: ALWAYS pinned to the bottom of the viewport */}
        <div className="shrink-0 p-4 border-t border-white/10 bg-[#16365C] space-y-3">
          <div className="flex items-center space-x-3 px-1">
            <div className="h-9 w-9 rounded-full bg-white/20 border border-white/30 flex items-center justify-center text-[14px] font-bold text-[#E87A2E] shrink-0">
              {currentUser.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-bold text-white truncate">{currentUser.name}</div>
              <div className="text-[12px] text-white/70 truncate">
                {currentUser.institutionName || currentRoleMeta.actorName}
              </div>
            </div>
          </div>

          {/* Quick Role Switcher Dropdown */}
          <div className="space-y-1 pt-1">
            <label htmlFor="role-select" className="text-[11px] font-semibold uppercase tracking-[0.04em] text-white/80 block px-1">
              Switch Statutory Persona:
            </label>
            <select
              id="role-select"
              value={currentUser.role}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="w-full min-h-[40px] rounded-lg bg-white text-[#262626] border border-[#D9E2EC] py-2 px-2.5 text-[13px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#E87A2E] cursor-pointer"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.icon} {r.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={onSignOut}
            className="w-full min-h-[40px] py-2 px-2 rounded-lg border border-white/20 text-white/90 hover:bg-white/10 text-[13px] font-semibold transition text-center"
          >
            Sign Out / Change Persona
          </button>
        </div>
      </aside>
    </>
  );
}
