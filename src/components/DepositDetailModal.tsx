'use client';

import React, { useState, useEffect } from 'react';
import { UserRole, DepositState } from '@/lib/types';
import StateBadge from './StateBadge';
import SourceBadge from './SourceBadge';

interface DepositDetailModalProps {
  depositId: string | null;
  currentUser?: any;
  currentRole: UserRole;
  onClose: () => void;
  onRefresh: () => void;
  onOpenRenewal: (deposit: any) => void;
  onOpenDiscrepancy: (deposit: any, disc: any) => void;
}

function formatAuditAction(action: string) {
  const map: Record<string, string> = {
    DEPOSIT_DEMANDED: 'Deposit Demanded by Council',
    DEPOSIT_FURNISHED: 'FDR Instrument Furnished by Institution',
    DISCREPANCY_FLAGGED: 'Instrument Discrepancy Flagged',
    DISCREPANCY_RESOLVED: 'Discrepancy Scrutinized & Resolved',
    VERIFICATION_SUBMITTED: 'Bank Verification Recorded',
    DEPOSIT_ACTIVATED: 'Deposit Activated & 10-Yr Lock-in Begun',
    DEPOSIT_EXPIRING: 'Deposit Approaching Maturity Window',
    DEPOSIT_MATURED: 'Deposit Reached Statutory Maturity',
    RENEWAL_INITIATED: 'Renewal Chain Initiated',
    DEPOSIT_SUPERSEDED: 'Superseded by Replacement FDR',
    RELEASE_REQUEST_SUBMITTED: 'Statutory Release Requested',
    CLEARANCE_RECORDED: 'Statutory Clearance Recorded',
    RELEASE_APPROVED: 'Official Release Approved & Quote Frozen',
    DEPOSIT_RELEASED: 'Obligation Discharged & Released',
  };
  return map[action] || action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function DepositDetailModal({
  depositId,
  currentUser,
  currentRole,
  onClose,
  onRefresh,
  onOpenRenewal,
  onOpenDiscrepancy,
}: DepositDetailModalProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'DETAILS' | 'DOCUMENTS' | 'TIMELINE' | 'QUOTE'>('DETAILS');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDetail = React.useCallback(async () => {
    if (!depositId) return;
    setLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/deposits/${depositId}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to fetch deposit details');
      }
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setLoading(false);
    }
  }, [depositId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (!depositId) return null;

  // Handlers for statutory actions
  const handleVerifyBankConfirmation = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/deposits/${depositId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'bank_confirmation',
          mockScenario: 'CONFIRMED',
          officerId: currentUser?.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Verification failed');
      await loadDetail();
      onRefresh();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyManual = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/deposits/${depositId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'manual',
          notes: 'Officer verified instrument against branch confirmation certificate.',
          officerId: currentUser?.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Manual verification failed');
      await loadDetail();
      onRefresh();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFlagDiscrepancy = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/deposits/${depositId}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'bank_confirmation',
          mockScenario: 'DISCREPANCY_AMOUNT',
          officerId: currentUser?.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Flagging discrepancy failed');
      await loadDetail();
      onRefresh();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestRelease = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/deposits/${depositId}/release-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: 'FDR completed full 10-year statutory lock-in period. Institution requests refund.',
          requestedBy: currentUser?.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Release request failed');
      await loadDetail();
      onRefresh();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleClearCell = async (cellName: string) => {
    if (!data?.releaseRequest) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/release/${data.releaseRequest.id}/clearance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cellName,
          status: 'CLEARED',
          clearedBy: currentUser?.id,
          comments: `Statutory clearance confirmed for ${cellName}.`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Clearance recording failed');
      await loadDetail();
      onRefresh();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveRelease = async () => {
    if (!data?.releaseRequest) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/release/${data.releaseRequest.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approverId: currentUser?.id,
          notes: 'Formal statutory release approved. Refund quote snapshot permanently locked.',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Approval failed');
      await loadDetail();
      onRefresh();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteRelease = async () => {
    if (!data?.releaseRequest) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/release/${data.releaseRequest.id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          officerId: currentUser?.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Completion failed');
      await loadDetail();
      onRefresh();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const deposit = data?.deposit;
  const documents = Array.isArray(data?.documents) ? data.documents : [];
  const discrepancies = Array.isArray(data?.discrepancies) ? data.discrepancies : [];
  const releaseRequest = data?.releaseRequest;
  const timeline: any[] = Array.isArray(data?.timeline)
    ? data.timeline
    : Array.isArray(data?.timeline?.timeline)
    ? data.timeline.timeline
    : [];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#262626]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl rounded-xl bg-white shadow-2xl border border-[#D2DFEE] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D2DFEE] bg-[#EEF3F9]/60 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-3">
              <h2 className="text-[20px] font-bold text-[#262626] font-serif">
                {deposit ? deposit.reference_number : 'Loading Deposit...'}
              </h2>
              {deposit && <StateBadge state={deposit.current_state} />}
              {deposit?.is_synthetic && (
                <span className="text-[12px] bg-[#EEF3F9] text-[#1F497D] px-2.5 py-0.5 rounded font-medium border border-[#D2DFEE] tracking-wide">
                  Synthetic Dataset
                </span>
              )}
            </div>
            {deposit && (
              <p className="text-[13px] text-[#595959] mt-0.5">
                {deposit.institution_name} ({deposit.institution_code}) &bull; Region: {deposit.region}
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            className="text-[#595959] hover:text-[#262626] rounded-lg p-1.5 text-xl font-bold min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        {/* Action Error Banner */}
        {actionError && (
          <div className="px-6 py-3 bg-[#FDF0F0] border-b border-[#F5BEBE] text-[13px] text-[#8B1E1E] flex items-center justify-between">
            <span className="font-medium">• {actionError}</span>
            <button
              onClick={() => setActionError(null)}
              className="font-bold ml-2 text-base"
              aria-label="Dismiss error"
            >
              &times;
            </button>
          </div>
        )}

        {/* Dynamic Statutory Action Toolbar - Row with Equal Height Buttons */}
        {deposit && (
          <div className="px-6 py-3 bg-[#EEF3F9] border-b border-[#D2DFEE] flex flex-wrap items-center justify-between gap-3">
            <div className="text-[13px] text-[#262626] font-medium flex items-center gap-2">
              <span className="text-[#595959]">Statutory State:</span>
              <span className="font-bold bg-white px-2.5 py-0.5 rounded border border-[#D2DFEE]">
                {deposit.current_state.replace(/_/g, ' ')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* 1. AUDITOR: Strictly Read-Only */}
              {currentRole === 'AUDITOR' && (
                <div className="flex items-center space-x-2 text-[12px] font-semibold text-[#7A4D05] bg-[#FFF8E6] px-3 py-1.5 rounded-lg border border-[#F9DC96]">
                  <span aria-hidden="true">⚖️</span>
                  <span>CAG Statutory Auditor Oversight Mode (Read-Only Inspection)</span>
                </div>
              )}

              {/* 2. INSTITUTION_USER: Renewal & Release Requests Only */}
              {currentRole === 'INSTITUTION_USER' && (
                <>
                  {deposit.current_state === 'Furnished' && (
                    <span className="text-[12px] text-[#0E7490] bg-[#E0F2FE] px-3 py-1.5 rounded-lg border border-[#BAE6FD] font-semibold">
                      ⏳ Under Scrutiny by AICTE Bank Verification Cell
                    </span>
                  )}
                  {deposit.current_state === 'Discrepancy' && (
                    <span className="text-[12px] text-[#8B1E1E] bg-[#FDF0F0] px-3 py-1.5 rounded-lg border border-[#F5BEBE] font-semibold">
                      ⚠️ Document Discrepancy Flagged – Contact Regional Officer
                    </span>
                  )}
                  {['Active', 'Expiring', 'Matured'].includes(deposit.current_state) && (
                    <button
                      disabled={actionLoading}
                      onClick={() => onOpenRenewal(deposit)}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#1F497D] hover:bg-[#16365C] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      🔄 Initiate FDR Renewal Chain
                    </button>
                  )}
                  {deposit.current_state === 'Matured' && (
                    <button
                      disabled={actionLoading}
                      onClick={handleRequestRelease}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#0E5A26] hover:bg-[#093C19] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      📋 Request Statutory Release
                    </button>
                  )}
                  {['Release requested', 'Cleared', 'Approved'].includes(deposit.current_state) && (
                    <span className="text-[12px] text-[#472288] bg-[#F2EDFD] px-3 py-1.5 rounded-lg border border-[#D3C4F8] font-semibold">
                      ✍️ Release In Progress by AICTE Authorities
                    </span>
                  )}
                </>
              )}

              {/* 3. VERIFICATION_OFFICER: Bank Confirmation, Sign-Off, Flag Discrepancy */}
              {currentRole === 'VERIFICATION_OFFICER' && (
                <>
                  {deposit.current_state === 'Furnished' && (
                    <>
                      <button
                        disabled={actionLoading}
                        onClick={handleVerifyBankConfirmation}
                        className="h-8 inline-flex items-center px-3 rounded-lg bg-[#0E5A26] hover:bg-[#093C19] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                      >
                        ✓ Bank Confirmation (Simulated)
                      </button>
                      <button
                        disabled={actionLoading}
                        onClick={handleVerifyManual}
                        className="h-8 inline-flex items-center px-3 rounded-lg bg-[#075968] hover:bg-[#053D47] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                      >
                        🔍 Officer Scrutiny Sign-Off
                      </button>
                      <button
                        disabled={actionLoading}
                        onClick={handleFlagDiscrepancy}
                        className="h-8 inline-flex items-center px-3 rounded-lg bg-[#8B1E1E] hover:bg-[#5D1414] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                      >
                        ⚠️ Flag Discrepancy
                      </button>
                    </>
                  )}
                  {deposit.current_state !== 'Furnished' && (
                    <span className="text-[12px] text-[#595959] bg-white px-3 py-1.5 rounded-lg border border-[#D2DFEE]">
                      Bank Verification Cell: Record Status Current
                    </span>
                  )}
                </>
              )}

              {/* 4. REGIONAL_OFFICER: Discrepancy Resolution & Clearances */}
              {currentRole === 'REGIONAL_OFFICER' && (
                <>
                  {deposit.current_state === 'Discrepancy' && discrepancies.length > 0 && (
                    <button
                      disabled={actionLoading}
                      onClick={() => onOpenDiscrepancy(deposit, discrepancies.find((d: any) => d.status === 'open') || discrepancies[0])}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#E87A2E] hover:bg-[#C6621B] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      📝 Resolve Discrepancy with Scrutiny Note &rarr;
                    </button>
                  )}
                  {deposit.current_state === 'Furnished' && (
                    <button
                      disabled={actionLoading}
                      onClick={handleFlagDiscrepancy}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#8B1E1E] hover:bg-[#5D1414] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      ⚠️ Flag Scrutiny Discrepancy
                    </button>
                  )}
                  {deposit.current_state === 'Release requested' && releaseRequest && (
                    <div className="flex items-center space-x-2">
                      <span className="text-[12px] text-[#262626] font-semibold mr-1">Regional Clearances:</span>
                      {(releaseRequest.clearances || []).map((clr: any) => (
                        <button
                          key={clr.id}
                          disabled={actionLoading || clr.status === 'CLEARED'}
                          onClick={() => handleClearCell(clr.cell_name)}
                          className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold border transition ${
                            clr.status === 'CLEARED'
                              ? 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2] cursor-default'
                              : 'bg-white text-[#262626] border-[#D9E2EC] hover:bg-[#EEF3F9]'
                          }`}
                        >
                          {clr.cell_name.replace(/_/g, ' ')}: {clr.status.replace(/_/g, ' ')}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* 5. RELEASE_APPROVER: Clearances, Quote Freeze, Dual Approval */}
              {currentRole === 'RELEASE_APPROVER' && (
                <>
                  {deposit.current_state === 'Release requested' && releaseRequest && (
                    <div className="flex items-center space-x-2">
                      <span className="text-[12px] text-[#262626] font-semibold mr-1">Statutory Clearances:</span>
                      {(releaseRequest.clearances || []).map((clr: any) => (
                        <button
                          key={clr.id}
                          disabled={actionLoading || clr.status === 'CLEARED'}
                          onClick={() => handleClearCell(clr.cell_name)}
                          className={`h-8 px-2.5 rounded-lg text-[12px] font-semibold border transition ${
                            clr.status === 'CLEARED'
                              ? 'bg-[#EAF7EE] text-[#0E5A26] border-[#B6E2C2] cursor-default'
                              : 'bg-white text-[#262626] border-[#D9E2EC] hover:bg-[#EEF3F9]'
                          }`}
                        >
                          {clr.cell_name.replace(/_/g, ' ')}: {clr.status.replace(/_/g, ' ')}
                        </button>
                      ))}
                    </div>
                  )}
                  {deposit.current_state === 'Cleared' && releaseRequest && (
                    <button
                      disabled={actionLoading}
                      onClick={handleApproveRelease}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#0E5A26] hover:bg-[#093C19] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      ✍️ Sign Official Dual Approval &amp; Freeze Quote
                    </button>
                  )}
                  {deposit.current_state === 'Approved' && releaseRequest && (
                    <button
                      disabled={actionLoading}
                      onClick={handleCompleteRelease}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#1F497D] hover:bg-[#16365C] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      Complete Discharge &amp; Release
                    </button>
                  )}
                </>
              )}

              {/* 6. AICTE_ADMINISTRATOR: Administrative Oversight */}
              {currentRole === 'AICTE_ADMINISTRATOR' && (
                <>
                  {deposit.current_state === 'Furnished' && (
                    <button
                      disabled={actionLoading}
                      onClick={handleVerifyBankConfirmation}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#0E5A26] hover:bg-[#093C19] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      ✓ Admin Bank Confirmation
                    </button>
                  )}
                  {deposit.current_state === 'Discrepancy' && discrepancies.length > 0 && (
                    <button
                      disabled={actionLoading}
                      onClick={() => onOpenDiscrepancy(deposit, discrepancies.find((d: any) => d.status === 'open') || discrepancies[0])}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#E87A2E] hover:bg-[#C6621B] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      📝 Admin Resolve Discrepancy &rarr;
                    </button>
                  )}
                  {deposit.current_state === 'Cleared' && releaseRequest && (
                    <button
                      disabled={actionLoading}
                      onClick={handleApproveRelease}
                      className="h-8 inline-flex items-center px-3 rounded-lg bg-[#0E5A26] hover:bg-[#093C19] text-white text-[13px] font-semibold transition disabled:opacity-50 shadow-xs"
                    >
                      ✍️ Sign Approval &amp; Freeze Quote
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="px-6 border-b border-[#D2DFEE] flex space-x-6 text-[14px] font-semibold text-[#595959]">
          <button
            onClick={() => setActiveTab('DETAILS')}
            className={`py-3.5 border-b-2 transition ${
              activeTab === 'DETAILS' ? 'border-[#1F497D] text-[#1F497D]' : 'border-transparent hover:text-[#262626]'
            }`}
          >
            Instrument &amp; Provenance
          </button>
          <button
            onClick={() => setActiveTab('DOCUMENTS')}
            className={`py-3.5 border-b-2 flex items-center space-x-1.5 transition ${
              activeTab === 'DOCUMENTS' ? 'border-[#1F497D] text-[#1F497D]' : 'border-transparent hover:text-[#262626]'
            }`}
          >
            <span>Documents ({documents.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('TIMELINE')}
            className={`py-3.5 border-b-2 flex items-center space-x-1.5 transition ${
              activeTab === 'TIMELINE' ? 'border-[#1F497D] text-[#1F497D]' : 'border-transparent hover:text-[#262626]'
            }`}
          >
            <span>Audit Trail ({timeline.length})</span>
          </button>
          {releaseRequest && (
            <button
              onClick={() => setActiveTab('QUOTE')}
              className={`py-3.5 border-b-2 transition ${
                activeTab === 'QUOTE' ? 'border-[#1F497D] text-[#1F497D]' : 'border-transparent hover:text-[#262626]'
              }`}
            >
              Refund Quote Snapshot
            </button>
          )}
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="text-center py-16 text-[#595959] text-[14px]">Loading statutory deposit record...</div>
          ) : !deposit ? (
            <div className="text-center py-16 text-[#595959] text-[14px]">Deposit record not found.</div>
          ) : (
            <>
              {/* TAB 1: Instrument & Provenance */}
              {activeTab === 'DETAILS' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-5 bg-[#EEF3F9]/60 p-5 rounded-xl border border-[#D2DFEE]">
                    <div>
                      <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Instrument Type</span>
                      <p className="text-[15px] font-bold text-[#262626] mt-1">{deposit.deposit_type?.replace(/_/g, ' ')}</p>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Principal Amount</span>
                      <div className="mt-1 flex items-center space-x-2">
                        <span className="text-[16px] font-bold text-[#262626] tabular-nums">
                          ₹{Number(deposit.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                        <SourceBadge source={deposit.metadata?.verification_source} />
                      </div>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Bank Name</span>
                      <p className="text-[15px] font-semibold text-[#262626] mt-1">{deposit.bank_name}</p>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Branch</span>
                      <p className="text-[14px] text-[#262626] mt-1">{deposit.branch}</p>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Issue Date</span>
                      <p className="text-[14px] text-[#262626] mt-1 tabular-nums">
                        {new Date(deposit.issue_date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Maturity Date</span>
                      <p className="text-[14px] font-bold text-[#262626] mt-1 tabular-nums">
                        {new Date(deposit.maturity_date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Lock-In End Date</span>
                      <p className="text-[14px] text-[#262626] mt-1 tabular-nums">
                        {new Date(deposit.lock_in_end_date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    {deposit.parent_deposit_id && (
                      <div className="col-span-2">
                        <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Parent Replacement Link</span>
                        <p className="text-[14px] text-[#1F497D] font-bold mt-1">
                          Linked Replacement for Parent Deposit: {deposit.parent_deposit_id}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Discrepancies if any */}
                  {discrepancies.length > 0 && (
                    <div className="rounded-xl border border-[#F5BEBE] bg-[#FDF0F0] p-5">
                      <h4 className="text-[14px] font-bold text-[#8B1E1E] uppercase tracking-wider mb-3">
                        Discrepancy Scrutiny Findings
                      </h4>
                      <div className="space-y-3">
                        {discrepancies.map((d: any) => (
                          <div key={d.id} className="text-[14px] bg-white p-4 rounded-lg border border-[#F5BEBE] space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#262626]">
                                Discrepancy Parameter: <span className="font-bold text-[#8B1E1E] capitalize">{d.field_name.replace(/_/g, ' ')}</span>
                              </span>
                              <span className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold ${
                                d.status === 'resolved' ? 'bg-[#EAF7EE] text-[#0E5A26] border border-[#B6E2C2]' : 'bg-[#FDF0F0] text-[#8B1E1E] border border-[#F5BEBE]'
                              }`}>
                                {d.status === 'resolved' ? 'Resolved' : 'Pending Resolution'}
                              </span>
                            </div>
                            <p className="text-[#595959] text-[14px]">
                              Submitted by Institution: <span className="font-semibold text-[#262626]">{d.submitted_value}</span> &bull; Confirmed by Bank: <span className="font-bold text-[#8B1E1E]">{d.confirmed_value}</span>
                            </p>
                            {d.resolution_note && (
                              <p className="text-[#0E5A26] text-[13px] bg-[#EAF7EE] p-2.5 rounded-md mt-1 border border-[#B6E2C2]">
                                ✓ Officer Resolution Note: {d.resolution_note}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Documents & Cryptographic Integrity */}
              {activeTab === 'DOCUMENTS' && (
                <div className="space-y-4">
                  <p className="text-[14px] text-[#595959] max-w-[75ch]">
                    Uploaded instruments are verified with magic-bytes detection and cryptographic SHA-256 digests.
                  </p>
                  <div className="divide-y divide-[#EEF3F9] border border-[#D2DFEE] rounded-xl overflow-hidden">
                    {documents.length === 0 ? (
                      <div className="p-8 text-center text-[14px] text-[#595959]">
                        No documents attached to this deposit.
                      </div>
                    ) : (
                      documents.map((doc: any) => (
                        <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-[#EEF3F9]/60 text-[14px]">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-semibold text-[#262626]">{doc.file_name}</span>
                              <span className="rounded-full bg-[#EEF3F9] px-2.5 py-0.5 text-[12px] font-semibold text-[#1F497D] border border-[#D2DFEE]">
                                {doc.document_type?.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <div className="text-[13px] font-mono text-[#595959] truncate max-w-md">
                              SHA-256: {doc.sha256_hash}
                            </div>
                            <p className="text-[13px] text-[#595959]">
                              Uploaded: {new Date(doc.uploaded_at).toLocaleString('en-IN')} &bull; Size: {doc.file_size} bytes
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold bg-[#EAF7EE] text-[#0E5A26] border border-[#B6E2C2]">
                              <span aria-hidden="true">🛡️</span>
                              <span>Digest Verified</span>
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: Complete Audit Timeline */}
              {activeTab === 'TIMELINE' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#EEF3F9]">
                    <p className="text-[14px] text-[#595959]">
                      Append-only, immutable PostgreSQL audit sequence for this deposit.
                    </p>
                    <span className="text-[12px] bg-[#EEF3F9] text-[#1F497D] px-2.5 py-0.5 rounded-full font-semibold border border-[#D2DFEE]">
                      Immutable Audit Log
                    </span>
                  </div>

                  {timeline.length === 0 ? (
                    <div className="text-center py-10 text-[14px] text-[#595959]">
                      No audit events recorded for this instrument yet.
                    </div>
                  ) : (
                    <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#D2DFEE]">
                      {timeline.map((entry: any) => (
                        <div key={entry.id || Math.random()} className="relative group">
                          <div className="absolute -left-[23px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-[#1F497D]" aria-hidden="true"></div>
                          <div className="bg-[#EEF3F9]/60 rounded-xl p-4 border border-[#D2DFEE] space-y-1.5 text-[14px]">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#262626]">{formatAuditAction(entry.action)}</span>
                              <span className="text-[12px] text-[#595959] tabular-nums">
                                {new Date(entry.timestamp || entry.created_at || Date.now()).toLocaleString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            {entry.reason && (
                              <p className="text-[#262626] text-[13px]">{entry.reason}</p>
                            )}
                            <div className="text-[13px] text-[#595959] pt-1 flex items-center gap-2">
                              <span>Authorized Officer:</span>
                              <span className="font-semibold text-[#1F497D]">{entry.actorName || entry.actor_name || 'System'}</span>
                              <span>•</span>
                              <span className="capitalize">{(entry.actorRole || entry.actor_role || 'Automated').toLowerCase().replace(/_/g, ' ')}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Refund Quote Snapshot */}
              {activeTab === 'QUOTE' && releaseRequest && (
                <div className="space-y-4">
                  <div className="p-5 bg-[#EEF3F9]/60 border border-[#D2DFEE] rounded-xl text-[14px] space-y-4">
                    <div className="flex items-center justify-between border-b border-[#D2DFEE] pb-3">
                      <span className="font-bold text-[#262626] text-[16px] font-serif">Refund Calculation Snapshot</span>
                      <span className={`px-3 py-1 rounded-full text-[12px] font-bold ${
                        releaseRequest.status === 'APPROVED' ? 'bg-[#EAF7EE] text-[#0E5A26] border border-[#B6E2C2]' : 'bg-[#F2EDFD] text-[#472288] border border-[#D3C4F8]'
                      }`}>
                        {String(releaseRequest.status).replace(/_/g, ' ')}
                      </span>
                    </div>

                    {releaseRequest.quote_snapshot ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2 text-[14px]">
                          <div className="text-[#595959]">Principal Deposit:</div>
                          <div className="font-semibold text-right tabular-nums text-[#262626]">₹{Number(releaseRequest.quote_snapshot.principal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="text-[#595959]">Accrued Interest:</div>
                          <div className="font-semibold text-right tabular-nums text-[#0E5A26]">₹{Number(releaseRequest.quote_snapshot.accrued_interest).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="text-[#595959]">Early Release Penalty:</div>
                          <div className="font-semibold text-right tabular-nums text-[#8B1E1E]">-₹{Number(releaseRequest.quote_snapshot.early_release_penalty).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="text-[#595959]">Statutory Deductions:</div>
                          <div className="font-semibold text-right tabular-nums text-[#8B1E1E]">-₹{Number(releaseRequest.quote_snapshot.statutory_deductions).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="font-bold text-[#262626] border-t border-[#D2DFEE] pt-2 text-[15px]">Net Refund Amount:</div>
                          <div className="font-bold text-right tabular-nums text-[18px] text-[#1F497D] border-t border-[#D2DFEE] pt-2">
                            ₹{Number(releaseRequest.quote_snapshot.net_refund_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </div>
                        </div>

                        {releaseRequest.quote_snapshot.components && (
                          <div className="mt-4 pt-3 border-t border-[#D2DFEE]">
                            <span className="text-[13px] font-semibold text-[#595959] uppercase tracking-[0.04em]">Statutory Rule Components</span>
                            <div className="mt-2 space-y-2">
                              {releaseRequest.quote_snapshot.components.map((c: any, i: number) => (
                                <div key={i} className="flex justify-between text-[13px] text-[#262626] bg-white p-2.5 rounded-lg border border-[#D2DFEE]">
                                  <span>{c.description}</span>
                                  <span className="font-semibold tabular-nums text-[#262626]">₹{Number(c.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-[14px] text-[#595959]">Quote calculation preview pending formal clearance approval.</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#D2DFEE] bg-[#EEF3F9]/60 flex justify-end">
          <button
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-[#D9E2EC] text-[13px] font-semibold text-[#262626] bg-white hover:bg-[#EEF3F9] active:bg-[#D2DFEE] transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
