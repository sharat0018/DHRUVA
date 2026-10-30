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
  badgeStyle: string;
  dotColor: string;
  icon: string;
  defaultEmail: string;
}[] = [
  {
    role: 'INSTITUTION_USER',
    title: 'Technical Institution',
    subtitle: 'Registrar & Authorized Signatory, Apex Institute',
    badge: 'Submit & Track',
    badgeStyle: 'bg-[#EEF3F9] text-[#1F497D] border-[#D2DFEE]',
    dotColor: 'bg-[#1F497D]',
    icon: '🎓',
    defaultEmail: 'institution@apex.edu',
  },
  {
    role: 'REGIONAL_OFFICER',
    title: 'Regional Office Directorate',
    subtitle: 'Sh. P. K. Verma, Northern Regional Office',
    badge: 'Regional Scrutiny',
    badgeStyle: 'bg-[#FFF8E6] text-[#7A4D05] border-[#F9DC96]',
    dotColor: 'bg-[#E87A2E]',
    icon: '🏛️',
    defaultEmail: 'regional.officer@aicte.gov.in',
  },
  {
    role: 'VERIFICATION_OFFICER',
    title: 'Bank Verification Cell',
    subtitle: 'Smt. Anjali Roy, Verification Directorate',
    badge: 'Bank Confirmation',
    badgeStyle: 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2]',
    dotColor: 'bg-[#107E3E]',
    icon: '🔍',
    defaultEmail: 'verifier@aicte.gov.in',
  },
  {
    role: 'RELEASE_APPROVER',
    title: 'Statutory Release Authority',
    subtitle: 'Member Secretary / Dual Approver Bureau',
    badge: 'Release Clearance',
    badgeStyle: 'bg-[#F2EDFD] text-[#472288] border-[#D3C4F8]',
    dotColor: 'bg-[#6B46C1]',
    icon: '✍️',
    defaultEmail: 'approver1@aicte.gov.in',
  },
  {
    role: 'AICTE_ADMINISTRATOR',
    title: 'AICTE Headquarters Admin',
    subtitle: 'Dr. R. K. Sharma, Rules & Policy Bureau',
    badge: 'Policy & Handbooks',
    badgeStyle: 'bg-[#FDF0F0] text-[#8B1E1E] border-[#F5BEBE]',
    dotColor: 'bg-[#C53030]',
    icon: '⚙️',
    defaultEmail: 'admin@aicte.gov.in',
  },
  {
    role: 'AUDITOR',
    title: 'Statutory Audit Wing',
    subtitle: 'CAG & Parliamentary Scrutiny Inspector',
    badge: 'Statutory Oversight',
    badgeStyle: 'bg-[#EEF3F9] text-[#595959] border-[#D2DFEE]',
    dotColor: 'bg-[#595959]',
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
    <div className="min-h-screen bg-[#EEF3F9] flex flex-col justify-between font-sans selection:bg-[#E87A2E]/20 text-[#262626]">
      {/* Official Government of India Header Ribbon */}
      <header className="bg-[#1F497D] text-white text-[12px] py-2 px-4 sm:px-8 border-b border-[#16365C] shadow-xs flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 font-semibold tracking-wide">
            <span aria-hidden="true">🇮🇳</span>
            <span>भारत सरकार</span>
            <span className="text-white/40">|</span>
            <span className="text-white/90">Government of India</span>
          </div>
          <span className="hidden md:inline text-white/40">•</span>
          <span className="hidden md:inline text-white/80 font-normal">
            शिक्षा मंत्रालय | Ministry of Education
          </span>
        </div>
        <div className="flex items-center space-x-3 text-[12px] text-white/80">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20 text-white font-medium">
            <span className="h-2 w-2 rounded-full bg-[#E87A2E]" aria-hidden="true" />
            Statutory Digital Portal
          </span>
        </div>
      </header>

      {/* Main Authentication Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-5xl bg-white rounded-xl shadow-lg border border-[#D2DFEE] overflow-hidden flex flex-col md:flex-row">
          
          {/* Left Hero Panel: DHRUVA Portal Identity */}
          <div className="md:w-5/12 bg-gradient-to-b from-[#1F497D] to-[#16365C] p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="space-y-6 relative z-10">
              {/* Emblem / Branding */}
              <div className="flex items-center space-x-4">
                <div className="h-16 w-16 rounded-xl bg-[#E87A2E] flex flex-col items-center justify-center text-white shadow-md shrink-0">
                  <span className="text-2xl font-bold tracking-tight leading-none">ध्रुव</span>
                  <span className="text-[9px] font-bold tracking-widest text-white/95 uppercase">AICTE</span>
                </div>
                <div>
                  <div className="text-[12px] text-[#E87A2E] font-semibold tracking-wider uppercase">
                    National Statutory System
                  </div>
                  <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-white font-serif leading-[1.2]">
                    DHRUVA
                  </h1>
                </div>
              </div>

              <div className="pt-4 border-t border-white/15">
                <h2 className="text-[16px] font-semibold text-white/95 leading-snug">
                  अखिल भारतीय तकनीकी शिक्षा परिषद
                  <br />
                  <span className="text-white text-[18px] font-bold">
                    Security Deposit &amp; FDR Management Portal
                  </span>
                </h2>
                <p className="text-[14px] text-white/80 mt-3 leading-relaxed max-w-[65ch]">
                  Statutory management for security deposits and bank Fixed Deposit Receipts (FDRs) across AICTE approved technical institutions nationwide.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-lg bg-white/10 border border-white/15">
                  <div className="text-[#E87A2E] font-bold text-[13px]">🏛️ Governed</div>
                  <div className="text-[12px] text-white/80 mt-0.5">APH Traceable Rules</div>
                </div>
                <div className="p-3 rounded-lg bg-white/10 border border-white/15">
                  <div className="text-white font-bold text-[13px]">🔒 Tamper-Proof</div>
                  <div className="text-[12px] text-white/80 mt-0.5">Cryptographic Audit</div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/15 text-[12px] text-white/70 flex items-center justify-between">
              <span>Approval Process Handbook</span>
              <span className="text-white font-semibold">v2024-27 Active</span>
            </div>
          </div>

          {/* Right Panel: Role Selectors & Login Form */}
          <div className="md:w-7/12 p-6 sm:p-10 flex flex-col justify-between bg-white">
            <div>
              <div className="flex items-center justify-between border-b border-[#EEF3F9] pb-4">
                <div>
                  <h3 className="text-[20px] font-bold text-[#262626] tracking-tight font-serif">
                    Official Portal Sign-In
                  </h3>
                  <p className="text-[13px] text-[#595959] mt-0.5">
                    Select your statutory role to access authorized functions
                  </p>
                </div>

                <div className="flex items-center bg-[#EEF3F9] p-1 rounded-lg text-[13px] font-semibold border border-[#D2DFEE]">
                  <button
                    onClick={() => setActiveTab('QUICK')}
                    className={`px-3 py-1.5 rounded-md transition min-h-[36px] ${
                      activeTab === 'QUICK'
                        ? 'bg-[#1F497D] text-white shadow-xs font-bold'
                        : 'text-[#595959] hover:text-[#262626]'
                    }`}
                  >
                    1-Click Roles
                  </button>
                  <button
                    onClick={() => setActiveTab('MANUAL')}
                    className={`px-3 py-1.5 rounded-md transition min-h-[36px] ${
                      activeTab === 'MANUAL'
                        ? 'bg-[#1F497D] text-white shadow-xs font-bold'
                        : 'text-[#595959] hover:text-[#262626]'
                    }`}
                  >
                    Credentials
                  </button>
                </div>
              </div>

              {error && (
                <div className="mt-4 p-3.5 rounded-lg bg-[#FDF0F0] border border-[#F5BEBE] text-[13px] text-[#8B1E1E] flex items-center justify-between">
                  <span className="font-medium">• {error}</span>
                  <button
                    onClick={() => setError(null)}
                    className="font-bold text-base ml-2 text-[#8B1E1E] hover:text-black p-1"
                    aria-label="Dismiss error"
                  >
                    &times;
                  </button>
                </div>
              )}

              {/* 1-Click Persona Access Cards */}
              {activeTab === 'QUICK' && (
                <div className="mt-5 space-y-3">
                  <p className="text-[13px] font-medium text-[#595959]">
                    Select any statutory designation below to initialize an authorized session:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                    {ROLES_META.map((r) => (
                      <button
                        key={r.role}
                        disabled={loading}
                        onClick={() => handleQuickLogin(r.role)}
                        className="p-3.5 text-left rounded-lg border border-[#D2DFEE] bg-white hover:bg-[#EEF3F9]/60 hover:border-[#1F497D] transition duration-150 group flex flex-col justify-between shadow-2xs hover:shadow-xs disabled:opacity-50 min-h-[44px]"
                      >
                        <div className="flex items-start space-x-3">
                          <span className="text-2xl p-2 rounded-lg bg-[#EEF3F9] border border-[#D2DFEE] shrink-0" aria-hidden="true">
                            {r.icon}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-[15px] font-semibold text-[#262626] group-hover:text-[#1F497D] truncate">
                              {r.title}
                            </div>
                            <div className="text-[13px] text-[#595959] line-clamp-1 mt-0.5">
                              {r.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#EEF3F9]">
                          <span className={`inline-flex items-center h-[24px] px-2 rounded-full text-[12px] font-semibold border ${r.badgeStyle}`}>
                            <span className={`h-1.5 w-1.5 rounded-full mr-1.5 ${r.dotColor}`} aria-hidden="true" />
                            {r.badge}
                          </span>
                          <span className="text-[13px] font-semibold text-[#1F497D] opacity-0 group-hover:opacity-100 transition duration-150 flex items-center gap-1">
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
                <form onSubmit={handleManualLogin} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="login-email" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                      Designated Official Email
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. regional.officer@aicte.gov.in"
                      className="w-full h-11 rounded-lg border border-[#D9E2EC] bg-white px-3 text-[14px] text-[#262626] focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 outline-none transition"
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                      Statutory Access Password
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full h-11 rounded-lg border border-[#D9E2EC] bg-white px-3 text-[14px] text-[#262626] focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 outline-none transition"
                    />
                  </div>

                  <div className="rounded-lg bg-[#EEF3F9] p-3.5 border border-[#D2DFEE] text-[13px] text-[#595959] space-y-1">
                    <span className="font-semibold text-[#262626]">Demo Passwords Reference:</span>
                    <p>• Regional Officer: <code className="text-[#1F497D] font-semibold">Regional@AICTE2025!</code></p>
                    <p>• AICTE Admin: <code className="text-[#1F497D] font-semibold">Admin@AICTE2025!</code></p>
                    <p>• Institution: <code className="text-[#1F497D] font-semibold">Inst@AICTE2025!</code></p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-lg bg-[#1F497D] text-white font-bold text-[14px] hover:bg-[#16365C] transition shadow-xs disabled:opacity-50"
                  >
                    {loading ? 'Authenticating...' : 'Sign In to DHRUVA Portal'}
                  </button>
                </form>
              )}
            </div>

            <div className="pt-4 mt-6 border-t border-[#EEF3F9] flex items-center justify-between text-[13px] text-[#595959]">
              <span className="font-medium">AICTE DHRUVA Portal</span>
              <span className="text-[#595959]">All India Council for Technical Education</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#D2DFEE] py-3 text-center text-[13px] text-[#595959]">
        <p>
          DHRUVA (ध्रुव) &bull; AICTE Institutional Security Deposit and FDR Management Portal &bull; Ministry of Education, Govt. of India
        </p>
      </footer>
    </div>
  );
}
