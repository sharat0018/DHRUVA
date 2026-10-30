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
  onExportCSV?: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const ROLES: {
  id: UserRole;
  label: string;
  actorName: string;
  desc: string;
  icon: string;
  badgeColor: string;
  roleTheme: string;
}[] = [
  {
    id: 'INSTITUTION_USER',
    label: 'Technical Institution',
    actorName: 'Registrar, Apex Institute of Technology',
    desc: 'Submits FDR, uploads docs, requests renewal/release',
    icon: '🎓',
    badgeColor: 'bg-[#107E3E]',
    roleTheme: 'text-[#107E3E]',
  },
  {
    id: 'REGIONAL_OFFICER',
    label: 'Regional Officer',
    actorName: 'Sh. P. K. Verma, RO Northern Region',
    desc: 'Reviews submissions, resolves discrepancies, scrutinizes',
    icon: '🏛️',
    badgeColor: 'bg-[#E87A2E]',
    roleTheme: 'text-[#E87A2E]',
  },
  {
    id: 'VERIFICATION_OFFICER',
    label: 'Verification Officer',
    actorName: 'Smt. Anjali Roy, Verification Directorate',
    desc: 'Records bank confirmations & discrepancy findings',
    icon: '🔍',
    badgeColor: 'bg-[#0E7490]',
    roleTheme: 'text-[#0E7490]',
  },
  {
    id: 'RELEASE_APPROVER',
    label: 'Release Approver',
    actorName: 'Prof. S. N. Bose / Member Secretary',
    desc: 'Reviews clearances, freezes quote, dual approval',
    icon: '✍️',
    badgeColor: 'bg-[#6B46C1]',
    roleTheme: 'text-[#6B46C1]',
  },
  {
    id: 'AICTE_ADMINISTRATOR',
    label: 'AICTE Administrator',
    actorName: 'Dr. R. K. Sharma, HQ Rules & Policy',
    desc: 'Manages rules, activates versions, sets policies',
    icon: '⚙️',
    badgeColor: 'bg-[#C53030]',
    roleTheme: 'text-[#C53030]',
  },
  {
    id: 'AUDITOR',
    label: 'Statutory Auditor',
    actorName: 'CAG / Statutory Audit Team',
    desc: 'Read-only access across all records and immutable audit logs',
    icon: '⚖️',
    badgeColor: 'bg-[#D97706]',
    roleTheme: 'text-[#D97706]',
  },
];

export const ROLE_NAV_ITEMS: Record<
  UserRole,
  { id: PortalSection; label: string; icon: string; showQueueCount?: boolean; showRegistryCount?: boolean }[]
