'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Sidebar, { PortalSection } from '@/components/Sidebar';
import TopHeader from '@/components/TopHeader';
import LoginScreen, { AuthUser } from '@/components/LoginScreen';
import DashboardMetrics from '@/components/DashboardMetrics';
import DepositsTable, { DepositRow } from '@/components/DepositsTable';
import DepositDetailModal from '@/components/DepositDetailModal';
import NewDepositModal from '@/components/NewDepositModal';
import RenewalModal from '@/components/RenewalModal';
import ResolveDiscrepancyModal from '@/components/ResolveDiscrepancyModal';
import RulebookModal from '@/components/RulebookModal';
import StateBadge from '@/components/StateBadge';
import { UserRole } from '@/lib/types';
import { DashboardCounts, ActionDueItem } from '@/lib/dashboard-service';

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [currentSection, setCurrentSection] = useState<PortalSection>('OVERVIEW');
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [actionsDue, setActionsDue] = useState<ActionDueItem[]>([]);
  const [deposits, setDeposits] = useState<DepositRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  // Modals
  const [selectedDepositId, setSelectedDepositId] = useState<string | null>(null);
  const [isNewDepositOpen, setIsNewDepositOpen] = useState(false);
  const [renewalDeposit, setRenewalDeposit] = useState<any>(null);
  const [discrepancyData, setDiscrepancyData] = useState<{ deposit: any; disc: any } | null>(null);
  const [isRulebookOpen, setIsRulebookOpen] = useState(false);

  // Cron & Seed
  const [isCheckingAlerts, setIsCheckingAlerts] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Check saved session
  useEffect(() => {
    const saved = localStorage.getItem('dhruva_portal_user');
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {
        localStorage.removeItem('dhruva_portal_user');
      }
    }
  }, []);

  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    localStorage.setItem('dhruva_portal_user', JSON.stringify(user));
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    localStorage.removeItem('dhruva_portal_user');
  };

  const handleRoleChange = (newRole: UserRole) => {
    if (!currentUser) return;
    const updated = { ...currentUser, role: newRole };
    setCurrentUser(updated);
    localStorage.setItem('dhruva_portal_user', JSON.stringify(updated));
  };

  // Load Dashboard Data
  const loadDashboard = useCallback(async () => {
    if (!currentUser) return;
    try {
      const params = new URLSearchParams();
      params.set('role', currentUser.role);
      params.set('userId', currentUser.id);
      if (currentUser.institutionId) {
        params.set('institutionId', currentUser.institutionId);
      }

      const res = await fetch(`/api/dashboard?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setCounts(json.counts);
        setActionsDue(json.actionsDue || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    }
  }, [currentUser]);

  // Load Deposits Registry
  const loadDeposits = useCallback(async () => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('role', currentUser.role);
      if (currentUser.institutionId) {
        params.set('institutionId', currentUser.institutionId);
      }
      if (searchQuery) params.set('q', searchQuery);
      if (selectedState) params.set('state', selectedState);
      if (minAmount) params.set('minAmount', minAmount);
      if (maxAmount) params.set('maxAmount', maxAmount);

      const res = await fetch(`/api/deposits?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setDeposits(json.deposits || []);
        setTotalCount(json.total || 0);
      }
    } catch (err) {
      console.error('Failed to load deposits:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, searchQuery, selectedState, minAmount, maxAmount]);

  useEffect(() => {
    if (currentUser) {
      loadDashboard();
      loadDeposits();
    }
  }, [currentUser, loadDashboard, loadDeposits]);

  // Handler: Run Daily Cron Check
  const handleRunDailyCheck = async () => {
    setIsCheckingAlerts(true);
    try {
      const res = await fetch('/api/cron/daily-check', { method: 'POST' });
      const json = await res.json();
      setBannerMessage(
        `Automated Daily Cron Complete: Checked ${json.result?.depositsChecked || 0} deposits. Matured: ${json.result?.maturedCount || 0}, Alerts Sent: ${json.result?.alertsGenerated || 0}, Escalated: ${json.result?.alertsEscalated || 0}.`
      );
      await loadDashboard();
      await loadDeposits();
    } catch (err: any) {
      setBannerMessage(`Daily check error: ${err.message}`);
    } finally {
      setIsCheckingAlerts(false);
    }
  };

  // Handler: Seed / Reset Demo Data
  const handleSeedDemo = async () => {
    setIsSeeding(true);
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      const json = await res.json();
      setBannerMessage(
        `DHRUVA Benchmark Dataset Initialized: ${json.demo?.depositsCount || 0} statutory test scenarios seeded (PS-1 through PS-6 ready).`
      );
      await loadDashboard();
      await loadDeposits();
    } catch (err: any) {
      setBannerMessage(`Seed error: ${err.message}`);
    } finally {
      setIsSeeding(false);
    }
  };

  // Handler: Export CSV
  const handleExportCSV = () => {
    if (!currentUser) return;
    const params = new URLSearchParams();
    params.set('role', currentUser.role);
    params.set('format', 'csv');
    if (currentUser.institutionId) params.set('institutionId', currentUser.institutionId);
    if (searchQuery) params.set('q', searchQuery);
    if (selectedState) params.set('state', selectedState);
    if (minAmount) params.set('minAmount', minAmount);
    if (maxAmount) params.set('maxAmount', maxAmount);

    window.open(`/api/deposits?${params.toString()}`, '_blank');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedState('');
    setMinAmount('');
    setMaxAmount('');
  };

  // If user is not authenticated, display official Login Screen
  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans selection:bg-amber-100">
      {/* Modern Sidebar Navigation */}
      <Sidebar
        currentSection={currentSection}
        onSelectSection={(sec) => {
          if (sec === 'RULES') {
            setIsRulebookOpen(true);
          } else {
            setCurrentSection(sec);
          }
        }}
        currentUser={currentUser}
        onRoleChange={handleRoleChange}
        onSignOut={handleSignOut}
        onOpenNewDepositModal={() => setIsNewDepositOpen(true)}
        onTriggerCron={handleRunDailyCheck}
        isCheckingAlerts={isCheckingAlerts}
        onSeedDemo={handleSeedDemo}
        isSeeding={isSeeding}
        pendingActionsCount={actionsDue.length}
        totalDepositsCount={totalCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <TopHeader user={currentUser} currentSection={currentSection} />

        <main className="p-6 sm:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {/* Notification Alert Banner */}
          {bannerMessage && (
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 text-xs text-sky-900 flex items-center justify-between shadow-2xs">
              <div className="flex items-center space-x-2.5">
                <span className="text-base">📢</span>
                <span className="font-semibold">{bannerMessage}</span>
              </div>
              <button
                onClick={() => setBannerMessage(null)}
                className="text-sky-700 hover:text-sky-900 font-bold text-sm ml-4"
              >
                &times;
              </button>
            </div>
          )}

          {/* SECTION 1: Executive Dashboard (OVERVIEW) */}
          {currentSection === 'OVERVIEW' && (
            <div className="space-y-8">
              <DashboardMetrics
                currentRole={currentUser.role}
                counts={counts}
                actionsDue={actionsDue}
                onSelectDeposit={(id) => setSelectedDepositId(id)}
                onOpenNewDepositModal={() => setIsNewDepositOpen(true)}
                onOpenRulebookModal={() => setIsRulebookOpen(true)}
                onRunDailyCheck={handleRunDailyCheck}
                isCheckingAlerts={isCheckingAlerts}
              />

              {/* Quick Preview of Deposits Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 tracking-tight">
                      Recent Deposits Registry
                    </h2>
                    <p className="text-xs text-slate-500">
                      Live statutory registry records under your role authorization
                    </p>
                  </div>
                  <button
                    onClick={() => setCurrentSection('REGISTRY')}
                    className="text-xs font-bold text-[#09233B] hover:underline flex items-center gap-1"
                  >
                    View All {totalCount} Deposits &rarr;
                  </button>
                </div>

                <DepositsTable
                  deposits={deposits.slice(0, 5)}
                  totalCount={totalCount}
                  isLoading={isLoading}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  selectedState={selectedState}
                  onStateChange={setSelectedState}
                  minAmount={minAmount}
                  onMinAmountChange={setMinAmount}
                  maxAmount={maxAmount}
                  onMaxAmountChange={setMaxAmount}
                  onSelectDeposit={(id) => setSelectedDepositId(id)}
                  onExportCSV={handleExportCSV}
                  onResetFilters={handleResetFilters}
                />
              </div>
            </div>
          )}

          {/* SECTION 2: Deposits Registry (REGISTRY) */}
          {currentSection === 'REGISTRY' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Institutional Security Deposit &amp; FDR Registry
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete statutory registry with field-level source tags, multi-criteria filters, and verified document histories.
                </p>
              </div>

              <DepositsTable
                deposits={deposits}
                totalCount={totalCount}
                isLoading={isLoading}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                selectedState={selectedState}
                onStateChange={setSelectedState}
                minAmount={minAmount}
                onMinAmountChange={setMinAmount}
                maxAmount={maxAmount}
                onMaxAmountChange={setMaxAmount}
                onSelectDeposit={(id) => setSelectedDepositId(id)}
                onExportCSV={handleExportCSV}
                onResetFilters={handleResetFilters}
              />
            </div>
          )}

          {/* SECTION 3: Priority Action Due Queue (QUEUE) */}
          {currentSection === 'QUEUE' && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Statutory Priority Action Queue for {currentUser.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Statutory deadlines, bank confirmations, discrepancy scrutiny, and pending release approvals
                  </p>
                </div>
                <span className="rounded-full bg-rose-100 px-3.5 py-1 text-xs font-bold text-rose-800 border border-rose-200">
                  {actionsDue.length} Urgent Items
                </span>
              </div>

              {actionsDue.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <span className="text-4xl block mb-2">🎉</span>
                  <p className="text-sm font-bold text-slate-700">Zero Pending Statutory Actions</p>
                  <p className="text-xs text-slate-400 mt-1">
                    All obligations and scrutiny requirements for your role are completely up to date.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {actionsDue.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedDepositId(item.depositId)}
                      className="py-4 px-3 flex items-center justify-between hover:bg-sky-50/50 cursor-pointer rounded-xl transition duration-150"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold font-mono text-xs text-slate-900 hover:text-[#09233B]">
                            {item.referenceNumber}
                          </span>
                          <StateBadge state={item.currentState} />
                          <span
                            className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                              item.urgency === 'HIGH'
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {item.urgency}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800">{item.actionTitle}</p>
                        <p className="text-[11px] text-slate-400">{item.institutionName}</p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDepositId(item.depositId);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-[#09233B] text-white text-xs font-semibold hover:bg-[#061828] transition shadow-2xs"
                      >
                        Open Scrutiny &rarr;
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 4: Interactive 14-State Lifecycle Machine (LIFECYCLE) */}
          {currentSection === 'LIFECYCLE' && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  AICTE Statutory Security Deposit Lifecycle State Machine (14 States &bull; 20 Transitions)
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enforced concurrently in application logic and PostgreSQL database triggers (<code className="text-[#09233B] font-mono font-bold">trg_deposit_state_transition</code>).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                {/* Phase 1 */}
                <div className="p-5 rounded-2xl border border-amber-200 bg-amber-50/40 space-y-3">
                  <span className="font-bold text-amber-900 uppercase tracking-wider text-[10px]">
                    Phase 1: Ingestion
                  </span>
                  <div className="space-y-2">
                    <div className="font-bold text-amber-950 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      Demanded
                    </div>
                    <p className="text-[11px] text-slate-600 pl-3.5">
                      Statutory FDR demanded from institute based on APH requirements.
                    </p>
                    <div className="font-bold text-sky-950 flex items-center gap-1.5 pt-1">
                      <span className="h-2 w-2 rounded-full bg-sky-500" />
                      Furnished
                    </div>
                    <p className="text-[11px] text-slate-600 pl-3.5">
                      Instrument receipt uploaded with magic-bytes inspection &amp; SHA-256 hash.
                    </p>
                  </div>
                </div>

                {/* Phase 2 */}
                <div className="p-5 rounded-2xl border border-sky-200 bg-sky-50/40 space-y-3">
                  <span className="font-bold text-sky-900 uppercase tracking-wider text-[10px]">
                    Phase 2: Scrutiny
                  </span>
                  <div className="space-y-2">
                    <div className="font-bold text-rose-950 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      Discrepancy
                    </div>
                    <p className="text-[11px] text-slate-600 pl-3.5">
                      Mismatch detected. Verification blocked until officer resolves with certified note.
                    </p>
                    <div className="font-bold text-teal-950 flex items-center gap-1.5 pt-1">
                      <span className="h-2 w-2 rounded-full bg-teal-500" />
                      Verified
                    </div>
                    <p className="text-[11px] text-slate-600 pl-3.5">
                      Bank confirmation verified or certified by scrutinizing officer.
                    </p>
                  </div>
                </div>

                {/* Phase 3 */}
                <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3">
                  <span className="font-bold text-emerald-900 uppercase tracking-wider text-[10px]">
                    Phase 3: Active Lock-in
                  </span>
                  <div className="space-y-2">
                    <div className="font-bold text-emerald-950 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Active &rarr; Expiring
                    </div>
                    <p className="text-[11px] text-slate-600 pl-3.5">
                      Locked for 10-year statutory tenure. Tiered reminder alerts at 60d, 30d, 7d.
                    </p>
                    <div className="font-bold text-indigo-950 flex items-center gap-1.5 pt-1">
                      <span className="h-2 w-2 rounded-full bg-indigo-500" />
                      Matured
                    </div>
                    <p className="text-[11px] text-slate-600 pl-3.5">
                      Reached statutory maturity date. Eligible for renewal chain or authorized release.
                    </p>
                  </div>
                </div>

                {/* Phase 4 */}
                <div className="p-5 rounded-2xl border border-purple-200 bg-purple-50/40 space-y-3">
                  <span className="font-bold text-purple-900 uppercase tracking-wider text-[10px]">
                    Phase 4: Discharge
                  </span>
                  <div className="space-y-2">
                    <div className="font-bold text-purple-950 flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-purple-500" />
                      Release Requested &rarr; Cleared
                    </div>
                    <p className="text-[11px] text-slate-600 pl-3.5">
                      Clearance cells A, B, C verified. Separation of duties strictly enforced.
                    </p>
                    <div className="font-bold text-slate-900 flex items-center gap-1.5 pt-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-600" />
                      Approved &rarr; Released
                    </div>
                    <p className="text-[11px] text-slate-600 pl-3.5">
                      Refund quote frozen permanently. Dual approval required on deposits &gt; &#8377;50L.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
                <span className="font-bold text-slate-900">Terminal &amp; Renewal States:</span>
                <p className="text-slate-600 text-[11px] leading-relaxed">
                  • <span className="font-bold text-slate-800">Renewal pending</span>: Parent FDR waiting for replacement instrument verification. Alerts halt automatically.
                  <br />
                  • <span className="font-bold text-slate-800">Superseded</span>: Parent FDR replaced by newly verified FDR instrument. Terminal state.
                  <br />
                  • <span className="font-bold text-slate-800">Released</span>: Deposit obligation legally discharged following clearance &amp; dual approval. Terminal state.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <DepositDetailModal
        depositId={selectedDepositId}
        currentUser={currentUser}
        currentRole={currentUser.role}
        onClose={() => setSelectedDepositId(null)}
        onRefresh={() => {
          loadDashboard();
          loadDeposits();
        }}
        onOpenRenewal={(dep) => {
          setRenewalDeposit(dep);
          setSelectedDepositId(null);
        }}
        onOpenDiscrepancy={(dep, disc) => {
          setDiscrepancyData({ deposit: dep, disc });
          setSelectedDepositId(null);
        }}
      />

      <NewDepositModal
        isOpen={isNewDepositOpen}
        onClose={() => setIsNewDepositOpen(false)}
        onSuccess={() => {
          loadDashboard();
          loadDeposits();
          setBannerMessage('New FDR instrument successfully submitted in Furnished state.');
        }}
      />

      <RenewalModal
        deposit={renewalDeposit}
        onClose={() => setRenewalDeposit(null)}
        onSuccess={() => {
          loadDashboard();
          loadDeposits();
          setBannerMessage('Renewal chain successfully initiated. Parent FDR set to Renewal pending.');
        }}
      />

      <ResolveDiscrepancyModal
        deposit={discrepancyData?.deposit}
        discrepancy={discrepancyData?.disc}
        onClose={() => setDiscrepancyData(null)}
        onSuccess={() => {
          loadDashboard();
          loadDeposits();
          setBannerMessage('Discrepancy successfully resolved by officer. Deposit returned to Furnished.');
        }}
      />

      <RulebookModal
        isOpen={isRulebookOpen}
        currentRole={currentUser.role}
        onClose={() => setIsRulebookOpen(false)}
      />
    </div>
  );
}
