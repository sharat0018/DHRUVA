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
    desc: 'Manages users, activates rule versions',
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
}: SidebarProps) {
  const currentRoleMeta = ROLES.find((r) => r.id === currentUser.role) || ROLES[0];

  const NAV_ITEMS: { id: PortalSection; label: string; icon: string; count?: number }[] = [
    { id: 'OVERVIEW', label: 'Executive Dashboard', icon: '📊' },
    { id: 'REGISTRY', label: 'Deposits Registry', icon: '📋', count: totalDepositsCount },
    { id: 'QUEUE', label: 'Priority Action Queue', icon: '⚡', count: pendingActionsCount },
    { id: 'LIFECYCLE', label: '14-State Lifecycle Machine', icon: '🔄' },
    { id: 'RULES', label: 'APH Rulebook Engine', icon: '📖' },
  ];

  return (
    <aside className="w-64 bg-[#09233B] text-white flex flex-col justify-between shrink-0 border-r border-[#0D3356] shadow-lg select-none min-h-screen">
      <div>
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-700/60">
          <div className="flex items-center space-x-3">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex flex-col items-center justify-center text-white shadow-md">
              <span className="text-base font-black tracking-tight leading-none">ध्रुव</span>
              <span className="text-[7px] font-bold tracking-widest uppercase opacity-90">AICTE</span>
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-base font-black tracking-tight text-white">DHRUVA</span>
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  GovTech
                </span>
              </div>
              <p className="text-[10px] text-slate-300 font-medium truncate max-w-[150px]">
                AICTE FDR &amp; Deposit Portal
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Section */}
        <nav className="p-3 space-y-1">
          <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Portal Navigation
          </div>

          {NAV_ITEMS.map((item) => {
            const isActive = currentSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectSection(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition duration-150 ${
                  isActive
                    ? 'bg-white/15 text-white shadow-xs border border-white/10'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.id === 'QUEUE'
                        ? 'bg-rose-500 text-white animate-pulse'
                        : 'bg-slate-700 text-slate-200'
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
        <div className="p-3 mx-3 my-2 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
            Quick Actions
          </div>

          <button
            onClick={onOpenNewDepositModal}
            className="w-full py-1.5 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition flex items-center justify-center space-x-1 shadow-xs"
          >
            <span>+</span>
            <span>Submit New FDR</span>
          </button>

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              onClick={onTriggerCron}
              disabled={isCheckingAlerts}
              className="py-1 px-2 rounded-lg bg-slate-700/80 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold transition disabled:opacity-50 text-center"
              title="Evaluates 60d, 30d, 7d statutory alert windows"
            >
              {isCheckingAlerts ? 'Running...' : '⚡ Daily Cron'}
            </button>
            <button
              onClick={onSeedDemo}
              disabled={isSeeding}
              className="py-1 px-2 rounded-lg bg-slate-700/80 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold transition disabled:opacity-50 text-center"
              title="Resets benchmark dataset PS-1 through PS-6"
            >
              {isSeeding ? 'Seeding...' : '↻ Reset Demo'}
            </button>
          </div>
        </div>
      </div>

      {/* User Session Profile & Role Switcher */}
      <div className="p-3 border-t border-slate-700/60 bg-[#061828]/60 space-y-2">
        <div className="flex items-center space-x-2.5 px-1">
          <div className="h-8 w-8 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-sm font-bold text-amber-400">
            {currentUser.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-white truncate">{currentUser.name}</div>
            <div className="text-[10px] text-slate-400 truncate">
              {currentUser.institutionName || currentRoleMeta.actorName}
            </div>
          </div>
        </div>

        {/* Quick Role Switcher Dropdown */}
        <div className="space-y-1 pt-1">
          <label className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block px-1">
            Switch Statutory Persona:
          </label>
          <select
            value={currentUser.role}
            onChange={(e) => onRoleChange(e.target.value as UserRole)}
            className="w-full rounded-lg bg-slate-800 border border-slate-700 py-1.5 px-2 text-xs font-semibold text-slate-200 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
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
          className="w-full py-1.5 px-2 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 text-xs font-semibold transition text-center"
        >
          Sign Out / Change Persona
        </button>
      </div>
    </aside>
  );
}

