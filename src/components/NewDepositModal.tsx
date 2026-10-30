'use client';

import React, { useState } from 'react';

interface NewDepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewDepositModal({ isOpen, onClose, onSuccess }: NewDepositModalProps) {
  const [refNum, setRefNum] = useState('');
  const [bankName, setBankName] = useState('State Bank of India');
  const [branch, setBranch] = useState('Parliament Street, New Delhi');
  const [amount, setAmount] = useState('2500000');
  const [issueDate, setIssueDate] = useState('2024-01-01');
  const [maturityDate, setMaturityDate] = useState('2034-01-01');
  const [lockInEndDate, setLockInEndDate] = useState('2034-01-01');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Fetch default institution
      const instRes = await fetch('/api/deposits?role=AUDITOR');
      const instData = await instRes.json();
      const firstInstId = instData.deposits?.[0]?.institution_id || '00000000-0000-0000-0000-000000000001';

      const res = await fetch('/api/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          institutionId: firstInstId,
          referenceNumber: refNum || `FDR-NEW-${Date.now().toString().slice(-6)}`,
          bankName,
          branch,
          amount: Number(amount),
          issueDate,
          maturityDate,
          lockInEndDate,
          furnishImmediately: true,
          actorId: 'institution-user-demo',
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to submit deposit');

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
            <h3 className="text-[18px] font-bold text-[#262626] font-serif">Submit New FDR Instrument</h3>
            <p className="text-[13px] text-[#595959] mt-0.5">Statutory submission from Demanded to Furnished</p>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-[14px]">
          <div>
            <label htmlFor="new-fdr-ref" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
              FDR Reference / Receipt Number *
            </label>
            <input
              id="new-fdr-ref"
              type="text"
              required
              value={refNum}
              onChange={(e) => setRefNum(e.target.value)}
              placeholder="e.g. FDR-SBI-2025-998811"
              className="w-full h-11 rounded-lg border border-[#D9E2EC] px-3 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-fdr-bank" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Bank Name *
              </label>
              <input
                id="new-fdr-bank"
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-3 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
              />
            </div>
            <div>
              <label htmlFor="new-fdr-branch" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Branch *
              </label>
              <input
                id="new-fdr-branch"
                type="text"
                required
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-3 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
              />
            </div>
          </div>

          <div>
            <label htmlFor="new-fdr-amount" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
              Deposit Principal Amount (INR) *
            </label>
            <input
              id="new-fdr-amount"
              type="number"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D9E2EC] px-3 text-[14px] text-[#262626] tabular-nums outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="new-fdr-issue" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Issue Date *
              </label>
              <input
                id="new-fdr-issue"
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-2.5 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] transition"
              />
            </div>
            <div>
              <label htmlFor="new-fdr-maturity" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Maturity Date *
              </label>
              <input
                id="new-fdr-maturity"
                type="date"
                required
                value={maturityDate}
                onChange={(e) => setMaturityDate(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-2.5 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] transition"
              />
            </div>
            <div>
              <label htmlFor="new-fdr-lockin" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Lock-in End *
              </label>
              <input
                id="new-fdr-lockin"
                type="date"
                required
                value={lockInEndDate}
                onChange={(e) => setLockInEndDate(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-2.5 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] transition"
              />
            </div>
          </div>

          <div className="rounded-lg bg-[#EEF3F9] p-3 text-[13px] text-[#1F497D] border border-[#D2DFEE] space-y-1">
            <p>• Automatically generates certified PDF with cryptographic SHA-256 hash.</p>
            <p>• Enforces magic bytes verification &amp; immutable audit trail logging.</p>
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
              className="h-9 px-4 rounded-lg bg-[#1F497D] text-white font-semibold text-[13px] hover:bg-[#16365C] disabled:opacity-50 transition shadow-xs"
            >
              {loading ? 'Submitting...' : 'Submit FDR'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
