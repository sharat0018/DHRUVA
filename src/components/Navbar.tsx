'use client';

import React from 'react';
import { UserRole } from '@/lib/types';
import { AuthUser } from './LoginScreen';

interface NavbarProps {
  user: AuthUser;
  onRoleChange: (role: UserRole) => void;
  onSignOut: () => void;
  onSeedDemo: () => void;
  isSeeding: boolean;
  onTriggerCron: () => void;
  isCheckingAlerts: boolean;
}

export const ROLES: { id: UserRole; label: string; actorName: string; desc: string; icon: string }[] = [
  {
    id: 'INSTITUTION_USER',
    label: 'Institution User',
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

export default function Navbar({
  user,
  onRoleChange,
  onSignOut,
  onSeedDemo,
  isSeeding,
  onTriggerCron,
  isCheckingAlerts,
}: NavbarProps) {
  const currentRoleMeta = ROLES.find((r) => r.id === user.role) || ROLES[0];

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-40 shadow-xs">
      {/* Top Government Ribbon */}
      <div className="bg-[#0B3B60] text-white text-[10px] sm:text-[11px] py-1 px-4 sm:px-8 border-b border-sky-950 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span className="font-bold tracking-wide">भारत सरकार | Government of India</span>
          <span className="text-sky-300">&bull;</span>
          <span className="hidden sm:inline text-sky-200">शिक्षा मंत्रालय | Ministry of Education</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="bg-amber-400/20 text-amber-300 font-bold px-2 py-0.2 rounded border border-amber-400/30 text-[10px]">
            SIH26265
          </span>
          <span className="hidden md:inline text-sky-300 text-[10px]">
            AICTE Security Deposit &amp; FDR Portal
          </span>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Emblem & Portal Title */}
        <div className="flex items-center space-x-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B3B60] to-[#041a2e] text-white font-black tracking-wider text-sm shadow-md border border-sky-800">
            AICTE
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Security Deposit &amp; FDR Portal
              </span>
              <span className="rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.2 text-[9px] font-bold border border-emerald-300">
                WASM RLS ACTIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Statutory Lifecycle, Verification &amp; Audit Registry (Approval Bureau)
            </p>
          </div>
        </div>

        {/* Action Controls & User Identity */}
        <div className="flex items-center space-x-3">
          {/* Cron Trigger Button */}
          <button
            onClick={onTriggerCron}
            disabled={isCheckingAlerts}
            className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 shadow-2xs transition disabled:opacity-50"
            title="Runs daily automated cron: checks reminder windows (60d, 30d, 7d) and matures completed deposits"
          >
            {isCheckingAlerts ? 'Checking...' : '⚡ Daily Cron'}
          </button>

          {/* Seed Demo Cases Button */}
          <button
            onClick={onSeedDemo}
            disabled={isSeeding}
            className="inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 shadow-2xs transition disabled:opacity-50"
            title="Seeds the 6 Problem Statement benchmark scenarios (PS-1 to PS-6) and synthetic test institutions"
          >
            {isSeeding ? 'Seeding...' : '↻ Reset / Seed Demo'}
          </button>

          {/* Role Switcher */}
          <div className="flex items-center space-x-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
            <span className="text-[11px] font-semibold text-slate-500 pl-1 hidden lg:inline">Role:</span>
            <select
              value={user.role}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="rounded-md border-0 bg-white py-1 px-2 text-xs font-bold text-slate-800 shadow-2xs ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-[#0B3B60]"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.icon} {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Active User Card & Sign Out */}
          <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
            <div className="hidden md:block text-right">
              <div className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[150px]">
                {user.name}
              </div>
              <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                {user.institutionName || currentRoleMeta.desc}
              </div>
            </div>

            <button
              onClick={onSignOut}
              className="px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 transition shadow-2xs"
              title="Sign Out / Switch Persona"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Role Banner Ribbon */}
      <div className="bg-slate-50/80 border-t border-slate-100 px-4 py-1 sm:px-6 lg:px-8 text-[11px] flex items-center justify-between text-slate-600">
        <div className="flex items-center space-x-2">
          <span className="text-sm">{currentRoleMeta.icon}</span>
          <span className="font-semibold text-slate-800">{currentRoleMeta.actorName}</span>
          <span className="text-slate-400">&bull;</span>
          <span className="text-slate-500 hidden sm:inline">{currentRoleMeta.desc}</span>
        </div>
        <div className="flex items-center space-x-2 font-mono text-[10px] text-slate-400">
          <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-300 px-2 py-0.2 text-[9px] font-bold text-amber-800">
            [SIMULATED ADAPTER ENABLED]
          </span>
        </div>
      </div>
    </header>
  );
}
