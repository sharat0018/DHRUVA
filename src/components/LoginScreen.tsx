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
    title: 'Technical Institution',
    subtitle: 'Registrar & Authorized Signatory, Apex Institute',
    badge: 'Submit & Track',
    badgeColor: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: '🎓',
    defaultEmail: 'institution@apex.edu',
  },
  {
    role: 'REGIONAL_OFFICER',
    title: 'Regional Office Directorate',
    subtitle: 'Sh. P. K. Verma, Northern Regional Office',
    badge: 'Regional Scrutiny',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: '🏛️',
    defaultEmail: 'regional.officer@aicte.gov.in',
  },
  {
    role: 'VERIFICATION_OFFICER',
    title: 'Bank Verification Cell',
    subtitle: 'Smt. Anjali Roy, Verification Directorate',
    badge: 'Instrument Confirmation',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: '🔍',
    defaultEmail: 'verifier@aicte.gov.in',
  },
  {
    role: 'RELEASE_APPROVER',
    title: 'Statutory Release Authority',
    subtitle: 'Member Secretary / Dual Approver Bureau',
    badge: 'Release Clearance',
    badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
    icon: '✍️',
    defaultEmail: 'approver1@aicte.gov.in',
  },
  {
    role: 'AICTE_ADMINISTRATOR',
    title: 'AICTE Headquarters Admin',
    subtitle: 'Dr. R. K. Sharma, Rules & Policy Bureau',
    badge: 'Policy & Handbooks',
    badgeColor: 'bg-rose-50 text-rose-800 border-rose-200',
    icon: '⚙️',
    defaultEmail: 'admin@aicte.gov.in',
  },
  {
    role: 'AUDITOR',
    title: 'Statutory Audit Wing',
    subtitle: 'CAG & Parliamentary Scrutiny Inspector',
    badge: 'Statutory Oversight',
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
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between font-sans selection:bg-amber-100">
      {/* Official Government of India Header Ribbon */}
      <header className="bg-[#09233B] text-white text-xs py-2 px-4 sm:px-8 border-b border-[#0D3356] shadow-sm flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 font-semibold tracking-wide">
            <span>🇮🇳</span>
            <span>भारत सरकार</span>
            <span className="text-slate-400 font-normal">|</span>
            <span className="text-slate-200">Government of India</span>
          </div>
          <span className="hidden md:inline text-slate-500">•</span>
          <span className="hidden md:inline text-slate-300 font-normal">
            शिक्षा मंत्रालय | Ministry of Education
          </span>
        </div>
        <div className="flex items-center space-x-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800/80 border border-slate-700 text-slate-200 font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Statutory Digital Portal
          </span>
        </div>
      </header>

      {/* Main Authentication Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-5xl bg-white rounded-2xl shadow-xl border border-slate-200/90 overflow-hidden flex flex-col md:flex-row">
          
          {/* Left Hero Panel: DHRUVA Portal Identity */}
          <div className="md:w-5/12 bg-gradient-to-b from-[#09233B] via-[#0B2C4C] to-[#061828] p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

            <div className="space-y-6 relative z-10">
              {/* Emblem / Branding */}
              <div className="flex items-center space-x-3.5">
                <div className="h-14 w-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex flex-col items-center justify-center text-white shadow-inner">
                  <span className="text-xl font-black tracking-tight text-amber-400">ध्रुव</span>
                  <span className="text-[9px] font-bold tracking-widest text-slate-300 uppercase">AICTE</span>
                </div>
                <div>
                  <div className="text-xs text-amber-400 font-semibold tracking-wider uppercase">
                    National Statutory System
                  </div>
                  <h1 className="text-2xl font-black tracking-tight text-white">
                    DHRUVA
                  </h1>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-700/60">
                <h2 className="text-sm font-semibold text-slate-200 leading-snug">
                  अखिल भारतीय तकनीकी शिक्षा परिषद
                  <br />
                  <span className="text-white text-base font-bold">
                    Security Deposit &amp; FDR Management Portal
                  </span>
                </h2>
                <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                  DHRUVA governs the end-to-end statutory lifecycle of institutional security deposits, bank-issued Fixed Deposit Receipts (FDRs), validity periods, renewals, and conditional discharge for approved technical institutions nationwide.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-amber-400 font-bold text-xs">🏛️ Governed</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">APH Traceable Rules</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                  <div className="text-emerald-400 font-bold text-xs">🔒 Tamper-Proof</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">Cryptographic Hashes</div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-700/50 text-[11px] text-slate-400 flex items-center justify-between">
              <span>Approval Process Handbook Gateway</span>
              <span className="text-slate-200 font-semibold">v2024-27 Active</span>
            </div>
          </div>

          {/* Right Panel: Role Selectors & Login Form */}
          <div className="md:w-7/12 p-6 sm:p-10 flex flex-col justify-between bg-white">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                    Official Portal Sign-In
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select your statutory role to access authorized functions
                  </p>
                </div>

                <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                  <button
                    onClick={() => setActiveTab('QUICK')}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      activeTab === 'QUICK'
                        ? 'bg-white text-[#09233B] shadow-xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1-Click Roles
                  </button>
                  <button
                    onClick={() => setActiveTab('MANUAL')}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      activeTab === 'MANUAL'
                        ? 'bg-white text-[#09233B] shadow-xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Credentials
                  </button>
                </div>
              </div>

              {error && (
                <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center justify-between">
                  <span className="font-medium">• {error}</span>
                  <button
                    onClick={() => setError(null)}
                    className="font-bold text-sm ml-2 text-rose-600 hover:text-rose-900"
                  >
                    &times;
                  </button>
                </div>
              )}

              {/* 1-Click Persona Access Cards */}
              {activeTab === 'QUICK' && (
                <div className="mt-5 space-y-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Select any statutory designation below to initialize an authorized session:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                    {ROLES_META.map((r) => (
                      <button
                        key={r.role}
                        disabled={loading}
                        onClick={() => handleQuickLogin(r.role)}
                        className="p-3.5 text-left rounded-xl border border-slate-200/90 bg-slate-50/60 hover:bg-sky-50/60 hover:border-sky-300 transition duration-150 group flex flex-col justify-between shadow-2xs hover:shadow-xs disabled:opacity-50"
                      >
                        <div className="flex items-start space-x-2.5">
                          <span className="text-2xl p-1.5 rounded-lg bg-white border border-slate-200 shadow-2xs">
                            {r.icon}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-bold text-slate-900 group-hover:text-[#09233B] truncate">
                              {r.title}
                            </div>
                            <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {r.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-200/60">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${r.badgeColor}`}>
                            {r.badge}
                          </span>
                          <span className="text-xs font-bold text-[#09233B] opacity-0 group-hover:opacity-100 transition duration-150 flex items-center gap-0.5">
                            Enter &rarr;
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Manual Password Login */}
              {activeTab === 'MANUAL' && (
                <form onSubmit={handleManualLogin} className="mt-5 space-y-4 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Designated Official Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. regional.officer@aicte.gov.in"
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-[#09233B] focus:ring-2 focus:ring-[#09233B]/10 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1.5">
                      Statutory Access Password
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-[#09233B] focus:ring-2 focus:ring-[#09233B]/10 outline-none"
                    />
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                    <span className="font-bold text-slate-800">Demo Passwords Reference:</span>
                    <p>• Regional Officer: <code className="text-[#09233B] font-semibold">Regional@AICTE2025!</code></p>
                    <p>• AICTE Admin: <code className="text-[#09233B] font-semibold">Admin@AICTE2025!</code></p>
                    <p>• Institution: <code className="text-[#09233B] font-semibold">Inst@AICTE2025!</code></p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-[#09233B] text-white font-bold text-xs hover:bg-[#061828] transition shadow-xs disabled:opacity-50"
                  >
                    {loading ? 'Authenticating...' : 'Sign In to DHRUVA Portal'}
                  </button>
                </form>
              )}
            </div>

            <div className="pt-4 mt-6 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-medium">AICTE DHRUVA Portal</span>
              <span className="text-slate-400">All India Council for Technical Education</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-200/70 border-t border-slate-200 py-3 text-center text-xs text-slate-600">
        <p>
          DHRUVA (ध्रुव) &bull; AICTE Institutional Security Deposit and FDR Management Portal &bull; Ministry of Education, Govt. of India
        </p>
      </footer>
    </div>
  );
}
