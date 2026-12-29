'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, Package, CheckCircle2, Truck, Printer, RotateCcw } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS, ORDER_TIMELINE_STEPS } from '@/lib/constants';
import { useStore } from '@/components/StoreProvider';

interface TrackedOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  currency: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  guestName: string | null;
  shippingAddressJson: string;
  createdAt: string;
  items: Array<{ id: string; productName: string; productSku: string; quantity: number; unitPrice: number; totalPrice: number }>;
  shipments: Array<{ carrier: string | null; trackingNumber: string | null; status: string }>;
  statusHistory: Array<{ id: string; status: string; note: string | null; actorName: string | null; createdAt: string }>;
  payments: Array<{ provider: string; transactionRef: string; status: string }>;
}

function TrackOrderInner() {
  const sp = useSearchParams();
  const { notify } = useStore();
  const [orderNum, setOrderNum] = useState(sp.get('orderNumber') ?? '');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [bankRef, setBankRef] = useState('');

  const lookup = async (num: string) => {
    const clean = num.trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(clean)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setOrder(null);
        setError(data.error || 'Order not found.');
      } else {
        setOrder(data.order);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = sp.get('orderNumber');
    if (initial) lookup(initial);
  }, [sp]);

  const submitBankRef = async () => {
    if (!order || !bankRef.trim()) return;
    const res = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber: order.orderNumber, provider: order.paymentMethod, transactionRef: bankRef.trim() }),
    });
    const data = await res.json();
    notify(data.message || 'Submitted');
    lookup(order.orderNumber);
  };

  const requestRefund = async () => {
    if (!order || refundReason.trim().length < 5) return notify('Enter a brief reason (5+ chars).', 'error');
    const res = await fetch(`/api/orders/${order.orderNumber}/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: refundReason }),
    });
    if (res.ok) {
      notify('Refund request submitted and sent to our team!');
      setRefundReason('');
      lookup(order.orderNumber);
    }
  };

  const activeIdx = order ? ORDER_TIMELINE_STEPS.indexOf(order.status as (typeof ORDER_TIMELINE_STEPS)[number]) : -1;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-10 space-y-8">
        <div className="text-center max-w-xl mx-auto">
          <Package className="h-10 w-10 text-electric mx-auto mb-2" />
          <h1 className="text-3xl font-extrabold">Track Your Order</h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter your ApexDrive order number (e.g. <code className="text-electric">APX-20261001</code>) for live status synced with Telegram & warehouse.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookup(orderNum);
            }}
            className="flex gap-2 mt-5"
          >
            <input
              value={orderNum}
              onChange={(e) => setOrderNum(e.target.value.toUpperCase())}
              placeholder="APX-20261001"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-mono uppercase dark:border-obsidian-700 dark:bg-obsidian-900"
            />
            <button className="inline-flex items-center gap-2 rounded-xl bg-electric px-6 py-3 text-sm font-bold text-white shadow-glow">
              <Search className="h-4 w-4" /> Track
            </button>
          </form>
          {error && <p className="text-sm text-rose-500 font-semibold mt-3">{error}</p>}
        </div>

        {loading && <div className="h-60 rounded-2xl bg-slate-200 dark:bg-obsidian-800 animate-pulse" />}

        {order && (
          <div className="space-y-6">
            {sp.get('new') === '1' && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-500 shrink-0" />
                <div className="text-sm">
                  <div className="font-extrabold">Thank you! Your order #{order.orderNumber} is confirmed.</div>
                  <div className="text-xs opacity-85">Our store team & Telegram Bot have been notified immediately.</div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6 dark:border-obsidian-800 dark:bg-obsidian-900">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-obsidian-800 pb-4">
                <div>
                  <div className="text-xs font-bold text-slate-400">ORDER NUMBER</div>
                  <div className="text-2xl font-extrabold font-mono">#{order.orderNumber}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${ORDER_STATUS_COLORS[order.status] ?? ''}`}>
                    {ORDER_STATUS_LABELS[order.status as keyof typeof ORDER_STATUS_LABELS] ?? order.status}
                  </span>
                  <span className="rounded-full bg-slate-100 dark:bg-obsidian-800 px-3 py-1 text-xs font-bold">
                    Payment: {order.paymentStatus}
                  </span>
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold dark:border-obsidian-700"
                  >
                    <Printer className="h-3.5 w-3.5" /> Receipt
                  </button>
                </div>
              </div>

              {/* 9-stage horizontal progress bar */}
              <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
                {ORDER_TIMELINE_STEPS.map((st, idx) => {
                  const done = activeIdx >= idx;
                  return (
                    <div key={st} className="text-center">
                      <div
                        className={`mx-auto h-3 w-3 rounded-full mb-1.5 ${
                          done ? 'bg-electric shadow-glow' : 'bg-slate-200 dark:bg-obsidian-700'
                        }`}
                      />
                      <div className={`text-[10px] font-bold leading-tight ${done ? 'text-electric' : 'text-slate-400'}`}>
                        {ORDER_STATUS_LABELS[st]}
                      </div>
                    </div>
                  );
                })}
              </div>

              {order.shipments[0]?.trackingNumber && (
                <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5 flex items-center gap-3 text-sm">
                  <Truck className="h-5 w-5 text-electric" />
                  <span>
                    Carrier: <strong>{order.shipments[0].carrier}</strong> • Tracking:{' '}
                    <code className="font-mono font-bold text-electric">{order.shipments[0].trackingNumber}</code>
                  </span>
                </div>
              )}

              {/* Items */}
              <div className="space-y-2.5">
                <h3 className="font-bold text-sm">Items</h3>
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center rounded-xl bg-slate-50 px-4 py-3 text-sm dark:bg-obsidian-800/60">
                    <div>
                      <div className="font-semibold">{item.productName}</div>
                      <div className="text-xs font-mono text-slate-400">{item.productSku} × {item.quantity}</div>
                    </div>
                    <span className="font-bold">{order.currency} {item.totalPrice.toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex justify-end pt-2 text-lg font-extrabold">
                  Total: <span className="text-electric ml-2">{order.currency} {order.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              {/* Bank transfer reference submission */}
              {order.paymentStatus === 'PENDING' && order.paymentMethod === 'BANK_TRANSFER' && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2">
                  <div className="text-sm font-bold">Submit Bank Transfer Reference for Verification</div>
                  <div className="flex gap-2">
                    <input value={bankRef} onChange={(e) => setBankRef(e.target.value)} placeholder="Transaction reference number..." className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900" />
                    <button onClick={submitBankRef} className="rounded-lg bg-electric px-4 py-2 text-xs font-bold text-white">Submit</button>
                  </div>
                </div>
              )}

              {/* Activity Timeline */}
              <div>
                <h3 className="font-bold text-sm mb-2.5">Order Activity Log</h3>
                <div className="space-y-2 border-l-2 border-electric/40 pl-4">
                  {order.statusHistory.map((h) => (
                    <div key={h.id} className="text-xs">
                      <span className="font-bold">{h.status}</span> — {h.note}{' '}
                      <span className="text-slate-400">({new Date(h.createdAt).toLocaleString()})</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Refund request */}
              <div className="border-t border-slate-200 dark:border-obsidian-800 pt-4">
                <h3 className="font-bold text-sm flex items-center gap-1.5 mb-2">
                  <RotateCcw className="h-4 w-4 text-slate-400" /> Request Return or Refund
                </h3>
                <div className="flex gap-2">
                  <input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Describe reason for return/refund..." className="flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-obsidian-700" />
                  <button onClick={requestRefund} className="rounded-lg border border-rose-500/40 px-4 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500 hover:text-white transition">
                    Request
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-950" />}>
      <TrackOrderInner />
    </Suspense>
  );
}
