import React from 'react';
import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { db } from '@/lib/db';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export const dynamic = 'force-dynamic';

export default async function GuidesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const sp = await searchParams;
  const articles = await db.article.findMany({
    where: {
      status: 'PUBLISHED',
      ...(sp.category ? { category: sp.category } : {}),
    },
    orderBy: { publishedAt: 'desc' },
  });

  const cats = ['ALL', 'BUYING_GUIDE', 'COMPATIBILITY', 'MAINTENANCE', 'INSTALLATION', 'COMPARISON', 'SAFETY', 'NEWS', 'TIPS'];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 space-y-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-electric">
            <BookOpen className="h-4 w-4" /> Automotive Knowledge Center
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold mt-1">Buying, Fitment & Maintenance Guides</h1>
          <p className="text-sm text-slate-500 mt-2 max-w-2xl">
            Expert tutorials, compatibility checklists, and performance comparisons authored by SELI technical specialists.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <Link
              key={c}
              href={c === 'ALL' ? '/guides' : `/guides?category=${c}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition ${
                (sp.category ?? 'ALL') === c
                  ? 'bg-electric text-white border-electric'
                  : 'border-slate-300 dark:border-obsidian-700 hover:border-electric'
              }`}
            >
              {c.replace('_', ' ')}
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((art) => (
            <Link
              key={art.id}
              href={`/guides/${art.slug}`}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-electric transition dark:border-obsidian-800 dark:bg-obsidian-900"
            >
              <div className="aspect-[16/10] bg-obsidian-800 overflow-hidden">
                <img
                  src={art.featuredImage || '/images/hero-performance.png'}
                  alt={art.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-electric">
                  {art.category.replace('_', ' ')}
                </span>
                <h2 className="text-lg font-extrabold mt-1 group-hover:text-electric leading-snug">
                  {art.title}
                </h2>
                <p className="text-sm text-slate-500 mt-2 line-clamp-3">{art.excerpt}</p>
                <div className="text-xs text-slate-400 mt-4 font-semibold">{art.authorName}</div>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
