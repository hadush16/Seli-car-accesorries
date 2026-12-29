'use client';

import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface InvRow {
  id: string;
  productId: string;
  quantity: number;
  minStockLevel: number;
  warehouseLocation: string | null;
  product: { name: string; sku: string; sellingPrice: number; category: { name: string } };
}

interface TxRow {
  id: string;
  type: string;
  quantityDelta: number;
  previousQuantity: number;
  newQuantity: number;
  note: string | null;
  createdAt: string;
  inventory: { product: { sku: string; name: string } };
}

export default function AdminInventoryPage() {
  const { notify } = useStore();
  const [items, setItems] = useState<InvRow[]>([]);
  const [txs, setTxs] = useState<TxRow[]>([]);

  const load = () => {
    fetch('/api/admin/inventory', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        setItems(d.items ?? []);
        setTxs(d.transactions ?? []);
      });
  };
  useEffect(() => { load(); }, []);

  const adjust = async (productId: string, delta: number) => {
    const res = await fetch('/api/admin/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantityDelta: delta, type: delta > 0 ? 'RESTOCK' : 'ADJUSTMENT' }),
    });
    if (res.ok) {
      notify(`Stock adjusted (${delta > 0 ? '+' : ''}${delta})`);
      load();
    } else {
      const e = await res.json();
      notify(e.error || 'Failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-extrabold">Inventory & Low-Stock Monitor</h1>
        <a href="/api/admin/analytics/export?type=inventory" className="inline-flex items-center gap-1.5 rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white">
          <Download className="h-3.5 w-3.5" /> Export Inventory CSV
        </a>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto dark:border-obsidian-800 dark:bg-obsidian-900">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500">
            <tr><th className="p-3">SKU</th><th className="p-3">Product</th><th className="p-3">Stock</th><th className="p-3">Min Alert</th><th className="p-3 text-right">Quick Adjust</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-obsidian-800">
            {items.map((i) => (
              <tr key={i.id}>
                <td className="p-3 font-mono font-bold">{i.product.sku}</td>
                <td className="p-3">{i.product.name}</td>
                <td className={`p-3 font-extrabold ${i.quantity === 0 ? 'text-rose-500' : i.quantity <= i.minStockLevel ? 'text-amber-500' : 'text-emerald-500'}`}>{i.quantity}</td>
                <td className="p-3 text-slate-500">{i.minStockLevel}</td>
                <td className="p-3 text-right space-x-1.5">
                  <button onClick={() => adjust(i.productId, -1)} className="rounded border border-slate-300 px-2 py-0.5 font-bold hover:border-rose-500 dark:border-obsidian-700">-1</button>
                  <button onClick={() => adjust(i.productId, 5)} className="rounded border border-slate-300 px-2 py-0.5 font-bold hover:border-emerald-500 dark:border-obsidian-700">+5</button>
                  <button onClick={() => adjust(i.productId, 10)} className="rounded bg-electric/15 px-2 py-0.5 font-bold text-electric">+10</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-obsidian-800 dark:bg-obsidian-900">
        <h2 className="font-extrabold text-sm mb-3">Inventory Transaction History</h2>
        <div className="space-y-1.5 text-xs max-h-64 overflow-y-auto">
          {txs.map((t) => (
            <div key={t.id} className="flex justify-between border-b border-slate-100 dark:border-obsidian-800 py-1.5">
              <span><code className="font-mono font-bold">{t.inventory.product.sku}</code> • {t.type} ({t.previousQuantity} → <strong>{t.newQuantity}</strong>) — {t.note}</span>
              <span className={t.quantityDelta >= 0 ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>{t.quantityDelta >= 0 ? '+' : ''}{t.quantityDelta}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
