'use client';

import React, { useEffect, useState } from 'react';
import { FileText, Image as ImageIcon, Plus, Send, Trash2 } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';
import { QUOTATION_STATUS_COLORS, QUOTATION_STATUS_LABELS } from '@/lib/constants';

interface QuoteItem {
  productName: string;
  partNumber: string;
  productType: string;
  availability: string;
  unitPrice: string;
  quantity: string;
  isAlternative: boolean;
}

interface QuoteRow {
  id: string;
  quoteNumber: string;
  customerName: string;
  customerPhone: string;
  manufacturer: string;
  vehicleModel: string;
  vehicleYear: number | null;
  partDescription: string;
  partNumber: string | null;
  photoUrl: string | null;
  status: string;
  estimatedTotal: number | null;
  deliveryEstimate: string | null;
  adminResponse: string | null;
  source: string;
  items: Array<{ id: string; productName: string; unitPrice: number; quantity: number; partNumber: string | null; productType: string | null; availability: string; isAlternative: boolean }>;
}

export default function AdminQuotationsPage() {
  const { notify } = useStore();
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [activeQuote, setActiveQuote] = useState<QuoteRow | null>(null);
  const [adminResponse, setAdminResponse] = useState('');
  const [deliveryEstimate, setDeliveryEstimate] = useState('Same-day pickup / 24h courier');
  const [items, setItems] = useState<QuoteItem[]>([]);

  const load = () =>
    fetch('/api/admin/quotations', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setQuotes(d.quotations ?? []));

  useEffect(() => {
    load();
  }, []);

  const openRespond = (q: QuoteRow) => {
    setActiveQuote(q);
    setAdminResponse(q.adminResponse || '');
    setDeliveryEstimate(q.deliveryEstimate || 'Same-day pickup / 24h delivery');
    setItems(
      q.items.length > 0
        ? q.items.map((i) => ({
            productName: i.productName,
            partNumber: i.partNumber || '',
            productType: i.productType || 'GENUINE',
            availability: i.availability,
            unitPrice: String(i.unitPrice),
            quantity: String(i.quantity),
            isAlternative: i.isAlternative,
          }))
        : [{ productName: q.partDescription.slice(0, 60), partNumber: q.partNumber || '', productType: 'GENUINE', availability: 'IN_STOCK', unitPrice: '50', quantity: '1', isAlternative: false }]
    );
  };

  const sendResponse = async () => {
    if (!activeQuote) return;
    const res = await fetch(`/api/admin/quotations/${activeQuote.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'QUOTED',
        adminResponse,
        deliveryEstimate,
        items: items.map((i) => ({
          ...i,
          unitPrice: Number(i.unitPrice),
          quantity: Number(i.quantity),
        })),
      }),
    });
    if (res.ok) {
      notify(`Quote #${activeQuote.quoteNumber} sent to customer!`);
      setActiveQuote(null);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black flex items-center gap-2">
        <FileText className="h-6 w-6 text-seli-red" /> Quotations &amp; Price Requests ({quotes.length})
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {quotes.map((q) => (
            <div key={q.id} className={`rounded-2xl border bg-white p-4 space-y-2 dark:bg-obsidian-900 ${activeQuote?.id === q.id ? 'border-seli-blue ring-2 ring-seli-blue/20' : 'border-slate-200 dark:border-obsidian-800'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-seli-blue">{q.quoteNumber}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${QUOTATION_STATUS_COLORS[q.status] || ''}`}>
                    {QUOTATION_STATUS_LABELS[q.status] || q.status}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">{q.source}</span>
                </div>
                <button onClick={() => openRespond(q)} className="rounded-lg bg-seli-blue px-3 py-1 text-xs font-bold text-white">
                  Respond
                </button>
              </div>
              <div className="text-sm font-bold">{q.manufacturer} {q.vehicleModel} {q.vehicleYear ?? ''}</div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{q.partDescription}</p>
              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>{q.customerName} • {q.customerPhone}</span>
                {q.photoUrl && (
                  <a href={q.photoUrl} target="_blank" rel="noreferrer" className="text-seli-blue font-bold inline-flex items-center gap-1">
                    <ImageIcon className="h-3 w-3" /> Customer Photo
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5">
          {activeQuote ? (
            <div className="rounded-2xl border border-seli-blue/40 bg-white p-5 space-y-4 sticky top-6 dark:bg-obsidian-900">
              <h2 className="text-sm font-black">Reply to #{activeQuote.quoteNumber}</h2>
              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div key={idx} className="rounded-xl border p-3 space-y-2 text-xs dark:border-obsidian-700">
                    <div className="flex gap-2">
                      <input value={item.productName} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, productName: e.target.value } : x))} placeholder="Product name" className="flex-1 rounded border px-2 py-1 bg-transparent dark:border-obsidian-700" />
                      <button onClick={() => setItems((arr) => arr.filter((_, i) => i !== idx))} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <input value={item.partNumber} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, partNumber: e.target.value } : x))} placeholder="Part #" className="rounded border px-2 py-1 font-mono bg-transparent dark:border-obsidian-700" />
                      <input type="number" value={item.unitPrice} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, unitPrice: e.target.value } : x))} placeholder="Price USD" className="rounded border px-2 py-1 bg-transparent dark:border-obsidian-700" />
                      <input type="number" value={item.quantity} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, quantity: e.target.value } : x))} placeholder="Qty" className="rounded border px-2 py-1 bg-transparent dark:border-obsidian-700" />
                    </div>
                    <div className="flex items-center justify-between">
                      <select value={item.availability} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, availability: e.target.value } : x))} className="rounded border px-2 py-1 bg-transparent dark:border-obsidian-700">
                        <option value="IN_STOCK" className="text-obsidian-950">In Stock</option>
                        <option value="PRE_ORDER" className="text-obsidian-950">Special Order</option>
                      </select>
                      <label className="flex items-center gap-1"><input type="checkbox" checked={item.isAlternative} onChange={(e) => setItems((arr) => arr.map((x, i) => i === idx ? { ...x, isAlternative: e.target.checked } : x))} /> Alternative</label>
                    </div>
                  </div>
                ))}
                <button
                  onClick={() => setItems((arr) => [...arr, { productName: '', partNumber: '', productType: 'AFTERMARKET', availability: 'IN_STOCK', unitPrice: '40', quantity: '1', isAlternative: true }])}
                  className="inline-flex items-center gap-1 text-xs font-bold text-seli-blue"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Quoted / Alternative Part
                </button>
              </div>
              <input value={deliveryEstimate} onChange={(e) => setDeliveryEstimate(e.target.value)} placeholder="Delivery estimate" className="w-full rounded-lg border px-3 py-2 text-xs bg-transparent dark:border-obsidian-700" />
              <textarea rows={3} value={adminResponse} onChange={(e) => setAdminResponse(e.target.value)} placeholder="Reply note to customer..." className="w-full rounded-lg border px-3 py-2 text-xs bg-transparent dark:border-obsidian-700" />
              <button onClick={sendResponse} className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-seli-blue py-2.5 text-xs font-bold text-white">
                <Send className="h-4 w-4" /> Send Quotation Response
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed p-10 text-center text-xs text-slate-400 dark:border-obsidian-700">
              Select a quotation request on the left to reply with prices, availability &amp; alternatives.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
