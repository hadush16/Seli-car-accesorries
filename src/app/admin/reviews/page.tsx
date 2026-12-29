'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface ReviewData {
  reviews: Array<{ id: string; authorName: string; rating: number; comment: string; isApproved: boolean; product: { name: string; sku: string } }>;
  questions: Array<{ id: string; authorName: string; question: string; answer: string | null; product: { name: string; sku: string } }>;
}

export default function AdminReviewsPage() {
  const { notify } = useStore();
  const [data, setData] = useState<ReviewData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const load = () => fetch('/api/admin/reviews', { cache: 'no-store' }).then((r) => r.json()).then((d) => setData(d));
  useEffect(() => { load(); }, []);

  const submitAnswer = async (id: string) => {
    if (!answers[id]?.trim()) return;
    await fetch('/api/admin/reviews', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'question', id, answer: answers[id] }),
    });
    notify('Answer published to product page!');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Customer Reviews & Product Q&A</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900">
          <h2 className="font-extrabold text-sm">Product Questions</h2>
          {data?.questions.map((q) => (
            <div key={q.id} className="text-xs border-b border-slate-100 dark:border-obsidian-800 pb-3 space-y-1.5">
              <div className="font-bold">{q.product.sku}: {q.question}</div>
              <div className="text-slate-400">By {q.authorName}</div>
              {q.answer ? (
                <div className="text-emerald-500">Answered: {q.answer}</div>
              ) : (
                <div className="flex gap-2">
                  <input placeholder="Type answer..." value={answers[q.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} className="flex-1 rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-obsidian-700" />
                  <button onClick={() => submitAnswer(q.id)} className="rounded bg-electric px-3 py-1 text-white font-bold">Reply</button>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900 max-h-[500px] overflow-y-auto">
          <h2 className="font-extrabold text-sm">Recent Reviews</h2>
          {data?.reviews.map((r) => (
            <div key={r.id} className="text-xs border-b border-slate-100 dark:border-obsidian-800 pb-2">
              <div className="flex items-center gap-1 text-amber-400">
                {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-3 w-3 fill-current" />)}
                <span className="text-obsidian-950 dark:text-white font-bold ml-1">{r.authorName}</span>
              </div>
              <p className="mt-1 text-slate-500">{r.comment}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
