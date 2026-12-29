'use client';

import React, { useEffect, useState } from 'react';
import { useStore } from '@/components/StoreProvider';

interface ShippingRow {
  id: string;
  name: string;
  code: string;
  zone: string;
  baseFee: number;
  perKgFee: number;
  freeShippingMin: number | null;
  estimatedDays: string;
  isActive: boolean;
}

export default function AdminShippingPage() {
  const { notify } = useStore();
  const [methods, setMethods] = useState<ShippingRow[]>([]);

  const load = () => fetch('/api/admin/shipping', { cache: 'no-store' }).then((r) => r.json()).then((d) => setMethods(d.methods ?? []));
  useEffect(() => { load(); }, []);

  const toggle = async (m: ShippingRow) => {
    await fetch('/api/admin/shipping', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: m.id, isActive: !m.isActive }),
    });
    notify(`${m.name} updated`);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Shipping Zones & Rates</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {methods.map((m) => (
          <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2 dark:border-obsidian-800 dark:bg-obsidian-900">
            <div className="flex justify-between items-center">
              <div className="font-extrabold">{m.name}</div>
              <button onClick={() => toggle(m)} className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${m.isActive ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/15 text-slate-400'}`}>
                {m.isActive ? 'Active' : 'Disabled'}
              </button>
            </div>
            <div className="text-xs text-slate-500">Zone: <strong>{m.zone}</strong> • ETA: {m.estimatedDays}</div>
            <div className="text-xs">Base: <strong>${m.baseFee}</strong> • Per kg: <strong>${m.perKgFee}</strong> • Free over: <strong>{m.freeShippingMin != null ? `$${m.freeShippingMin}` : 'N/A'}</strong></div>
          </div>
        ))}
      </div>
    </div>
  );
}
