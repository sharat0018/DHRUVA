'use client';

import React, { useState } from 'react';
import { UserRole } from '@/lib/types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  institutionId?: string;
  institutionName?: string;
  institutionCode?: string;
}

interface LoginScreenProps {
  onLoginSuccess: (user: AuthUser) => void;
}

const ROLES_META: {
  role: UserRole;
  title: string;
  subtitle: string;
  badge: string;
  badgeColor: string;
  icon: string;
  defaultEmail: string;
}[] = [
  {
    role: 'INSTITUTION_USER',
    title: 'Institution User',
    subtitle: 'Registrar, Apex Institute of Technology',
    badge: 'Submit & Renew',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: '🎓',
    defaultEmail: 'institution@apex.edu',
  },
  {
    role: 'REGIONAL_OFFICER',
    title: 'Regional Officer',
    subtitle: 'Sh. P. K. Verma, Northern Regional Office (RO)',
    badge: 'Scrutiny & Discrepancies',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: '🏛️',
    defaultEmail: 'regional.officer@aicte.gov.in',
  },
  {
    role: 'VERIFICATION_OFFICER',
    title: 'Verification Officer',
    subtitle: 'Smt. Anjali Roy, Verification Directorate',
    badge: 'Bank SFMS Confirmation',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: '🔍',
    defaultEmail: 'verifier@aicte.gov.in',
  },
  {
    role: 'RELEASE_APPROVER',
    title: 'Release Approver',
    subtitle: 'Member Secretary / Dual Approver Wing',
    badge: 'Clearances & Dual Approval',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: '✍️',
    defaultEmail: 'approver1@aicte.gov.in',
  },
  {
    role: 'AICTE_ADMINISTRATOR',
    title: 'AICTE Administrator',
    subtitle: 'Dr. R. K. Sharma, HQ Rules & Policy Bureau',
    badge: 'APH Handbook Versions',
    badgeColor: 'bg-red-100 text-red-800 border-red-200',
    icon: '⚙️',
    defaultEmail: 'admin@aicte.gov.in',
  },
  {
    role: 'AUDITOR',
    title: 'Statutory Auditor',
    subtitle: 'CAG / Statutory Audit Inspection Wing',
    badge: 'Immutable Audit Access',
    badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
    icon: '⚖️',
    defaultEmail: 'auditor@aicte.gov.in',
  },
];

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState('regional.officer@aicte.gov.in');
  const [password, setPassword] = useState('Regional@AICTE2025!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'QUICK' | 'MANUAL'>('QUICK');

  const handleQuickLogin = async (role: UserRole) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quickRole: role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to authenticate');
      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid credentials');
      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-sky-50/50 to-slate-200 flex flex-col justify-between font-sans">
      {/* Top Government Ribbon */}
      <div className="bg-[#0B3B60] text-white text-[11px] py-1.5 px-4 sm:px-8 border-b border-sky-900 shadow-xs flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span className="font-bold tracking-wide">भारत सरकार | Government of India</span>
          <span className="text-sky-300">&bull;</span>
          <span className="hidden sm:inline text-sky-200">शिक्षा मंत्रालय | Ministry of Education</span>
        </div>
        <div className="flex items-center space-x-3 text-sky-200 text-[10px]">
          <span>Smart India Hackathon (SIH26265)</span>
          <span className="bg-sky-700/80 px-2 py-0.5 rounded text-white font-mono font-semibold">
            GovTech Secured
          </span>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 my-4">
        <div className="w-full max-w-4xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col md:flex-row">
          
          {/* Left Hero Panel: Government Seal & Statutory Mission */}
          <div className="md:w-5/12 bg-gradient-to-b from-[#0B3B60] via-[#082b47] to-[#041a2e] p-8 text-white flex flex-col justify-between relative overflow-hidden">
            {/* Background Decorative Rings */}
            <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-sky-500/10 pointer-events-none blur-2xl"></div>
            <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-amber-500/10 pointer-events-none blur-2xl"></div>

            <div className="space-y-6 relative z-10">
              <div className="flex items-center space-x-3">
                <div className="h-14 w-14 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white font-black text-xl shadow-inner">
                  AICTE
                </div>
                <div>
                  <h1 className="text-lg font-extrabold tracking-tight leading-tight">
                    अखिल भारतीय तकनीकी शिक्षा परिषद
                  </h1>
                  <p className="text-xs text-sky-200 font-medium">
                    All India Council for Technical Education
                  </p>
                </div>
              </div>

              <div className="border-t border-sky-800/80 pt-4">
                <div className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold tracking-wider uppercase border border-amber-400/30">
                  Statutory Portal &bull; SIH26265
                </div>
                <h2 className="text-base font-bold mt-2 text-white">
                  Security Deposit &amp; FDR Management Registry
                </h2>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  A clean-room, auditable national platform managing institutional Fixed Deposit Receipts across their entire lifecycle: Demand, Scrutiny, Verification, Renewal, and Clearance.
                </p>
              </div>

              <div className="space-y-2 text-xs text-slate-300 pt-2">
                <div className="flex items-center space-x-2">
                  <span className="text-emerald-400 font-bold">&check;</span>
                  <span>14 Strictly Governed Lifecycle States</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-emerald-400 font-bold">&check;</span>
                  <span>Approval Process Handbook (APH) Rule Engine</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-emerald-400 font-bold">&check;</span>
                  <span>Database-Enforced Separation of Duties</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-emerald-400 font-bold">&check;</span>
                  <span>Append-Only Immutable Audit Trail</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-sky-800/60 text-[11px] text-slate-400 flex items-center justify-between">
              <span>PostgreSQL 16 Engine Active</span>
              <span className="font-mono text-sky-300">WASM / RLS Guarded</span>
            </div>
          </div>

          {/* Right Panel: Role Selectors & Login Form */}
          <div className="md:w-7/12 p-6 sm:p-8 flex flex-col justify-between bg-white">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Statutory Portal Authentication
                  </h3>
                  <p className="text-xs text-slate-500">
                    Select your official role to access authorized functions
                  </p>
                </div>

                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
                  <button
                    onClick={() => setActiveTab('QUICK')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      activeTab === 'QUICK' ? 'bg-white text-[#0B3B60] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    1-Click Roles
                  </button>
                  <button
                    onClick={() => setActiveTab('MANUAL')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      activeTab === 'MANUAL' ? 'bg-white text-[#0B3B60] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Password Login
                  </button>
                </div>
              </div>

              {error && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between">
                  <span>&bull; {error}</span>
                  <button onClick={() => setError(null)} className="font-bold text-sm ml-2">
                    &times;
                  </button>
                </div>
              )}

              {/* TAB 1: Quick Role Selector (Evaluator Friendly) */}
              {activeTab === 'QUICK' && (
                <div className="mt-4 space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                  <p className="text-[11px] text-slate-500 font-medium">
                    Select any statutory persona below to authenticate instantly with appropriate role permissions:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {ROLES_META.map((r) => (
                      <button
                        key={r.role}
                        disabled={loading}
                        onClick={() => handleQuickLogin(r.role)}
                        className="p-3 text-left rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-sky-50/80 hover:border-sky-300 transition group flex flex-col justify-between shadow-2xs hover:shadow-xs disabled:opacity-50"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center space-x-2">
                            <span className="text-xl">{r.icon}</span>
                            <div>
                              <div className="text-xs font-bold text-slate-900 group-hover:text-[#0B3B60]">
                                {r.title}
                              </div>
                              <div className="text-[10px] text-slate-500 line-clamp-1">
                                {r.subtitle}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${r.badgeColor}`}>
                            {r.badge}
                          </span>
                          <span className="text-[11px] font-bold text-[#0B3B60] opacity-0 group-hover:opacity-100 transition">
                            Login &rarr;
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: Manual Credentials Form */}
              {activeTab === 'MANUAL' && (
                <form onSubmit={handleManualLogin} className="mt-4 space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Official Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. regional.officer@aicte.gov.in"
                      className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-[#0B3B60] focus:ring-1 focus:ring-[#0B3B60]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800 focus:border-[#0B3B60] focus:ring-1 focus:ring-[#0B3B60]"
                    />
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                    <span className="font-semibold text-slate-800">Demo Accounts Passwords:</span>
                    <p>&bull; RO: <code className="text-[#0B3B60] font-bold">Regional@AICTE2025!</code></p>
                    <p>&bull; Admin: <code className="text-[#0B3B60] font-bold">Admin@AICTE2025!</code></p>
                    <p>&bull; Institution: <code className="text-[#0B3B60] font-bold">Inst@AICTE2025!</code></p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-lg bg-[#0B3B60] text-white font-bold text-xs hover:bg-[#082b47] transition shadow-xs disabled:opacity-50"
                  >
                    {loading ? 'Authenticating...' : 'Sign In to Portal'}
                  </button>
                </form>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>SIH26265 Prototype &bull; Clean-Room</span>
              <span className="text-amber-800 font-semibold">[SIMULATED ADAPTER READY]</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-slate-200/60 border-t border-slate-200 py-3 text-center text-xs text-slate-600">
        <p>
          AICTE Security Deposit and FDR Portal &bull; SIH26265 &bull; Ministry of Education, Govt. of India
        </p>
      </div>
    </div>
  );
}

