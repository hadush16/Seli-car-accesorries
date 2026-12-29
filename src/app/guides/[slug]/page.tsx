import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await db.article.findUnique({
    where: { slug },
    include: {
      relatedProducts: {
        include: {
          product: {
            include: {
              brand: true,
              category: true,
              images: { take: 1, orderBy: { isPrimary: 'desc' } },
              inventory: true,
            },
          },
        },
      },
    },
  });
  if (!article) notFound();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-10 space-y-8">
        <div>
          <Link href="/guides" className="text-xs font-bold text-electric hover:underline">← Back to Guides</Link>
          <div className="mt-3 text-xs font-bold uppercase tracking-widest text-electric">
            {article.category.replace('_', ' ')}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold mt-1 leading-tight">{article.title}</h1>
          <div className="text-xs text-slate-500 mt-2">
            By {article.authorName} • {article.publishedAt ? new Date(article.publishedAt).toLocaleDateString() : ''}
          </div>
        </div>

        <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-slate-200 dark:border-obsidian-700 bg-obsidian-900">
          <img src={article.featuredImage || '/images/hero-performance.png'} alt={article.title} className="h-full w-full object-cover" />
        </div>

        <article className="space-y-4 text-base leading-relaxed text-slate-700 dark:text-silver whitespace-pre-line">
          {article.content}
        </article>

        {article.relatedProducts.length > 0 && (
          <section className="pt-8 border-t border-slate-200 dark:border-obsidian-800">
            <h2 className="text-2xl font-extrabold mb-5">Products Mentioned in This Guide</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {article.relatedProducts.map(({ product }) => (
                <ProductCard
                  key={product.id}
                  product={{
                    ...product,
                    primaryImage: product.images[0]?.url ?? '/images/cat-exterior.png',
                    stockQuantity: product.inventory?.quantity ?? 0,
                  }}
                />
              ))}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
