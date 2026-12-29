'use client';

import React, { useEffect, useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

export default function AdminContentPage() {
  const { notify } = useStore();
  const [tab, setTab] = useState<'testimonials' | 'banners' | 'articles' | 'faqs'>('testimonials');
  const [data, setData] = useState<{
    articles: Array<{ id: string; title: string; category: string }>;
    faqs: Array<{ id: string; question: string; answer: string }>;
    testimonials: Array<{ id: string; customerName: string; vehicleOwned: string | null; rating: number; content: string }>;
    banners: Array<{ id: string; title: string; subtitle: string | null; linkUrl: string }>;
  }>({ articles: [], faqs: [], testimonials: [], banners: [] });

  const [tmForm, setTmForm] = useState({ customerName: '', vehicleOwned: '', rating: '5', content: '' });
  const [banForm, setBanForm] = useState({ title: '', subtitle: '', linkUrl: '/byd', ctaText: 'Explore' });
  const [artForm, setArtForm] = useState({ title: '', category: 'MAINTENANCE', excerpt: '', content: '' });
  const [faqForm, setFaqForm] = useState({ question: '', answer: '', category: 'General' });

  const load = () =>
    fetch('/api/admin/content', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setData({ articles: d.articles ?? [], faqs: d.faqs ?? [], testimonials: d.testimonials ?? [], banners: d.banners ?? [] }));

  useEffect(() => { load(); }, []);

  const add = async (kind: string, body: Record<string, unknown>) => {
    const res = await fetch('/api/admin/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, ...body }),
    });
    if (res.ok) { notify('Content published!'); load(); }
  };

  const del = async (kind: string, id: string) => {
    await fetch(`/api/admin/content?kind=${kind}&id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">Content, Banners, Testimonials &amp; FAQs</h1>
      <div className="flex flex-wrap gap-2 border-b pb-3 dark:border-obsidian-800">
        {(['testimonials', 'banners', 'articles', 'faqs'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-xl px-4 py-2 text-xs font-bold capitalize ${tab === t ? 'bg-seli-blue text-white' : 'bg-slate-100 dark:bg-obsidian-800'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'testimonials' && (
        <div className="space-y-4">
          <div className="rounded-2xl border bg-white p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs dark:bg-obsidian-900 dark:border-obsidian-800">
            <input placeholder="Customer Name" value={tmForm.customerName} onChange={(e) => setTmForm({ ...tmForm, customerName: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <input placeholder="Vehicle (e.g. 2024 BYD Atto 3)" value={tmForm.vehicleOwned} onChange={(e) => setTmForm({ ...tmForm, vehicleOwned: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <input type="number" min="1" max="5" placeholder="Rating" value={tmForm.rating} onChange={(e) => setTmForm({ ...tmForm, rating: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <input placeholder="Testimonial content..." value={tmForm.content} onChange={(e) => setTmForm({ ...tmForm, content: e.target.value })} className="sm:col-span-2 rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <button onClick={() => add('testimonial', { ...tmForm, rating: Number(tmForm.rating) })} className="rounded-lg bg-seli-blue text-white font-bold py-2"><Plus className="h-3.5 w-3.5 inline" /> Add Testimonial</button>
          </div>
          <div className="space-y-2">
            {data.testimonials.map((t) => (
              <div key={t.id} className="rounded-xl border bg-white p-3.5 flex justify-between items-start gap-3 text-xs dark:bg-obsidian-900 dark:border-obsidian-800">
                <div><strong>{t.customerName}</strong> ({t.vehicleOwned || 'Customer'}) — {t.rating}★<p className="text-slate-500 mt-1">{t.content}</p></div>
                <button onClick={() => del('testimonial', t.id)} className="text-rose-500"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'banners' && (
        <div className="space-y-4">
          <div className="rounded-2xl border bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs dark:bg-obsidian-900 dark:border-obsidian-800">
            <input placeholder="Banner Title" value={banForm.title} onChange={(e) => setBanForm({ ...banForm, title: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <input placeholder="Link URL (e.g. /byd)" value={banForm.linkUrl} onChange={(e) => setBanForm({ ...banForm, linkUrl: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <input placeholder="Subtitle" value={banForm.subtitle} onChange={(e) => setBanForm({ ...banForm, subtitle: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <button onClick={() => add('banner', banForm)} className="rounded-lg bg-seli-blue text-white font-bold py-2"><Plus className="h-3.5 w-3.5 inline" /> Add Banner</button>
          </div>
          {data.banners.map((b) => (
            <div key={b.id} className="rounded-xl border bg-white p-3.5 flex justify-between items-center text-xs dark:bg-obsidian-900 dark:border-obsidian-800">
              <div><strong>{b.title}</strong> — <span className="text-slate-500">{b.subtitle}</span></div>
              <button onClick={() => del('banner', b.id)} className="text-rose-500"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}

      {tab === 'articles' && (
        <div className="space-y-4">
          <div className="rounded-2xl border bg-white p-4 space-y-2.5 text-xs dark:bg-obsidian-900 dark:border-obsidian-800">
            <input placeholder="Article Title" value={artForm.title} onChange={(e) => setArtForm({ ...artForm, title: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <textarea rows={2} placeholder="Content" value={artForm.content} onChange={(e) => setArtForm({ ...artForm, content: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <button onClick={() => add('article', artForm)} className="rounded-lg bg-seli-blue text-white font-bold px-4 py-2"><Plus className="h-3.5 w-3.5 inline" /> Publish Article</button>
          </div>
          {data.articles.map((a) => (
            <div key={a.id} className="rounded-xl border bg-white p-3.5 flex justify-between items-center text-xs dark:bg-obsidian-900 dark:border-obsidian-800">
              <div><strong>{a.title}</strong> <span className="text-slate-400">({a.category})</span></div>
              <button onClick={() => del('article', a.id)} className="text-rose-500"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}

      {tab === 'faqs' && (
        <div className="space-y-4">
          <div className="rounded-2xl border bg-white p-4 space-y-2.5 text-xs dark:bg-obsidian-900 dark:border-obsidian-800">
            <input placeholder="Question" value={faqForm.question} onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <input placeholder="Answer" value={faqForm.answer} onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
            <button onClick={() => add('faq', faqForm)} className="rounded-lg bg-seli-blue text-white font-bold px-4 py-2"><Plus className="h-3.5 w-3.5 inline" /> Add FAQ</button>
          </div>
          {data.faqs.map((f) => (
            <div key={f.id} className="rounded-xl border bg-white p-3.5 flex justify-between items-start text-xs dark:bg-obsidian-900 dark:border-obsidian-800">
              <div><strong>{f.question}</strong><p className="text-slate-500 mt-1">{f.answer}</p></div>
              <button onClick={() => del('faq', f.id)} className="text-rose-500"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
