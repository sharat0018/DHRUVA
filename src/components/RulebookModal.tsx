'use client';

import React, { useState, useEffect } from 'react';
import { UserRole } from '@/lib/types';

interface RulebookModalProps {
  isOpen: boolean;
  currentRole: UserRole;
  onClose: () => void;
}

export default function RulebookModal({ isOpen, currentRole, onClose }: RulebookModalProps) {
  const [rules, setRules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    loadRules();
  }, [isOpen]);

  const loadRules = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/rules');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load rules');
      setRules(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (ruleId: string) => {
    setActivatingId(ruleId);
    try {
      const res = await fetch(`/api/rules/${ruleId}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminUserId: 'admin-officer-demo' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Activation failed');
      await loadRules();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setActivatingId(null);
    }
  };

  if (!isOpen) return null;

  const isAdmin = currentRole === 'AICTE_ADMINISTRATOR';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative w-full max-w-4xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-bold text-slate-900">
                AICTE Approval Process Handbook (APH) Rule Registry
              </h3>
              <span className="rounded bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                Traceable Engine
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Strictly versioned statutory rules across APH editions with zero unverified hardcoded values.
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg font-bold">
            &times;
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border-b border-red-200 text-xs text-red-800 flex justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="font-bold ml-2">Dismiss</button>
          </div>
        )}

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded p-3 text-xs text-amber-900 space-y-1">
            <span className="font-bold">Statutory Integrity Directive:</span>
            <p>
              Under AICTE statutory guidelines, any rule without verified clause and page citations must remain in{' '}
              <span className="font-mono font-bold text-amber-800">pending_confirmation</span> status.
              Administrative activation requires formal signoff by an AICTE Administrator and is logged in the append-only audit trail.
            </p>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-100/70 font-semibold text-slate-700">
                <tr>
                  <th scope="col" className="px-3 py-2.5">Rule Key</th>
                  <th scope="col" className="px-3 py-2.5">Edition</th>
                  <th scope="col" className="px-3 py-2.5">Value &amp; Unit</th>
                  <th scope="col" className="px-3 py-2.5">Clause &amp; Page</th>
                  <th scope="col" className="px-3 py-2.5">Status</th>
                  {isAdmin && <th scope="col" className="px-3 py-2.5 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="text-center py-8 text-slate-400">
                      Loading rule versions...
                    </td>
                  </tr>
                ) : rules.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="text-center py-8 text-slate-400">
                      No rules found.
                    </td>
                  </tr>
                ) : (
                  rules.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-3 py-2.5 font-bold font-mono text-slate-900">
                        {r.rule_key}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-700">
                        {r.edition}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-semibold text-slate-800">
                        {typeof r.value === 'object' ? JSON.stringify(r.value) : String(r.value)} {r.unit || ''}
                      </td>
                      <td className="px-3 py-2.5 text-slate-500">
                        <div>Clause: {r.clause_reference || 'TBD'}</div>
                        <div className="text-[10px] text-slate-400">Page: {r.page_reference || 'TBD'}</div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          r.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : r.status === 'pending_confirmation'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          {r.status === 'pending_confirmation' ? (
                            <button
                              disabled={activatingId === r.id}
                              onClick={() => handleActivate(r.id)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold shadow-xs disabled:opacity-50"
                            >
                              {activatingId === r.id ? 'Activating...' : 'Activate'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">&check; Active</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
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

