'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FileText,
  Upload,
  CheckCircle2,
  Search,
  ShoppingCart,
  Clock,
  Image as ImageIcon,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useStore } from '@/components/StoreProvider';
import { QUOTATION_STATUS_COLORS, QUOTATION_STATUS_LABELS } from '@/lib/constants';

interface QuotationItemUI {
  id: string;
  productId: string | null;
  productName: string;
  partNumber: string | null;
  oemNumber: string | null;
  productType: string | null;
  availability: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
  isAlternative: boolean;
  notes: string | null;
}

interface QuotationUI {
  id: string;
  quoteNumber: string;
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
  createdAt: string;
  items: QuotationItemUI[];
}

function QuotationsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, addToCart, formatPrice, notify } = useStore();
  const [tab, setTab] = useState<'submit' | 'track'>('submit');

  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    manufacturer: (params.get('manufacturer') === 'BYD' ? 'BYD' : 'SUZUKI') as 'SUZUKI' | 'BYD',
    vehicleModel: params.get('model') || '',
    vehicleYear: params.get('year') || '',
    partDescription: params.get('part') || '',
    partNumber: params.get('partNumber') || '',
    additionalNotes: '',
    photoUrl: '',
  });

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createdQuote, setCreatedQuote] = useState<QuotationUI | null>(null);

  const [myQuotes, setMyQuotes] = useState<QuotationUI[]>([]);
  const [lookupNumber, setLookupNumber] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        customerName: f.customerName || user.name,
        customerEmail: f.customerEmail || user.email,
        customerPhone: f.customerPhone || user.phone || '',
      }));
      fetch('/api/quotations', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => setMyQuotes(d.quotations ?? []));
    }
  }, [user]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setForm((f) => ({ ...f, photoUrl: data.url }));
      notify('Part photo uploaded!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          vehicleYear: form.vehicleYear ? Number(form.vehicleYear) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit');
      setCreatedQuote(data.quotation);
      setMyQuotes((prev) => [data.quotation, ...prev]);
      notify(`Quotation #${data.quotation.quoteNumber} submitted!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Submission error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(
      `/api/quotations?quoteNumber=${encodeURIComponent(lookupNumber)}&phone=${encodeURIComponent(lookupPhone)}`
    );
    const data = await res.json();
    if (!res.ok) return notify(data.error || 'Quote not found', 'error');
    setMyQuotes(data.quotations ?? []);
  };

  const handleAccept = async (quote: QuotationUI) => {
    const res = await fetch(`/api/quotations/${quote.id}/accept`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) return notify(data.error || 'Cannot accept quotation', 'error');
    for (const item of data.cartItems ?? []) {
      addToCart(item, item.quantity, false);
    }
    notify('Quotation accepted! Items added to your cart.');
    router.push('/checkout');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-10 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-black flex items-center gap-2.5">
            <FileText className="h-7 w-7 text-seli-red" /> Request a Spare Part Quotation
          </h1>
          <p className="text-sm text-slate-500">
            Don&apos;t know the exact part name or OEM number? Upload a photo of your Suzuki or BYD part and receive pricing, availability, and alternatives directly from our owner desk &amp; Telegram.
          </p>
        </div>

        <div className="flex gap-3 border-b border-slate-200 dark:border-obsidian-800">
          <button
            onClick={() => setTab('submit')}
            className={`pb-3 text-sm font-extrabold border-b-2 transition ${
              tab === 'submit' ? 'border-seli-red text-seli-red' : 'border-transparent text-slate-500'
            }`}
          >
            Submit New Request
          </button>
          <button
            onClick={() => setTab('track')}
            className={`pb-3 text-sm font-extrabold border-b-2 transition ${
              tab === 'track' ? 'border-seli-blue text-seli-blue' : 'border-transparent text-slate-500'
            }`}
          >
            My Quotations &amp; Track Quote ({myQuotes.length})
          </button>
        </div>

        {tab === 'submit' ? (
          createdQuote ? (
            <div className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-8 text-center space-y-4">
              <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
              <h2 className="text-2xl font-black">Quotation Request Received!</h2>
              <p className="text-sm">
                Your Quote Number is <strong className="font-mono text-base text-seli-blue">{createdQuote.quoteNumber}</strong>.
                Our team has been notified on the Dashboard &amp; Telegram Bot.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={() => { setCreatedQuote(null); setTab('track'); }}
                  className="rounded-xl bg-seli-blue px-5 py-2.5 text-xs font-bold text-white"
                >
                  View Quotation Status
                </button>
                <button
                  onClick={() => setCreatedQuote(null)}
                  className="rounded-xl border border-slate-300 px-5 py-2.5 text-xs font-bold dark:border-obsidian-700"
                >
                  Submit Another Part
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 dark:border-obsidian-800 dark:bg-obsidian-900"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Manufacturer *</label>
                  <select
                    value={form.manufacturer}
                    onChange={(e) => setForm({ ...form, manufacturer: e.target.value as 'SUZUKI' | 'BYD' })}
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm font-bold dark:border-obsidian-700"
                  >
                    <option value="SUZUKI" className="text-obsidian-950">Suzuki</option>
                    <option value="BYD" className="text-obsidian-950">BYD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Vehicle Model *</label>
                  <input
                    required
                    value={form.vehicleModel}
                    onChange={(e) => setForm({ ...form, vehicleModel: e.target.value })}
                    placeholder="e.g. Swift, Jimny, Atto 3, Seal"
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-obsidian-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Manufacturing Year</label>
                  <input
                    type="number"
                    min="1990"
                    max="2028"
                    value={form.vehicleYear}
                    onChange={(e) => setForm({ ...form, vehicleYear: e.target.value })}
                    placeholder="e.g. 2024"
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-obsidian-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Part Description *</label>
                <textarea
                  required
                  rows={3}
                  value={form.partDescription}
                  onChange={(e) => setForm({ ...form, partDescription: e.target.value })}
                  placeholder="Describe the spare part you need (e.g., Front right headlight assembly, Blade battery cooling valve, timing kit)..."
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-obsidian-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Part / OEM Number (Optional)</label>
                  <input
                    value={form.partNumber}
                    onChange={(e) => setForm({ ...form, partNumber: e.target.value })}
                    placeholder="e.g. 16510-61A31 or SC2E-3724100"
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm font-mono dark:border-obsidian-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Upload Part Photograph (Optional)</label>
                  <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-2.5 px-4 text-xs font-bold cursor-pointer hover:border-seli-blue dark:border-obsidian-700">
                    <Upload className="h-4 w-4 text-seli-blue" />
                    {uploading ? 'Uploading...' : form.photoUrl ? 'Photo Attached ✓ (Click to replace)' : 'Choose Image (JPG/PNG/WebP)'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold mb-1">Your Name *</label>
                  <input
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-obsidian-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Contact Phone *</label>
                  <input
                    required
                    value={form.customerPhone}
                    onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                    placeholder="+251 9..."
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-obsidian-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-obsidian-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Additional Information (Chassis/VIN, Preferred Grade)</label>
                <input
                  value={form.additionalNotes}
                  onChange={(e) => setForm({ ...form, additionalNotes: e.target.value })}
                  placeholder="e.g. Prefer Genuine or OEM, VIN prefix LGXCE..."
                  className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-obsidian-700"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-seli-red px-8 py-3 text-sm font-extrabold text-white shadow-glow-red hover:bg-seli-red-dark disabled:opacity-50"
              >
                <FileText className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Price Quote Request'}
              </button>
            </form>
          )
        ) : (
          <div className="space-y-6">
            <form onSubmit={handleLookup} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap gap-2.5 dark:border-obsidian-800 dark:bg-obsidian-900">
              <input
                value={lookupNumber}
                onChange={(e) => setLookupNumber(e.target.value)}
                placeholder="Quote Number (e.g. QT-2026-1002)"
                className="flex-1 min-w-[180px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono dark:border-obsidian-700 dark:bg-obsidian-950"
              />
              <input
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                placeholder="Phone Number"
                className="flex-1 min-w-[160px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-950"
              />
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-4 py-2 text-xs font-bold text-white">
                <Search className="h-3.5 w-3.5" /> Lookup Quote
              </button>
            </form>

            <div className="space-y-4">
              {myQuotes.map((q) => (
                <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-obsidian-800 dark:bg-obsidian-900">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-black text-seli-blue">{q.quoteNumber}</span>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${QUOTATION_STATUS_COLORS[q.status] || ''}`}>
                          {QUOTATION_STATUS_LABELS[q.status] || q.status}
                        </span>
                      </div>
                      <p className="text-sm font-bold mt-1">
                        {q.manufacturer} {q.vehicleModel} {q.vehicleYear ?? ''}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{q.partDescription}</p>
                    </div>
                    <div className="text-right text-xs text-slate-400">
                      <Clock className="h-3 w-3 inline mr-1" />
                      {new Date(q.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  {q.photoUrl && (
                    <a href={q.photoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-seli-blue hover:underline">
                      <ImageIcon className="h-3.5 w-3.5" /> View Uploaded Part Photo
                    </a>
                  )}

                  {q.adminResponse && (
                    <div className="rounded-xl bg-blue-500/10 border border-blue-500/20 p-3.5 text-xs space-y-1">
                      <div className="font-extrabold text-seli-blue">Owner Response:</div>
                      <p>{q.adminResponse}</p>
                      {q.deliveryEstimate && (
                        <p className="text-slate-500"><strong>Delivery Estimate:</strong> {q.deliveryEstimate}</p>
                      )}
                    </div>
                  )}

                  {q.items?.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-extrabold uppercase text-slate-400">Quoted Parts</div>
                      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-obsidian-800 dark:border-obsidian-700">
                        {q.items.map((item) => (
                          <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
                            <div>
                              <span className="font-bold">{item.productName}</span>
                              {item.isAlternative && (
                                <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">
                                  Alternative Option
                                </span>
                              )}
                              <div className="text-[11px] text-slate-500 font-mono">
                                {[item.productType, item.partNumber, item.availability].filter(Boolean).join(' • ')}
                              </div>
                            </div>
                            <div className="font-extrabold text-sm">
                              {formatPrice(item.unitPrice)} × {item.quantity}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <div className="text-sm font-black">
                          Estimated Total: <span className="text-seli-blue">{formatPrice(q.estimatedTotal ?? 0)}</span>
                        </div>
                        {(q.status === 'QUOTED' || q.status === 'ACCEPTED') && (
                          <button
                            onClick={() => handleAccept(q)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" /> Accept Quote &amp; Checkout
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {myQuotes.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-obsidian-700">
                  No quotations found yet. Sign in or lookup using your Quote Number and Phone.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function QuotationsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <QuotationsInner />
    </Suspense>
  );
}
