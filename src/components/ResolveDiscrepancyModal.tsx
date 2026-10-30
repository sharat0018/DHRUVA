'use client';

import React, { useState } from 'react';

interface ResolveDiscrepancyModalProps {
  deposit: any;
  discrepancy: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ResolveDiscrepancyModal({
  deposit,
  discrepancy,
  onClose,
  onSuccess,
}: ResolveDiscrepancyModalProps) {
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!deposit || !discrepancy) return null;

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setError('A formal resolution note is required.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/deposits/${deposit.id}/resolve-discrepancy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          discrepancyId: discrepancy.id,
          resolverId: 'regional-officer-demo',
          resolutionNote: note,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to resolve discrepancy');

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
            <h3 className="text-base font-bold text-slate-900">Resolve Scrutiny Discrepancy</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Deposit Reference: <span className="font-bold text-slate-800">{deposit.reference_number}</span>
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

        <form onSubmit={handleResolve} className="p-6 space-y-4 text-xs">
          <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-xl text-rose-900 space-y-1.5">
            <div className="font-bold text-rose-950">
              Mismatched Parameter: {discrepancy.field_name.replace(/_/g, ' ').toUpperCase()}
            </div>
            <div className="text-xs text-slate-700">
              Submitted by Institution: <span className="font-semibold text-slate-900">{discrepancy.submitted_value}</span>
            </div>
            <div className="text-xs text-rose-900">
              Confirmed by Bank: <span className="font-bold">{discrepancy.confirmed_value}</span>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Officer Resolution &amp; Scrutiny Explanation *
            </label>
            <textarea
              required
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Bank confirmation certificate reviewed. Institution furnished updated endorsement slip confirming discrepancy rectified."
              className="w-full rounded border border-slate-300 p-2 text-xs text-slate-800"
            />
          </div>

          <div className="rounded bg-sky-50 p-2 text-[11px] text-sky-800">
            &check; Once resolved, the deposit returns from <span className="font-bold">Discrepancy</span> to <span className="font-bold">Furnished</span> for final verification.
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
              className="px-4 py-1.5 rounded bg-amber-600 text-white font-semibold hover:bg-amber-700 disabled:opacity-50 shadow-xs"
            >
              {loading ? 'Resolving...' : 'Confirm Resolution'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

