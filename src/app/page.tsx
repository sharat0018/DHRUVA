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
import RulebookView from '@/components/RulebookView';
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
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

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

  const handleRoleChange = async (newRole: UserRole) => {
    if (!currentUser) return;
    try {
      // Authenticate as canonical user for this role via /api/auth/login
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quickRole: newRole }),
      });
      if (res.ok) {
        const json = await res.json();
        setCurrentUser(json.user);
        localStorage.setItem('dhruva_portal_user', JSON.stringify(json.user));
        // Reset query filters so the new role sees their relevant deposits
        setSearchQuery('');
        setSelectedState('');
        setMinAmount('');
        setMaxAmount('');
        const allowedSections: Record<UserRole, PortalSection[]> = {
          INSTITUTION_USER: ['OVERVIEW', 'REGISTRY', 'QUEUE', 'RULES'],
          REGIONAL_OFFICER: ['OVERVIEW', 'QUEUE', 'REGISTRY', 'RULES'],
          VERIFICATION_OFFICER: ['OVERVIEW', 'QUEUE', 'REGISTRY', 'RULES'],
          RELEASE_APPROVER: ['OVERVIEW', 'QUEUE', 'REGISTRY', 'RULES'],
          AICTE_ADMINISTRATOR: ['OVERVIEW', 'REGISTRY', 'RULES', 'LIFECYCLE'],
          AUDITOR: ['OVERVIEW', 'REGISTRY', 'LIFECYCLE', 'RULES'],
        };
        if (!allowedSections[newRole]?.includes(currentSection)) {
          setCurrentSection('OVERVIEW');
        }
        const roleLabels: Record<string, string> = {
          INSTITUTION_USER: 'Technical Institution (Apex Institute)',
          REGIONAL_OFFICER: 'Regional Officer (Northern Region)',
          VERIFICATION_OFFICER: 'Bank Verification Cell',
          RELEASE_APPROVER: 'Statutory Release Authority',
          AICTE_ADMINISTRATOR: 'AICTE Headquarters Admin',
          AUDITOR: 'Statutory Auditor (CAG)',
        };
        setBannerMessage(
          `Statutory Persona Switched: Now acting as ${json.user.name} (${roleLabels[newRole] || newRole}). ${newRole === 'INSTITUTION_USER' ? 'Scoped to Apex Institute of Technology.' : 'Council-wide jurisdiction active across all technical institutions.'}`
        );
      } else {
        // Fallback with proper institution scoping
        const isInst = newRole === 'INSTITUTION_USER';
        const updated: AuthUser = {
          ...currentUser,
          role: newRole,
          institutionId: isInst ? (currentUser.institutionId || '10dd8670-77ff-4a9f-8c5c-4312f9140773') : undefined,
          institutionName: isInst ? (currentUser.institutionName || 'Apex Institute of Technology') : undefined,
        };
        setCurrentUser(updated);
        localStorage.setItem('dhruva_portal_user', JSON.stringify(updated));
      }
    } catch {
      const isInst = newRole === 'INSTITUTION_USER';
      const updated: AuthUser = {
        ...currentUser,
        role: newRole,
        institutionId: isInst ? (currentUser.institutionId || '10dd8670-77ff-4a9f-8c5c-4312f9140773') : undefined,
        institutionName: isInst ? (currentUser.institutionName || 'Apex Institute of Technology') : undefined,
      };
      setCurrentUser(updated);
      localStorage.setItem('dhruva_portal_user', JSON.stringify(updated));
    }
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
    <div className="h-screen w-full overflow-hidden bg-[#EEF3F9] flex font-sans selection:bg-[#E87A2E]/20 text-[#262626]">
      {/* Docked Stationary Sidebar Navigation */}
      <Sidebar
        currentSection={currentSection}
        onSelectSection={(sec) => setCurrentSection(sec)}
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
        onExportCSV={handleExportCSV}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area - Docked Header with Scrollable Body */}
      <div className="flex-1 h-screen flex flex-col min-w-0 overflow-hidden">
        <TopHeader
          user={currentUser}
          currentSection={currentSection}
          onToggleSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
          onRoleChange={handleRoleChange}
        />

        <div className="flex-1 overflow-y-auto">
          <main className="p-4 sm:p-6 lg:p-8 space-y-6 w-full max-w-[1600px] mx-auto pb-20">
            {/* Notification Alert Banner */}
            {bannerMessage && (
              <div className="rounded-xl bg-white border border-[#BBD8F6] p-4 text-[14px] text-[#124B88] flex items-center justify-between shadow-xs">
                <div className="flex items-center space-x-3">
                  <span className="text-lg" aria-hidden="true">📢</span>
                  <span className="font-medium max-w-[75ch]">{bannerMessage}</span>
                </div>
                <button
                  onClick={() => setBannerMessage(null)}
                  className="text-[#124B88] hover:text-[#09233B] font-bold text-base ml-4 p-1"
                  aria-label="Dismiss banner message"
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
                onOpenRulebookModal={() => setCurrentSection('RULES')}
                onRunDailyCheck={handleRunDailyCheck}
                isCheckingAlerts={isCheckingAlerts}
                onSelectSection={(sec) => setCurrentSection(sec)}
                onExportCSV={handleExportCSV}
              />

              {/* Quick Preview of Deposits Table */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[18px] sm:text-[20px] font-bold text-[#262626] tracking-tight font-serif">
                      {currentUser.role === 'INSTITUTION_USER'
                        ? 'Apex Institute Compliance Deposits'
                        : currentUser.role === 'AUDITOR'
                        ? 'Statutory Cross-Council Audit Registry'
                        : 'Active Institutional Security Deposits'}
                    </h2>
                    <p className="text-[14px] text-[#595959] mt-0.5">
                      {currentUser.role === 'INSTITUTION_USER'
                        ? 'Monitored Fixed Deposit Receipts for Apex Institute of Technology'
                        : 'Live statutory registry records under your role authorization'}
                    </p>
                  </div>
                  <button
                    onClick={() => setCurrentSection('REGISTRY')}
                    className="h-9 px-3.5 rounded-lg border border-[#D2DFEE] text-[13px] font-semibold text-[#1F497D] bg-white hover:bg-[#EEF3F9] transition inline-flex items-center gap-1 self-start sm:self-auto"
                  >
                    <span>View All {totalCount} Deposits</span>
                    <span aria-hidden="true">&rarr;</span>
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
                  currentRole={currentUser.role}
                />
              </div>
            </div>
          )}

          {/* SECTION 2: Deposits Registry (REGISTRY) */}
          {currentSection === 'REGISTRY' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-[20px] sm:text-[22px] font-bold text-[#262626] tracking-tight font-serif">
                  Institutional Security Deposit &amp; FDR Registry
                </h2>
                <p className="text-[14px] text-[#595959] mt-1 max-w-[75ch] leading-relaxed">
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
                currentRole={currentUser.role}
              />
            </div>
          )}

          {/* SECTION 3: Priority Action Due Queue (QUEUE) */}
          {currentSection === 'QUEUE' && (
            <div className="rounded-xl border border-[#D2DFEE] bg-white p-6 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EEF3F9] pb-4">
                <div>
                  <h2 className="text-[20px] font-bold text-[#262626] font-serif">
                    Statutory Priority Action Queue for {currentUser.name}
                  </h2>
                  <p className="text-[14px] text-[#595959] mt-1 max-w-[75ch]">
                    Statutory deadlines, bank confirmations, discrepancy scrutiny, and pending release approvals.
                  </p>
                </div>
                <span className="rounded-full bg-[#FDF0F0] px-3.5 py-1 text-[13px] font-bold text-[#8B1E1E] border border-[#F5BEBE] self-start sm:self-auto shrink-0">
                  {actionsDue.length} Urgent Items
                </span>
              </div>

              {actionsDue.length === 0 ? (
                <div className="text-center py-16">
                  <span className="text-4xl block mb-2" aria-hidden="true">🎉</span>
                  <p className="text-[16px] font-bold text-[#262626]">Zero Pending Statutory Actions</p>
                  <p className="text-[14px] text-[#595959] mt-1">
                    All obligations and scrutiny requirements for your role are completely up to date.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#EEF3F9]">
                  {actionsDue.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedDepositId(item.depositId)}
                      className="py-4 px-3 flex items-center justify-between hover:bg-[#EEF3F9]/60 cursor-pointer rounded-lg transition duration-150"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center space-x-2">
                          <span className="text-[13px] font-semibold text-[#1F497D] bg-[#EEF3F9] px-2.5 py-0.5 rounded border border-[#D2DFEE] tracking-wide tabular-nums">
                            {item.referenceNumber}
                          </span>
                          <StateBadge state={item.currentState} />
                          <span
                            className={`text-[12px] px-2 py-0.5 rounded-full font-bold ${
                              item.urgency === 'HIGH'
                                ? 'bg-[#FDF0F0] text-[#8B1E1E] border border-[#F5BEBE]'
                                : 'bg-[#EEF3F9] text-[#1F497D] border border-[#D2DFEE]'
                            }`}
                          >
                            {item.urgency}
                          </span>
                        </div>
                        <p className="text-[15px] font-semibold text-[#262626]">{item.actionTitle}</p>
                        <p className="text-[13px] text-[#595959]">{item.institutionName}</p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDepositId(item.depositId);
                        }}
                        className="h-8 px-3.5 rounded-lg bg-[#1F497D] text-white text-[13px] font-semibold hover:bg-[#16365C] transition shadow-xs shrink-0"
                      >
                        {currentUser.role === 'INSTITUTION_USER'
                          ? 'Rectify / Submit →'
                          : currentUser.role === 'VERIFICATION_OFFICER'
                          ? 'Verify Genuineness →'
                          : currentUser.role === 'RELEASE_APPROVER'
                          ? 'Review & Approve →'
                          : currentUser.role === 'AUDITOR'
                          ? 'Inspect Record →'
                          : 'Open Scrutiny →'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION 4: Interactive 14-State Lifecycle Machine (LIFECYCLE) */}
          {currentSection === 'LIFECYCLE' && (
            <div className="rounded-xl border border-[#D2DFEE] bg-white p-6 shadow-xs space-y-6">
              <div>
                <h2 className="text-[20px] font-bold text-[#262626] font-serif">
                  AICTE Statutory Security Deposit Lifecycle State Machine (14 States &bull; 20 Transitions)
                </h2>
                <p className="text-[14px] text-[#595959] mt-1 max-w-[75ch] leading-relaxed">
                  Enforced concurrently in application logic and PostgreSQL database triggers (<span className="text-[#1F497D] font-semibold">trg_deposit_state_transition</span>).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 text-[14px]">
                {/* Phase 1 */}
                <div className="p-5 rounded-xl border border-[#F9DC96] bg-[#FFF8E6]/60 space-y-3">
                  <span className="font-semibold text-[#7A4D05] uppercase tracking-[0.04em] text-[12px]">
                    Phase 1: Ingestion
                  </span>
                  <div className="space-y-2">
                    <div className="font-semibold text-[#262626] flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#E87A2E]" aria-hidden="true" />
                      Demanded
                    </div>
                    <p className="text-[13px] text-[#595959] pl-4 leading-relaxed">
                      Statutory FDR demanded from institute based on APH requirements.
                    </p>
                    <div className="font-semibold text-[#262626] flex items-center gap-2 pt-1">
                      <span className="h-2 w-2 rounded-full bg-[#1F497D]" aria-hidden="true" />
                      Furnished
                    </div>
                    <p className="text-[13px] text-[#595959] pl-4 leading-relaxed">
                      Instrument receipt uploaded with magic-bytes inspection &amp; SHA-256 hash.
                    </p>
                  </div>
                </div>

                {/* Phase 2 */}
                <div className="p-5 rounded-xl border border-[#BBD8F6] bg-[#EDF5FD]/60 space-y-3">
                  <span className="font-semibold text-[#124B88] uppercase tracking-[0.04em] text-[12px]">
                    Phase 2: Scrutiny
                  </span>
                  <div className="space-y-2">
                    <div className="font-semibold text-[#262626] flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#8B1E1E]" aria-hidden="true" />
                      Discrepancy
                    </div>
                    <p className="text-[13px] text-[#595959] pl-4 leading-relaxed">
                      Mismatch detected. Verification blocked until officer resolves with certified note.
                    </p>
                    <div className="font-semibold text-[#262626] flex items-center gap-2 pt-1">
                      <span className="h-2 w-2 rounded-full bg-[#0E7490]" aria-hidden="true" />
                      Verified
                    </div>
                    <p className="text-[13px] text-[#595959] pl-4 leading-relaxed">
                      Bank confirmation verified or certified by scrutinizing officer.
                    </p>
                  </div>
                </div>

                {/* Phase 3 */}
                <div className="p-5 rounded-xl border border-[#B6E2C2] bg-[#EAF7EE]/60 space-y-3">
                  <span className="font-semibold text-[#0E5A26] uppercase tracking-[0.04em] text-[12px]">
                    Phase 3: Active Lock-in
                  </span>
                  <div className="space-y-2">
                    <div className="font-semibold text-[#262626] flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#107E3E]" aria-hidden="true" />
                      Active &rarr; Expiring
                    </div>
                    <p className="text-[13px] text-[#595959] pl-4 leading-relaxed">
                      Locked for 10-year statutory tenure. Tiered reminder alerts at 60d, 30d, 7d.
                    </p>
                    <div className="font-semibold text-[#262626] flex items-center gap-2 pt-1">
                      <span className="h-2 w-2 rounded-full bg-[#6B46C1]" aria-hidden="true" />
                      Matured
                    </div>
                    <p className="text-[13px] text-[#595959] pl-4 leading-relaxed">
                      Reached statutory maturity date. Eligible for renewal chain or authorized release.
                    </p>
                  </div>
                </div>

                {/* Phase 4 */}
                <div className="p-5 rounded-xl border border-[#D3C4F8] bg-[#F2EDFD]/60 space-y-3">
                  <span className="font-semibold text-[#472288] uppercase tracking-[0.04em] text-[12px]">
                    Phase 4: Discharge
                  </span>
                  <div className="space-y-2">
                    <div className="font-semibold text-[#262626] flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#6B46C1]" aria-hidden="true" />
                      Release Requested &rarr; Cleared
                    </div>
                    <p className="text-[13px] text-[#595959] pl-4 leading-relaxed">
                      Clearance cells A, B, C verified. Separation of duties strictly enforced.
                    </p>
                    <div className="font-semibold text-[#262626] flex items-center gap-2 pt-1">
                      <span className="h-2 w-2 rounded-full bg-[#107E3E]" aria-hidden="true" />
                      Approved &rarr; Released
                    </div>
                    <p className="text-[13px] text-[#595959] pl-4 leading-relaxed">
                      Refund quote frozen permanently. Dual approval required on deposits &gt; &#8377;50L.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#EEF3F9] border border-[#D2DFEE] text-[14px] space-y-2">
                <span className="font-semibold text-[#262626]">Terminal &amp; Renewal States:</span>
                <p className="text-[#595959] text-[13px] leading-relaxed max-w-[75ch]">
                  • <span className="font-semibold text-[#262626]">Renewal pending</span>: Parent FDR waiting for replacement instrument verification. Alerts halt automatically.
                  <br />
                  • <span className="font-semibold text-[#262626]">Superseded</span>: Parent FDR replaced by newly verified FDR instrument. Terminal state.
                  <br />
                  • <span className="font-semibold text-[#262626]">Released</span>: Deposit obligation legally discharged following clearance &amp; dual approval. Terminal state.
                </p>
              </div>
            </div>
          )}

          {/* SECTION 5: APH Statutory Rulebook Engine (RULES) - Full Page Dedicated Workspace */}
          {currentSection === 'RULES' && (
            <RulebookView currentRole={currentUser.role} currentUserId={currentUser.id} />
          )}
        </main>
        </div>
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
        currentUserId={currentUser.id}
        onClose={() => setIsRulebookOpen(false)}
      />
    </div>
  );
}
