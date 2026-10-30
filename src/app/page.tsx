'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '@/components/Navbar';
import DashboardMetrics from '@/components/DashboardMetrics';
import DepositsTable, { DepositRow } from '@/components/DepositsTable';
import DepositDetailModal from '@/components/DepositDetailModal';
import NewDepositModal from '@/components/NewDepositModal';
import RenewalModal from '@/components/RenewalModal';
import ResolveDiscrepancyModal from '@/components/ResolveDiscrepancyModal';
import RulebookModal from '@/components/RulebookModal';
import { UserRole } from '@/lib/types';
import { DashboardCounts, ActionDueItem } from '@/lib/dashboard-service';

export default function HomePage() {
  const [currentRole, setCurrentRole] = useState<UserRole>('REGIONAL_OFFICER');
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

  // Load Dashboard Data
  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch(`/api/dashboard?role=${currentRole}`);
      if (res.ok) {
        const json = await res.json();
        setCounts(json.counts);
        setActionsDue(json.actionsDue);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    }
  }, [currentRole]);

  // Load Deposits Registry
  const loadDeposits = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('role', currentRole);
      if (searchQuery) params.set('q', searchQuery);
      if (selectedState) params.set('state', selectedState);
      if (minAmount) params.set('minAmount', minAmount);
      if (maxAmount) params.set('maxAmount', maxAmount);

      const res = await fetch(`/api/deposits?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setDeposits(json.deposits || []);
        setTotalCount(json.totalCount || 0);
      }
    } catch (err) {
      console.error('Failed to load deposits:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentRole, searchQuery, selectedState, minAmount, maxAmount]);

  useEffect(() => {
    loadDashboard();
    loadDeposits();
  }, [loadDashboard, loadDeposits]);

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
        `Demo Seeded: ${json.demo?.depositsCount || 0} benchmark scenarios seeded. PS-1 through PS-6 ready for testing.`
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
    const params = new URLSearchParams();
    params.set('role', currentRole);
    params.set('format', 'csv');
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

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      <Navbar
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        onSeedDemo={handleSeedDemo}
        isSeeding={isSeeding}
      />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Banner Notification */}
        {bannerMessage && (
          <div className="rounded-lg bg-sky-50 border border-sky-200 p-3 text-xs text-sky-900 flex items-center justify-between shadow-xs">
            <span className="font-medium">&bull; {bannerMessage}</span>
            <button
              onClick={() => setBannerMessage(null)}
              className="text-sky-700 hover:text-sky-900 font-bold ml-2 text-sm"
            >
              &times;
            </button>
          </div>
        )}

        {/* Dashboard Metrics and Scrutiny Queue */}
        <DashboardMetrics
          currentRole={currentRole}
          counts={counts}
          actionsDue={actionsDue}
          onSelectDeposit={(id) => setSelectedDepositId(id)}
          onOpenNewDepositModal={() => setIsNewDepositOpen(true)}
          onOpenRulebookModal={() => setIsRulebookOpen(true)}
          onRunDailyCheck={handleRunDailyCheck}
          isCheckingAlerts={isCheckingAlerts}
        />

        {/* Deposits Registry Table with Search & Filters */}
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
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        <p>
          AICTE Security Deposit and FDR Portal &bull; SIH26265 &bull; Clean-Room Governed Implementation
        </p>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Approval Process Handbook (APH) Traceable Engine &bull; Separation of Duties &bull; Cryptographic Integrity
        </p>
      </footer>

      {/* Modals */}
      <DepositDetailModal
        depositId={selectedDepositId}
        currentRole={currentRole}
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
        currentRole={currentRole}
        onClose={() => setIsRulebookOpen(false)}
      />
    </div>
  );
}
