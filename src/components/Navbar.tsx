'use client';

import React from 'react';
import { UserRole } from '@/lib/types';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onSeedDemo: () => void;
  isSeeding: boolean;
}

export const ROLES: { id: UserRole; label: string; actorName: string; desc: string }[] = [
  {
    id: 'INSTITUTION_USER',
    label: 'Institution User',
    actorName: 'Registrar, Apex Institute of Technology',
    desc: 'Submits FDR, uploads docs, requests renewal/release',
  },
  {
    id: 'REGIONAL_OFFICER',
    label: 'Regional Officer',
    actorName: 'Sh. P. K. Verma, RO Northern Region',
    desc: 'Reviews submissions, resolves discrepancies, scrutinizes',
  },
  {
    id: 'VERIFICATION_OFFICER',
    label: 'Verification Officer',
    actorName: 'Smt. Anjali Roy, Verification Directorate',
    desc: 'Records bank confirmations & discrepancy findings',
  },
  {
    id: 'RELEASE_APPROVER',
    label: 'Release Approver',
    actorName: 'Prof. S. N. Bose / Dr. M. S. Swaminathan',
    desc: 'Reviews clearances, freezes quote, approves release',
  },
  {
    id: 'AICTE_ADMINISTRATOR',
    label: 'AICTE Administrator',
    actorName: 'Dr. R. K. Sharma, Member Secretary AICTE',
    desc: 'Manages users, activates rule versions',
  },
  {
    id: 'AUDITOR',
    label: 'Auditor',
    actorName: 'CAG / Statutory Audit Team',
    desc: 'Read-only access across all records and immutable audit logs',
  },
];

export default function Navbar({ currentRole, onRoleChange, onSeedDemo, isSeeding }: NavbarProps) {
  const currentRoleMeta = ROLES.find((r) => r.id === currentRole) || ROLES[0];

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-40 shadow-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo and Title */}
        <div className="flex items-center space-x-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B3B60] text-white font-black tracking-wider text-sm shadow-xs">
            AICTE
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Security Deposit &amp; FDR Portal
              </span>
              <span className="rounded bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                SIH26265
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Statutory Lifecycle, Verification &amp; Audit Registry (MoE, Govt. of India)
            </p>
          </div>
        </div>

        {/* Navigation & Controls */}
        <div className="flex items-center space-x-3">
          {/* Seed Demo Cases Button */}
          <button
            onClick={onSeedDemo}
            disabled={isSeeding}
            className="inline-flex items-center px-2.5 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 shadow-2xs transition disabled:opacity-50"
            title="Seeds the 6 Problem Statement benchmark scenarios (PS-1 to PS-6) and synthetic test institutions"
          >
            {isSeeding ? 'Seeding...' : '↻ Reset / Seed Demo'}
          </button>

          {/* Role Switcher */}
          <div className="flex items-center space-x-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1">
            <span className="text-[11px] font-semibold text-slate-500 pl-1.5 hidden sm:inline">Role:</span>
            <select
              value={currentRole}
              onChange={(e) => onRoleChange(e.target.value as UserRole)}
              className="rounded-md border-0 bg-white py-1 px-2 text-xs font-bold text-slate-800 shadow-2xs ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-[#0B3B60]"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Simulation Badge */}
          <div className="hidden md:flex items-center">
            <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
              [SIMULATION / CLEAN-ROOM]
            </span>
          </div>
        </div>
      </div>

      {/* Role banner */}
      <div className="bg-slate-50 border-t border-slate-100 px-4 py-1.5 sm:px-6 lg:px-8 text-[11px] flex items-center justify-between text-slate-600">
        <div>
          <span className="font-semibold text-slate-700">Authenticated Actor: </span>
          <span className="font-mono text-slate-900 font-bold">{currentRoleMeta.actorName}</span>
          <span className="text-slate-400 mx-1.5">&bull;</span>
          <span className="italic text-slate-500">{currentRoleMeta.desc}</span>
        </div>
        <div className="font-mono text-[10px] text-slate-400">
          PGlite (Wasm Postgres 16) &bull; RLS Active
        </div>
      </div>
    </header>
  );
}
