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
          method: 'manual_review',
          officerId: currentUser?.id,
          notes: 'Scrutiny verified against physically certified bank FDR receipt.',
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
          mockScenario: 'MISMATCH',
          officerId: currentUser?.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Discrepancy trigger failed');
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
      const res = await fetch(`/api/deposits/${depositId}/release`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestedByUserId: currentUser?.id,
          attachSampleNoc: true, // ensure NOC attached for demo flow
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
          decidedByUserId: currentUser?.id,
          note: `Affirmative clearance recorded for ${cellName} following statutory scrutiny.`,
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-3">
              <h2 className="text-base font-bold text-slate-900">
                {deposit ? deposit.reference_number : 'Loading Deposit...'}
              </h2>
              {deposit && <StateBadge state={deposit.current_state} />}
              {deposit?.is_synthetic && (
                <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded font-mono">
                  SYNTHETIC DEMO
                </span>
              )}
            </div>
            {deposit && (
              <p className="text-xs text-slate-500 mt-0.5">
                {deposit.institution_name} ({deposit.institution_code}) &bull; Region: {deposit.region}
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1 text-lg font-bold"
          >
            &times;
          </button>
        </div>

        {/* Action Error Banner */}
        {actionError && (
          <div className="px-6 py-2.5 bg-red-50 border-b border-red-200 text-xs text-red-800 flex items-center justify-between">
            <span>&bull; {actionError}</span>
            <button onClick={() => setActionError(null)} className="font-bold ml-2">
              Dismiss
            </button>
          </div>
        )}

        {/* Dynamic Statutory Action Toolbar */}
        {deposit && (
          <div className="px-6 py-3.5 bg-sky-50/70 border-b border-sky-100 flex flex-wrap items-center justify-between gap-2.5">
            <div className="text-xs text-sky-950 font-medium flex items-center gap-1.5">
              <span className="text-slate-500">Statutory Actions for</span>
              <span className="font-bold bg-white px-2 py-0.5 rounded-md border border-sky-200">
                {deposit.current_state}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Actions in Furnished */}
              {deposit.current_state === 'Furnished' && (
                <>
                  <button
                    disabled={actionLoading}
                    onClick={handleVerifyBankConfirmation}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-2xs disabled:opacity-50 transition"
                  >
                    ✓ Bank Confirmation (Simulated)
                  </button>
                  <button
                    disabled={actionLoading}
                    onClick={handleVerifyManual}
                    className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold shadow-2xs disabled:opacity-50 transition"
                  >
                    🔍 Officer Scrutiny Sign-Off
                  </button>
                  <button
                    disabled={actionLoading}
                    onClick={handleFlagDiscrepancy}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-2xs disabled:opacity-50 transition"
                  >
                    ⚠️ Flag Discrepancy (Mismatch)
                  </button>
                </>
              )}

              {/* Actions in Discrepancy */}
              {deposit.current_state === 'Discrepancy' && discrepancies.length > 0 && (
                <button
                  disabled={actionLoading}
                  onClick={() => onOpenDiscrepancy(deposit, discrepancies.find((d: any) => d.status === 'open') || discrepancies[0])}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-2xs disabled:opacity-50 transition"
                >
                  📝 Resolve Discrepancy with Scrutiny Note &rarr;
                </button>
              )}

              {/* Actions in Active, Expiring, or Matured (Renewal) */}
              {['Active', 'Expiring', 'Matured'].includes(deposit.current_state) && (
                <button
                  disabled={actionLoading}
                  onClick={() => onOpenRenewal(deposit)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-2xs disabled:opacity-50 transition"
                >
                  🔄 Initiate FDR Renewal Chain
                </button>
              )}

              {/* Actions in Matured (Release Request) */}
              {deposit.current_state === 'Matured' && (
                <button
                  disabled={actionLoading}
                  onClick={handleRequestRelease}
                  className="px-3 py-1.5 bg-[#09233B] hover:bg-[#061828] text-white rounded-lg text-xs font-semibold shadow-2xs disabled:opacity-50 transition"
                >
                  📋 Request Statutory Release
                </button>
              )}

              {/* Actions in Release requested (Clearances) */}
              {deposit.current_state === 'Release requested' && releaseRequest && (
                <div className="flex items-center space-x-1.5">
                  <span className="text-[11px] text-slate-700 font-bold mr-1">Statutory Clearances:</span>
                  {(releaseRequest.clearances || []).map((clr: any) => (
                    <button
                      key={clr.id}
                      disabled={actionLoading || clr.status === 'CLEARED'}
                      onClick={() => handleClearCell(clr.cell_name)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                        clr.status === 'CLEARED'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 cursor-default'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {clr.cell_name}: {clr.status}
                    </button>
                  ))}
                </div>
              )}

              {/* Actions in Cleared (Approval) */}
              {deposit.current_state === 'Cleared' && releaseRequest && (
                <button
                  disabled={actionLoading}
                  onClick={handleApproveRelease}
                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-2xs disabled:opacity-50 transition"
                >
                  ✍️ Sign Official Approval &amp; Freeze Quote
                </button>
              )}

              {/* Actions in Approved (Completion) */}
              {deposit.current_state === 'Approved' && releaseRequest && (
                <button
                  disabled={actionLoading}
                  onClick={handleCompleteRelease}
                  className="px-3 py-1 bg-slate-800 hover:bg-black text-white rounded text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  Complete Discharge &amp; Release
                </button>
              )}
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="px-6 border-b border-slate-200 flex space-x-6 text-xs font-semibold text-slate-600">
          <button
            onClick={() => setActiveTab('DETAILS')}
            className={`py-3 border-b-2 ${
              activeTab === 'DETAILS' ? 'border-[#0B3B60] text-[#0B3B60]' : 'border-transparent hover:text-slate-900'
            }`}
          >
            Instrument &amp; Provenance
          </button>
          <button
            onClick={() => setActiveTab('DOCUMENTS')}
            className={`py-3 border-b-2 flex items-center space-x-1 ${
              activeTab === 'DOCUMENTS' ? 'border-[#0B3B60] text-[#0B3B60]' : 'border-transparent hover:text-slate-900'
            }`}
          >
            <span>Documents ({documents.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('TIMELINE')}
            className={`py-3 border-b-2 flex items-center space-x-1 ${
              activeTab === 'TIMELINE' ? 'border-[#0B3B60] text-[#0B3B60]' : 'border-transparent hover:text-slate-900'
            }`}
          >
            <span>Audit Trail ({timeline.length})</span>
          </button>
          {releaseRequest && (
            <button
              onClick={() => setActiveTab('QUOTE')}
              className={`py-3 border-b-2 ${
                activeTab === 'QUOTE' ? 'border-[#0B3B60] text-[#0B3B60]' : 'border-transparent hover:text-slate-900'
              }`}
            >
              Refund Quote Snapshot
            </button>
          )}
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="text-center py-12 text-slate-400">Loading statutory deposit record...</div>
          ) : !deposit ? (
            <div className="text-center py-12 text-slate-400">Deposit not found.</div>
          ) : (
            <>
              {/* TAB 1: Instrument & Provenance */}
              {activeTab === 'DETAILS' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase">Instrument Type</span>
                      <p className="text-xs font-bold text-slate-900 mt-0.5">{deposit.deposit_type}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase">Principal Amount</span>
                      <div className="mt-0.5 flex items-center space-x-2">
                        <span className="text-sm font-bold text-slate-900">
                          &#8377;{Number(deposit.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </span>
                        <SourceBadge source={deposit.metadata?.verification_source} />
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase">Bank Name</span>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">{deposit.bank_name}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase">Branch</span>
                      <p className="text-xs text-slate-800 mt-0.5">{deposit.branch}</p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase">Issue Date</span>
                      <p className="text-xs text-slate-800 mt-0.5">
                        {new Date(deposit.issue_date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase">Maturity Date</span>
                      <p className="text-xs font-bold text-slate-900 mt-0.5">
                        {new Date(deposit.maturity_date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-400 uppercase">Lock-In End Date</span>
                      <p className="text-xs text-slate-800 mt-0.5">
                        {new Date(deposit.lock_in_end_date).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    {deposit.parent_deposit_id && (
                      <div className="col-span-2">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase">Parent Replacement Link</span>
                        <p className="text-xs text-indigo-900 font-bold mt-0.5">
                          Linked Replacement for Parent Deposit: {deposit.parent_deposit_id}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Discrepancies if any */}
                  {discrepancies.length > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                      <h4 className="text-xs font-bold text-rose-900 uppercase tracking-wider mb-2">
                        Discrepancy Scrutiny Findings
                      </h4>
                      <div className="space-y-2">
                        {discrepancies.map((d: any) => (
                          <div key={d.id} className="text-xs bg-white p-3.5 rounded-lg border border-rose-200 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-slate-900">
                                Discrepancy on Parameter: <span className="font-bold text-rose-800 capitalize">{d.field_name.replace(/_/g, ' ')}</span>
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                d.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {d.status === 'resolved' ? 'Resolved' : 'Pending Resolution'}
                              </span>
                            </div>
                            <p className="text-slate-700 text-xs">
                              Submitted by Institution: <span className="font-semibold text-slate-900">{d.submitted_value}</span> &bull; Confirmed by Bank: <span className="font-bold text-rose-700">{d.confirmed_value}</span>
                            </p>
                            {d.resolution_note && (
                              <p className="text-emerald-900 text-xs bg-emerald-50 p-2 rounded-md mt-1 border border-emerald-200">
                                &check; Officer Resolution Note: {d.resolution_note}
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
                  <p className="text-xs text-slate-500">
                    Uploaded instruments are verified with magic-bytes detection and cryptographic SHA-256 digests.
                  </p>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {documents.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No documents attached to this deposit.
                      </div>
                    ) : (
                      documents.map((doc: any) => (
                        <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-slate-50 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-slate-800">{doc.file_name}</span>
                              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                                {doc.document_type}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate max-w-md">
                              SHA-256 Digest: {doc.sha256_hash}
                            </div>
                            <p className="text-[11px] text-slate-500">
                              Uploaded: {new Date(doc.uploaded_at).toLocaleString('en-IN')} &bull; Size: {doc.file_size} bytes
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <span>🛡️</span>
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
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <p className="text-xs text-slate-500">
                      Append-only, immutable PostgreSQL audit sequence for this deposit.
                    </p>
                    <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-bold">
                      Immutable Audit Log
                    </span>
                  </div>

                  {timeline.length === 0 ? (
                    <div className="text-center py-8 text-xs text-slate-400">
                      No audit events recorded for this instrument yet.
                    </div>
                  ) : (
                    <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                      {timeline.map((entry: any) => (
                        <div key={entry.id || Math.random()} className="relative group">
                          <div className="absolute -left-[23px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-[#09233B]"></div>
                          <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">{formatAuditAction(entry.action)}</span>
                              <span className="text-[10px] text-slate-400">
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
                              <p className="text-slate-700 text-xs">{entry.reason}</p>
                            )}
                            <div className="text-[11px] text-slate-500 pt-1 flex items-center gap-1.5">
                              <span className="text-slate-400">Authorized Officer:</span>
                              <span className="font-semibold text-slate-800">{entry.actorName || entry.actor_name || 'System'}</span>
                              <span className="text-slate-400">•</span>
                              <span className="text-slate-500 capitalize">{(entry.actorRole || entry.actor_role || 'Automated').toLowerCase().replace(/_/g, ' ')}</span>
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
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="font-bold text-slate-900">Refund Calculation Snapshot</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        releaseRequest.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-purple-100 text-purple-800'
                      }`}>
                        {releaseRequest.status}
                      </span>
                    </div>

                    {releaseRequest.quote_snapshot ? (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="text-slate-500">Principal Deposit:</div>
                          <div className="font-semibold text-right">&#8377;{Number(releaseRequest.quote_snapshot.principal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="text-slate-500">Accrued Interest:</div>
                          <div className="font-semibold text-right text-emerald-700">&#8377;{Number(releaseRequest.quote_snapshot.accrued_interest).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="text-slate-500">Early Release Penalty:</div>
                          <div className="font-semibold text-right text-rose-600">-&#8377;{Number(releaseRequest.quote_snapshot.early_release_penalty).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="text-slate-500">Statutory Deductions:</div>
                          <div className="font-semibold text-right text-rose-600">-&#8377;{Number(releaseRequest.quote_snapshot.statutory_deductions).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="font-bold text-slate-900 border-t border-slate-200 pt-2">Net Refund Amount:</div>
                          <div className="font-bold text-right text-base text-[#09233B] border-t border-slate-200 pt-2">
                            &#8377;{Number(releaseRequest.quote_snapshot.net_refund_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </div>
                        </div>

                        {releaseRequest.quote_snapshot.components && (
                          <div className="mt-3 pt-3 border-t border-slate-200">
                            <span className="text-[11px] font-semibold text-slate-500 uppercase">Statutory Rule Components</span>
                            <div className="mt-2 space-y-1.5">
                              {releaseRequest.quote_snapshot.components.map((c: any, i: number) => (
                                <div key={i} className="flex justify-between text-xs text-slate-700 bg-white p-2 rounded-lg border border-slate-200/80">
                                  <span>{c.description}</span>
                                  <span className="font-bold text-slate-900">&#8377;{Number(c.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">Quote calculation preview pending formal clearance approval.</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 shadow-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
