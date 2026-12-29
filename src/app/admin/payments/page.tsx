'use client';

import React, { useEffect, useState } from 'react';
import { useStore } from '@/components/StoreProvider';

interface PaymentData {
  providers: Array<{ code: string; name: string; regions: string; enabled: boolean; configured: boolean }>;
  payments: Array<{ id: string; provider: string; transactionRef: string; amount: number; currency: string; status: string; order: { orderNumber: string; guestName: string | null } }>;
  refunds: Array<{ id: string; amount: number; currency: string; reason: string; status: string; order: { orderNumber: string; guestName: string | null } }>;
}

export default function AdminPaymentsPage() {
  const { notify } = useStore();
  const [data, setData] = useState<PaymentData | null>(null);

  const load = () => fetch('/api/admin/payments', { cache: 'no-store' }).then((r) => r.json()).then((d) => setData(d));
  useEffect(() => { load(); }, []);

  const toggleProvider = async (code: string) => {
    if (!data) return;
    const current = data.providers.filter((p) => p.enabled).map((p) => p.code);
    const next = current.includes(code) ? current.filter((c) => c !== code) : [...current, code];
    await fetch('/api/admin/payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabledMethods: next }),
    });
    notify(`Updated ${code} availability on checkout!`);
    load();
  };

  const decideRefund = async (refundId: string, refundDecision: 'APPROVED' | 'PROCESSED' | 'REJECTED') => {
    await fetch('/api/admin/payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refundId, refundDecision }),
    });
    notify(`Refund marked ${refundDecision}`);
    load();
  };

  if (!data) return <div className="h-64 rounded-2xl bg-slate-200 dark:bg-obsidian-800 animate-pulse" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Payments, Gateways & Refunds</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.providers.map((p) => (
          <div key={p.code} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2 dark:border-obsidian-800 dark:bg-obsidian-900">
            <div className="flex justify-between items-center">
              <span className="font-bold text-sm">{p.name}</span>
              <button onClick={() => toggleProvider(p.code)} className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${p.enabled ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/15 text-slate-400'}`}>
                {p.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
            <div className="text-[11px] text-slate-500">{p.regions} • {p.configured ? 'Credentials ready' : 'Add env keys for live verify'}</div>
          </div>
        ))}
      </div>

      {data.refunds.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900">
          <h2 className="font-extrabold text-sm">Refund Requests</h2>
          {data.refunds.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-100 dark:border-obsidian-800 pb-2">
              <div><strong>#{r.order.orderNumber}</strong> ({r.currency} {r.amount.toFixed(2)}) — {r.reason} [{r.status}]</div>
              <div className="flex gap-1.5">
                <button onClick={() => decideRefund(r.id, 'PROCESSED')} className="rounded bg-emerald-600 px-2.5 py-1 text-white font-bold">Process Refund</button>
                <button onClick={() => decideRefund(r.id, 'REJECTED')} className="rounded border border-rose-500/40 px-2.5 py-1 text-rose-500 font-bold">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto dark:border-obsidian-800 dark:bg-obsidian-900">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500">
            <tr><th className="p-3">Order</th><th className="p-3">Provider</th><th className="p-3">Ref</th><th className="p-3">Amount</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-obsidian-800">
            {data.payments.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-mono font-bold">#{p.order.orderNumber}</td>
                <td className="p-3">{p.provider}</td>
                <td className="p-3 font-mono text-slate-400">{p.transactionRef}</td>
                <td className="p-3 font-bold">{p.currency} {p.amount.toFixed(2)}</td>
                <td className="p-3 font-bold text-electric">{p.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
