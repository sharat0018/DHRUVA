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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#262626]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg rounded-xl bg-white shadow-2xl border border-[#D2DFEE] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#D2DFEE] bg-[#EEF3F9]/60 flex items-center justify-between">
          <div>
            <h3 className="text-[18px] font-bold text-[#262626] font-serif">Initiate FDR Renewal</h3>
            <p className="text-[13px] text-[#595959] mt-0.5">
              Links replacement FDR to parent <span className="font-semibold text-[#1F497D]">{deposit.reference_number}</span>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-[14px]">
          <div className="rounded-lg bg-[#FFF8E6] p-3.5 border border-[#F9DC96] text-[#7A4D05] text-[13px] space-y-1">
            <p>• Parent deposit will transition to <span className="font-semibold">Renewal pending</span>.</p>
            <p>• Replacement FDR will be created in <span className="font-semibold">Furnished</span> state.</p>
            <p>• Upon verification of replacement, parent automatically becomes <span className="font-semibold">Superseded</span>.</p>
          </div>

          <div>
            <label htmlFor="renewal-ref" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
              Replacement FDR Reference # *
            </label>
            <input
              id="renewal-ref"
              type="text"
              required
              value={refNum}
              onChange={(e) => setRefNum(e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D9E2EC] px-3 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="renewal-bank" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Bank Name *
              </label>
              <input
                id="renewal-bank"
                type="text"
                required
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-3 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
              />
            </div>
            <div>
              <label htmlFor="renewal-branch" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Branch *
              </label>
              <input
                id="renewal-branch"
                type="text"
                required
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-3 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
              />
            </div>
          </div>

          <div>
            <label htmlFor="renewal-amount" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
              Renewal Principal Amount (INR) *
            </label>
            <input
              id="renewal-amount"
              type="number"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-11 rounded-lg border border-[#D9E2EC] px-3 text-[14px] text-[#262626] tabular-nums outline-none focus:border-[#1F497D] focus:ring-2 focus:ring-[#1F497D]/20 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="renewal-issue" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Issue Date *
              </label>
              <input
                id="renewal-issue"
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-2.5 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] transition"
              />
            </div>
            <div>
              <label htmlFor="renewal-maturity" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Maturity Date *
              </label>
              <input
                id="renewal-maturity"
                type="date"
                required
                value={maturityDate}
                onChange={(e) => setMaturityDate(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-2.5 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] transition"
              />
            </div>
            <div>
              <label htmlFor="renewal-lockin" className="block text-[13px] font-semibold text-[#262626] mb-1.5">
                Lock-in End *
              </label>
              <input
                id="renewal-lockin"
                type="date"
                required
                value={lockInEndDate}
                onChange={(e) => setLockInEndDate(e.target.value)}
                className="w-full h-11 rounded-lg border border-[#D9E2EC] px-2.5 text-[14px] text-[#262626] outline-none focus:border-[#1F497D] transition"
              />
            </div>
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
              {loading ? 'Initiating...' : 'Initiate Renewal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
