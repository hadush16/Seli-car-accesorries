'use client';

import React, { useEffect, useState } from 'react';
import { ORDER_STATUSES, ORDER_STATUS_COLORS } from '@/lib/constants';
import { useStore } from '@/components/StoreProvider';

interface AdminOrder {
  id: string;
  orderNumber: string;
  guestName: string | null;
  guestPhone: string | null;
  guestEmail: string | null;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  currency: string;
  totalAmount: number;
  source: string;
  createdAt: string;
  items: Array<{ id: string; productName: string; productSku: string; quantity: number; totalPrice: number }>;
  shipments: Array<{ trackingNumber: string | null }>;
}

export default function AdminOrdersPage() {
  const { notify } = useStore();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});

  const load = () => {
    fetch(`/api/admin/orders?status=${filter}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders ?? []));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const updateStatus = async (orderId: string, status: string, paymentStatus?: string) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        paymentStatus,
        trackingNumber: trackingInputs[orderId] || undefined,
      }),
    });
    if (res.ok) {
      notify(`Order updated to ${status} & synced to Telegram/tracking page!`);
      load();
    } else notify('Failed updating order', 'error');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold">Order Management ({orders.length})</h1>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold dark:border-obsidian-700 dark:bg-obsidian-900">
          <option value="ALL">All Statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono text-base font-extrabold">#{o.orderNumber}</span>
                <span className="ml-2 text-xs text-slate-500">{o.guestName} • {o.guestPhone} • {o.paymentMethod}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${ORDER_STATUS_COLORS[o.status] ?? ''}`}>{o.status}</span>
                <span className="rounded-full bg-slate-100 dark:bg-obsidian-800 px-2.5 py-0.5 text-[11px] font-bold">Pay: {o.paymentStatus}</span>
                <span className="font-extrabold text-electric">{o.currency} {o.totalAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="text-xs text-slate-500">
              {o.items.map((i) => `${i.productSku} (${i.productName}) ×${i.quantity}`).join(' • ')}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-obsidian-800">
              <input
                placeholder="Tracking # (optional)"
                value={trackingInputs[o.id] ?? o.shipments[0]?.trackingNumber ?? ''}
                onChange={(e) => setTrackingInputs({ ...trackingInputs, [o.id]: e.target.value })}
                className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-1.5 text-xs font-mono dark:border-obsidian-700"
              />
              {['CONFIRMED', 'PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].map((st) => (
                <button
                  key={st}
                  onClick={() => updateStatus(o.id, st, st === 'PAID' ? 'PAID' : undefined)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold border transition ${
                    o.status === st ? 'bg-electric text-white border-electric' : 'border-slate-300 hover:border-electric dark:border-obsidian-700'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
