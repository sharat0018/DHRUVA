'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '@/components/Navbar';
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
  const [activePortalTab, setActivePortalTab] = useState<'REGISTRY' | 'QUEUE' | 'LIFECYCLE' | 'RULES'>('REGISTRY');
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [actionsDue, setActionsDue] = useState<ActionDueItem[]>([]);
  const [deposits, setDeposits] = useState<DepositRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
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

  // Cron & Seed states
  const [isCheckingAlerts, setIsCheckingAlerts] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // Check saved session
  useEffect(() => {
    const saved = localStorage.getItem('aicte_portal_user');
    if (saved) {
      try {
        setCurrentUser(JSON.parse(saved));
      } catch {
        localStorage.removeItem('aicte_portal_user');
      }
    }
  }, []);

  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    localStorage.setItem('aicte_portal_user', JSON.stringify(user));
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    localStorage.removeItem('aicte_portal_user');
  };

  const handleRoleChange = (newRole: UserRole) => {
    if (!currentUser) return;
    const updated = { ...currentUser, role: newRole };
    setCurrentUser(updated);
    localStorage.setItem('aicte_portal_user', JSON.stringify(updated));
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
        `Daily Cron Complete: Checked ${json.result?.depositsChecked || 0} deposits. Matured: ${json.result?.maturedCount || 0}, Alerts Sent: ${json.result?.alertsGenerated || 0}, Escalated: ${json.result?.alertsEscalated || 0}.`
      );
      await loadDashboard();
      await loadDeposits();
    } catch (err: any) {
      setBannerMessage(`Cron failed: ${err.message}`);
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
        `Demo Dataset Initialized: ${json.demo?.depositsCount || 0} benchmark scenarios seeded. PS-1 through PS-6 ready for evaluation.`
      );
      await loadDashboard();
      await loadDeposits();
    } catch (err: any) {
      setBannerMessage(`Seed failed: ${err.message}`);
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

  // If user is not logged in, show the Login Screen
  if (!currentUser) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      <Navbar
        user={currentUser}
        onRoleChange={handleRoleChange}
        onSignOut={handleSignOut}
        onSeedDemo={handleSeedDemo}
        isSeeding={isSeeding}
        onTriggerCron={handleRunDailyCheck}
        isCheckingAlerts={isCheckingAlerts}
      />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Banner Notification */}
        {bannerMessage && (
          <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5 text-xs text-sky-900 flex items-center justify-between shadow-xs">
            <div className="flex items-center space-x-2">
              <span className="text-sky-700 font-bold">&bull;</span>
              <span className="font-medium">{bannerMessage}</span>
            </div>
            <button
              onClick={() => setBannerMessage(null)}
              className="text-sky-700 hover:text-sky-900 font-bold text-sm ml-4"
            >
              &times;
            </button>
          </div>
        )}

        {/* Dashboard Metrics and Scrutiny Summary */}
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

        {/* Section Navigation Tabs */}
        <div className="flex items-center space-x-2 border-b border-slate-200 text-xs font-bold text-slate-600">
          <button
            onClick={() => setActivePortalTab('REGISTRY')}
            className={`py-2.5 px-4 border-b-2 flex items-center space-x-2 transition ${
              activePortalTab === 'REGISTRY'
                ? 'border-[#0B3B60] text-[#0B3B60] bg-white rounded-t-lg shadow-2xs'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <span>📋 Deposits Registry</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.2 text-[10px] text-slate-700 font-mono">
              {totalCount}
            </span>
          </button>

          <button
            onClick={() => setActivePortalTab('QUEUE')}
            className={`py-2.5 px-4 border-b-2 flex items-center space-x-2 transition ${
              activePortalTab === 'QUEUE'
                ? 'border-[#0B3B60] text-[#0B3B60] bg-white rounded-t-lg shadow-2xs'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <span>⚡ Action Due Queue</span>
            <span className="rounded-full bg-red-100 px-2 py-0.2 text-[10px] text-red-800 font-bold">
              {actionsDue.length}
            </span>
          </button>

          <button
            onClick={() => setActivePortalTab('LIFECYCLE')}
            className={`py-2.5 px-4 border-b-2 flex items-center space-x-2 transition ${
              activePortalTab === 'LIFECYCLE'
                ? 'border-[#0B3B60] text-[#0B3B60] bg-white rounded-t-lg shadow-2xs'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <span>🔄 Statutory 14-State Lifecycle Machine</span>
          </button>

          <button
            onClick={() => setIsRulebookOpen(true)}
            className="py-2.5 px-4 border-b-2 border-transparent text-slate-500 hover:text-slate-900 transition flex items-center space-x-1"
          >
            <span>📖 APH Rulebook Engine</span>
          </button>
        </div>

        {/* TAB 1: Deposits Registry Table */}
        {activePortalTab === 'REGISTRY' && (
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
        )}

        {/* TAB 2: Action Due Queue Detailed View */}
        {activePortalTab === 'QUEUE' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Priority Action Due Queue for {currentUser.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Statutory deadlines, bank confirmations, scrutinies, and pending dual approvals
                </p>
              </div>
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
                {actionsDue.length} Urgent Items
              </span>
            </div>

            {actionsDue.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                Zero pending actions due for your role. All statutory obligations are up to date.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {actionsDue.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedDepositId(item.depositId)}
                    className="py-4 px-3 flex items-center justify-between hover:bg-slate-50 cursor-pointer rounded-lg transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900 text-xs hover:text-[#0B3B60]">
                          {item.referenceNumber}
                        </span>
                        <StateBadge state={item.currentState} />
                        <span className={`text-[10px] px-2 py-0.2 rounded font-bold ${
                          item.urgency === 'HIGH' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {item.urgency}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-700">{item.actionTitle}</p>
                      <p className="text-[11px] text-slate-400">{item.institutionName}</p>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDepositId(item.depositId);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0B3B60] text-white text-xs font-semibold hover:bg-[#082b47] transition shadow-xs"
                    >
                      Open Scrutiny &rarr;
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Interactive 14-State Lifecycle Machine Diagram */}
        {activePortalTab === 'LIFECYCLE' && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                AICTE Statutory Security Deposit Lifecycle State Machine (14 States &bull; 20 Allowed Transitions)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Enforced concurrently in application logic and PostgreSQL database triggers (`trg_deposit_state_transition`).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-2">
                <span className="font-bold text-amber-900 uppercase tracking-wider text-[10px]">Phase 1: Ingestion</span>
                <div className="space-y-1.5">
                  <div className="font-bold text-amber-950">&bull; Demanded</div>
                  <p className="text-[11px] text-slate-600">Statutory FDR demanded from institute.</p>
                  <div className="font-bold text-blue-950 pt-1">&bull; Furnished</div>
                  <p className="text-[11px] text-slate-600">Instrument receipt uploaded with magic-bytes &amp; SHA-256 hash.</p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-sky-200 bg-sky-50/50 space-y-2">
                <span className="font-bold text-sky-900 uppercase tracking-wider text-[10px]">Phase 2: Scrutiny</span>
                <div className="space-y-1.5">
                  <div className="font-bold text-rose-950">&bull; Discrepancy</div>
                  <p className="text-[11px] text-slate-600">Mismatch detected. Verification blocked until officer resolves with note.</p>
                  <div className="font-bold text-cyan-950 pt-1">&bull; Verified</div>
                  <p className="text-[11px] text-slate-600">Bank SFMS confirmed ([SIMULATED]) or physical evidence verified.</p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-2">
                <span className="font-bold text-emerald-900 uppercase tracking-wider text-[10px]">Phase 3: Active Lock-in</span>
                <div className="space-y-1.5">
                  <div className="font-bold text-emerald-950">&bull; Active &rarr; Expiring</div>
                  <p className="text-[11px] text-slate-600">Locked for 10-year statutory tenure. Reminder alerts at 60d, 30d, 7d.</p>
                  <div className="font-bold text-indigo-950 pt-1">&bull; Matured</div>
                  <p className="text-[11px] text-slate-600">Reached maturity date. Eligible for renewal chain or authorized release.</p>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/50 space-y-2">
                <span className="font-bold text-purple-900 uppercase tracking-wider text-[10px]">Phase 4: Discharge</span>
                <div className="space-y-1.5">
                  <div className="font-bold text-purple-950">&bull; Release requested &rarr; Cleared</div>
                  <p className="text-[11px] text-slate-600">Clearances A, B, C verified. Separation of duties strictly enforced.</p>
                  <div className="font-bold text-slate-900 pt-1">&bull; Approved &rarr; Released</div>
                  <p className="text-[11px] text-slate-600">Quote frozen permanently. Dual approval on deposits &gt; &#8377;50L.</p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
              <span className="font-bold text-slate-900">Terminal &amp; Renewal States:</span>
              <p className="text-slate-600 text-[11px]">
                &bull; <span className="font-bold">Renewal pending</span>: Parent FDR waiting for replacement instrument verification. Reminder alerts halt.
                <br />
                &bull; <span className="font-bold">Superseded</span>: Parent FDR replaced by a newly verified FDR instrument. Terminal state.
                <br />
                &bull; <span className="font-bold">Released</span>: Deposit obligation legally discharged following clearance &amp; dual approval. Terminal state.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>
            AICTE Security Deposit and FDR Portal &bull; SIH26265 &bull; Clean-Room Implementation
          </p>
          <p className="text-[11px] text-slate-400">
            Approval Process Handbook (APH) Traceable Engine &bull; Separation of Duties &bull; Cryptographic Integrity
          </p>
        </div>
      </footer>

      {/* Modals */}
      <DepositDetailModal
        depositId={selectedDepositId}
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
