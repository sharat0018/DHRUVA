'use client';

import React, { useState } from 'react';

interface RenewalModalProps {
  deposit: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function RenewalModal({ deposit, onClose, onSuccess }: RenewalModalProps) {
  const [refNum, setRefNum] = useState(deposit ? `${deposit.reference_number}-RNW` : '');
  const [bankName, setBankName] = useState(deposit?.bank_name || 'State Bank of India');
  const [branch, setBranch] = useState(deposit?.branch || 'Main Branch');
  const [amount, setAmount] = useState(deposit?.amount ? String(deposit.amount) : '2500000');
  const [issueDate, setIssueDate] = useState('2024-01-01');
  const [maturityDate, setMaturityDate] = useState('2034-01-01');
  const [lockInEndDate, setLockInEndDate] = useState('2034-01-01');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!deposit) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/deposits/${deposit.id}/renew`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorId: 'institution-user-demo',
          referenceNumber: refNum,
          bankName,
          branch,
          amount: Number(amount),
          issueDate,
          maturityDate,
          lockInEndDate,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to initiate renewal');

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Initiate FDR Renewal</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Links replacement FDR to parent <span className="font-bold text-slate-800">{deposit.reference_number}</span>
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg font-bold">
            &times;
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border-b border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="rounded bg-amber-50 p-2.5 border border-amber-200 text-amber-900 text-[11px]">
            &bull; Parent deposit will transition to <span className="font-bold">Renewal pending</span>.
            <br />
            &bull; Replacement FDR will be created in <span className="font-bold">Furnished</span> state.
            <br />
            &bull; Upon verification of replacement, parent automatically becomes <span className="font-bold">Superseded</span>.
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Replacement FDR Reference # *</label>
            <input
              type="text"
              required
              value={refNum}
              onChange={(e) => setRefNum(e.target.value)}
              className="w-full rounded border border-slate-300 p-2 text-xs text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bank Name *</label>
              <input
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Branch *</label>
              <input
                type="text"
                required
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 text-xs text-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Renewal Amount (&#8377;) *</label>
            <input
              type="number"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded border border-slate-300 p-2 text-xs text-slate-800"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Issue Date *</label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full rounded border border-slate-300 p-1.5 text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Maturity Date *</label>
              <input
                type="date"
                required
                value={maturityDate}
                onChange={(e) => setMaturityDate(e.target.value)}
                className="w-full rounded border border-slate-300 p-1.5 text-xs text-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lock-in End *</label>
              <input
                type="date"
                required
                value={lockInEndDate}
                onChange={(e) => setLockInEndDate(e.target.value)}
                className="w-full rounded border border-slate-300 p-1.5 text-xs text-slate-800"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-1.5 rounded bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 shadow-xs"
            >
              {loading ? 'Initiating...' : 'Initiate Renewal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

