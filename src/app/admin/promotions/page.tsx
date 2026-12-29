'use client';

import React, { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface PromoData {
  coupons: Array<{ id: string; code: string; discountType: string; discountValue: number; minOrderAmount: number; usedCount: number; isActive: boolean }>;
  banners: Array<{ id: string; title: string; placement: string; linkUrl: string; isActive: boolean }>;
  subscribers: Array<{ id: string; email: string; createdAt: string }>;
}

export default function AdminPromotionsPage() {
  const { notify } = useStore();
  const [data, setData] = useState<PromoData | null>(null);
  const [code, setCode] = useState('');
  const [discountValue, setDiscountValue] = useState('15');
  const [discountType, setDiscountType] = useState('PERCENTAGE');

  const load = () => fetch('/api/admin/promotions', { cache: 'no-store' }).then((r) => r.json()).then((d) => setData(d));
  useEffect(() => { load(); }, []);

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/promotions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'coupon', code, discountType, discountValue: Number(discountValue), minOrderAmount: 50 }),
    });
    if (res.ok) {
      notify('Coupon created!');
      setCode('');
      load();
    }
  };

  const del = async (kind: string, id: string) => {
    await fetch(`/api/admin/promotions?kind=${kind}&id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Coupons, Banners & Newsletter</h1>

      <form onSubmit={addCoupon} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap gap-3 dark:border-obsidian-800 dark:bg-obsidian-900">
        <input required placeholder="Coupon Code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs font-mono uppercase dark:border-obsidian-700" />
        <select value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900">
          <option value="PERCENTAGE">Percentage (%)</option>
          <option value="FIXED">Fixed ($)</option>
          <option value="FREE_SHIPPING">Free Shipping</option>
        </select>
        <input type="number" placeholder="Value" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="w-24 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-obsidian-700" />
        <button className="inline-flex items-center gap-1 rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white"><Plus className="h-3.5 w-3.5" /> Add Coupon</button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 dark:border-obsidian-800 dark:bg-obsidian-900">
          <h2 className="font-extrabold text-sm">Active Coupons</h2>
          {data?.coupons.map((c) => (
            <div key={c.id} className="flex justify-between items-center text-xs border-b border-slate-100 dark:border-obsidian-800 pb-2">
              <span><code className="font-mono font-bold text-electric">{c.code}</code> — {c.discountType} ({c.discountValue}) • Used {c.usedCount}x</span>
              <button onClick={() => del('coupon', c.id)} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 dark:border-obsidian-800 dark:bg-obsidian-900">
          <h2 className="font-extrabold text-sm">Newsletter Subscribers ({data?.subscribers.length ?? 0})</h2>
          {data?.subscribers.map((s) => (
            <div key={s.id} className="text-xs border-b border-slate-100 dark:border-obsidian-800 pb-1.5">{s.email}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