> = {
  INSTITUTION_USER: [
    { id: 'OVERVIEW', label: 'Institution Dashboard', icon: '📊' },
    { id: 'REGISTRY', label: 'My FDR Registry', icon: '📋', showRegistryCount: true },
    { id: 'QUEUE', label: 'Compliance & Deadlines', icon: '⚡', showQueueCount: true },
    { id: 'RULES', label: 'APH Guidelines & Rules', icon: '📖' },
  ],
  REGIONAL_OFFICER: [
    { id: 'OVERVIEW', label: 'Regional Dashboard', icon: '📊' },
    { id: 'QUEUE', label: 'Scrutiny & Clearances', icon: '⚡', showQueueCount: true },
    { id: 'REGISTRY', label: 'Regional Deposits Registry', icon: '📋', showRegistryCount: true },
    { id: 'RULES', label: 'APH Regulatory Clauses', icon: '📖' },
  ],
  VERIFICATION_OFFICER: [
    { id: 'OVERVIEW', label: 'Verification Desk Overview', icon: '📊' },
    { id: 'QUEUE', label: 'Bank Verification Queue', icon: '⚡', showQueueCount: true },
    { id: 'REGISTRY', label: 'Verified Instruments', icon: '📋', showRegistryCount: true },
    { id: 'RULES', label: 'APH Verification Rules', icon: '📖' },
  ],
  RELEASE_APPROVER: [
    { id: 'OVERVIEW', label: 'Financial Authority Desk', icon: '📊' },
    { id: 'QUEUE', label: 'Dual Approval Queue (>₹50L)', icon: '⚡', showQueueCount: true },
    { id: 'REGISTRY', label: 'Released & Active Registry', icon: '📋', showRegistryCount: true },
    { id: 'RULES', label: 'APH Refund & Penalty Rules', icon: '📖' },
  ],
  AICTE_ADMINISTRATOR: [
    { id: 'OVERVIEW', label: 'Central Council Overview', icon: '📊' },
    { id: 'REGISTRY', label: 'National Deposits Registry', icon: '📋', showRegistryCount: true },
    { id: 'RULES', label: 'APH Rulebook Engine', icon: '📖' },
    { id: 'LIFECYCLE', label: '14-State Lifecycle Machine', icon: '🔄' },
  ],
  AUDITOR: [
    { id: 'OVERVIEW', label: 'Statutory Audit Dashboard', icon: '📊' },
    { id: 'REGISTRY', label: 'Central Audit Registry', icon: '📋', showRegistryCount: true },
    { id: 'LIFECYCLE', label: '14-State Machine Integrity', icon: '🔄' },
    { id: 'RULES', label: 'APH Statutory Regulations', icon: '📖' },
  ],
};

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
  onExportCSV,
  isOpenMobile = false,
  onCloseMobile,
}: SidebarProps) {
  const currentRoleMeta = ROLES.find((r) => r.id === currentUser.role) || ROLES[0];
  const navItems = ROLE_NAV_ITEMS[currentUser.role] || ROLE_NAV_ITEMS.AUDITOR;

  const handleNavClick = (section: PortalSection) => {
    onSelectSection(section);
    if (onCloseMobile) onCloseMobile();
  };

  // Role-specific primary quick action configuration
  const renderPrimaryAction = () => {
    switch (currentUser.role) {
      case 'INSTITUTION_USER':
        return (
          <button
            onClick={() => {
              onOpenNewDepositModal();
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full h-9 px-3 rounded-lg bg-[#E87A2E] hover:bg-[#C6621B] text-white font-bold text-[13px] transition flex items-center justify-center space-x-1.5 shadow-xs"
          >
            <span aria-hidden="true">+</span>
            <span>Submit New FDR</span>
          </button>
        );
      case 'REGIONAL_OFFICER':
        return (
          <button
            onClick={() => {
              onSelectSection('QUEUE');
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full h-9 px-3 rounded-lg bg-[#E87A2E] hover:bg-[#C6621B] text-white font-bold text-[13px] transition flex items-center justify-center space-x-1.5 shadow-xs"
          >
            <span aria-hidden="true">⚖️</span>
            <span>Scrutiny Queue</span>
          </button>
        );
      case 'VERIFICATION_OFFICER':
        return (
          <button
            onClick={() => {
              onSelectSection('QUEUE');
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full h-9 px-3 rounded-lg bg-[#0E7490] hover:bg-[#085366] text-white font-bold text-[13px] transition flex items-center justify-center space-x-1.5 shadow-xs"
          >
            <span aria-hidden="true">🔍</span>
            <span>Verify Bank FDRs</span>
          </button>
        );
      case 'RELEASE_APPROVER':
        return (
          <button
            onClick={() => {
              onSelectSection('QUEUE');
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full h-9 px-3 rounded-lg bg-[#6B46C1] hover:bg-[#553C9A] text-white font-bold text-[13px] transition flex items-center justify-center space-x-1.5 shadow-xs"
          >
            <span aria-hidden="true">✍️</span>
            <span>Dual Approvals (&gt;₹50L)</span>
          </button>
        );
      case 'AICTE_ADMINISTRATOR':
        return (
          <button
            onClick={() => {
              onSelectSection('RULES');
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full h-9 px-3 rounded-lg bg-[#C53030] hover:bg-[#9B2C2C] text-white font-bold text-[13px] transition flex items-center justify-center space-x-1.5 shadow-xs"
          >
            <span aria-hidden="true">📖</span>
            <span>Manage APH Rulebook</span>
          </button>
        );
      case 'AUDITOR':
      default:
        return (
          <button
            onClick={() => {
              if (onExportCSV) onExportCSV();
              else onSelectSection('REGISTRY');
              if (onCloseMobile) onCloseMobile();
            }}
            className="w-full h-9 px-3 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white font-bold text-[13px] transition flex items-center justify-center space-x-1.5 shadow-xs"
          >
            <span aria-hidden="true">📥</span>
            <span>Export Statutory CSV</span>
          </button>
        );
    }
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
        {/* Top Portion for Small Vertical Screens */}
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
          <nav className="px-3 py-2 space-y-1">
            <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-white/70">
              Portal Navigation
            </div>

            {navItems.map((item) => {
              const isActive = currentSection === item.id;
              const count = item.showQueueCount
                ? pendingActionsCount
                : item.showRegistryCount
                ? totalDepositsCount
                : undefined;

              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-semibold transition duration-150 min-h-[40px] ${
                    isActive
                      ? 'bg-white/20 text-white shadow-xs border border-white/20'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <span className="text-base" aria-hidden="true">{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                  {count !== undefined && count > 0 && (
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        item.id === 'QUEUE'
                          ? 'bg-[#E87A2E] text-white'
                          : 'bg-white/20 text-white'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Statutory Actions Box - Role Adapted */}
          <div className="p-3 mx-3 my-1 rounded-xl bg-white/10 border border-white/15 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em]">
              <span className="text-[#E87A2E]">Role Actions</span>
              <span className="text-white/60 text-[10px] normal-case">{currentRoleMeta.label}</span>
            </div>

            {/* Dynamic primary role action */}
            {renderPrimaryAction()}

            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                onClick={onTriggerCron}
                disabled={isCheckingAlerts}
                className="h-8 px-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition disabled:opacity-50 text-center"
                title="Evaluates 60d, 30d, 7d statutory alert windows"
              >
                {isCheckingAlerts ? 'Running...' : '⚡ Daily Cron'}
              </button>
              <button
                onClick={onSeedDemo}
                disabled={isSeeding}
                className="h-8 px-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition disabled:opacity-50 text-center"
                title="Resets benchmark dataset PS-1 through PS-6"
              >
                {isSeeding ? 'Seeding...' : '↻ Reset Demo'}
              </button>
            </div>
          </div>
        </div>

        {/* User Session Profile & Role Switcher: ALWAYS pinned to the bottom of the viewport */}
        <div className="shrink-0 p-3.5 border-t border-white/10 bg-[#16365C] space-y-2.5">
          <div className="flex items-center space-x-2.5 px-0.5">
            <div className={`h-8 w-8 rounded-full ${currentRoleMeta.badgeColor} border border-white/30 flex items-center justify-center text-[13px] font-bold text-white shrink-0 shadow-xs`}>
              {currentRoleMeta.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-bold text-white truncate">{currentUser.name}</div>
              <div className="text-[11px] text-white/70 truncate">
                {currentUser.institutionName || currentRoleMeta.actorName}
              </div>
            </div>
          </div>

          {/* Quick Role Switcher Dropdown */}
          <div className="space-y-1">
            <label htmlFor="sidebar-role-select" className="text-[10px] font-semibold uppercase tracking-[0.04em] text-white/80 block px-0.5">
              Statutory Persona:
            </label>
            <select
              id="sidebar-role-select"
              value={currentUser.role}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="w-full h-8 rounded-lg bg-white text-[#262626] border border-[#D9E2EC] py-1 px-2 text-[12px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#E87A2E] cursor-pointer"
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
            className="w-full h-8 px-2 rounded-lg border border-white/20 text-white/90 hover:bg-white/10 text-[12px] font-semibold transition text-center"
          >
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
