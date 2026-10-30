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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#262626]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg rounded-xl bg-white shadow-2xl border border-[#D2DFEE] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D2DFEE] bg-[#EEF3F9]/60 flex items-center justify-between">
          <div>
            <h3 className="text-[18px] font-bold text-[#262626] font-serif">Resolve Scrutiny Discrepancy</h3>
            <p className="text-[13px] text-[#595959] mt-0.5">
              Deposit Reference: <span className="font-semibold text-[#1F497D]">{deposit.reference_number}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-[#595959] hover:text-[#262626] text-xl font-bold min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="p-3 bg-[#FDF0F0] border-b border-[#F5BEBE] text-[13px] text-[#8B1E1E]">
            • {error}
          </div>
        )}

        <form onSubmit={handleResolve} className="p-6 space-y-4 text-[14px]">
          <div className="p-4 bg-[#FDF0F0] border border-[#F5BEBE] rounded-lg text-[#8B1E1E] space-y-1.5">
            <div className="font-bold text-[14px]">
              Mismatched Parameter: {discrepancy.field_name.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}
            </div>
            <div className="text-[13px] text-[#262626]">
              Submitted by Institution: <span className="font-semibold">{discrepancy.submitted_value}</span>
            </div>
            <div className="text-[13px] text-[#8B1E1E]">
              Confirmed by Bank: <span className="font-bold">{discrepancy.confirmed_value}</span>
            </div>
          </div>

          <div>
            <label htmlFor="resolution-note" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
              Officer Resolution &amp; Scrutiny Explanation *
            </label>
            <textarea
              id="resolution-note"
              required
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Bank confirmation certificate reviewed. Institution furnished updated endorsement slip confirming discrepancy rectified."
              className="w-full rounded-lg border border-[#D9E2EC] p-3 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
            />
          </div>

          <div className="rounded-lg bg-[#EAF7EE] p-3 text-[13px] text-[#0E5A26] border border-[#B6E2C2]">
            ✓ Once resolved, the deposit returns from <span className="font-semibold">Discrepancy</span> to <span className="font-semibold">Furnished</span> for final verification sign-off.
          </div>

          <div className="flex justify-end space-x-3 pt-3 border-t border-[#EEF3F9]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[#D9E2EC] text-[#262626] bg-white hover:bg-[#EEF3F9] font-semibold text-[13px] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="h-9 px-4 rounded-lg bg-[#E87A2E] text-white font-semibold text-[13px] hover:bg-[#C6621B] disabled:opacity-50 transition shadow-xs"
            >
              {loading ? 'Resolving...' : 'Confirm Resolution'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
