'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GitCompare, X, ShoppingCart } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useStore } from '@/components/StoreProvider';

interface CompareProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  sellingPrice: number;
  originalPrice: number;
  primaryImage: string;
  stockQuantity: number;
  material: string | null;
  color: string | null;
  weightKg: number | null;
  dimensions: string | null;
  warrantyInfo: string | null;
  installationType: string | null;
  averageRating: number;
  brand: { name: string } | null;
  category: { name: string } | null;
}

export default function ComparePage() {
  const { compareIds, toggleCompare, formatPrice, addToCart } = useStore();
  const [products, setProducts] = useState<CompareProduct[]>([]);

  useEffect(() => {
    if (compareIds.length === 0) {
      setProducts([]);
      return;
    }
    fetch(`/api/products/compare?ids=${compareIds.join(',')}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []));
  }, [compareIds]);

  const rows: Array<{ label: string; render: (p: CompareProduct) => string }> = [
    { label: 'Brand', render: (p) => p.brand?.name ?? 'SELI' },
    { label: 'Category', render: (p) => p.category?.name ?? '—' },
    { label: 'SKU', render: (p) => p.sku },
    { label: 'Price', render: (p) => formatPrice(p.sellingPrice) },
    { label: 'Rating', render: (p) => `${p.averageRating.toFixed(1)} ★` },
    { label: 'Availability', render: (p) => (p.stockQuantity > 0 ? `${p.stockQuantity} in stock` : 'Out of stock') },
    { label: 'Material', render: (p) => p.material ?? '—' },
    { label: 'Color', render: (p) => p.color ?? '—' },
    { label: 'Weight', render: (p) => (p.weightKg ? `${p.weightKg} kg` : '—') },
    { label: 'Dimensions', render: (p) => p.dimensions ?? '—' },
    { label: 'Installation', render: (p) => (p.installationType ?? '—').replace('_', ' ') },
    { label: 'Warranty', render: (p) => p.warrantyInfo ?? '—' },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10">
        <div className="flex items-center gap-3 mb-6">
          <GitCompare className="h-7 w-7 text-electric" />
          <h1 className="text-3xl font-extrabold">Compare Products</h1>
        </div>

        {products.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-obsidian-800 dark:bg-obsidian-900">
            <p className="text-lg font-bold">No products selected for comparison yet.</p>
            <p className="text-sm text-slate-500 mt-1 mb-5">Click the compare icon on any product card (up to 4 items).</p>
            <Link href="/products" className="rounded-xl bg-electric px-5 py-2.5 text-sm font-bold text-white">Browse Catalog</Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-obsidian-800 dark:bg-obsidian-900">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-obsidian-800">
                  <th className="w-40 p-4 text-left text-xs uppercase text-slate-400">Specification</th>
                  {products.map((p) => (
                    <th key={p.id} className="p-4 text-left align-top">
                      <div className="relative">
                        <button onClick={() => toggleCompare(p.id)} className="absolute -top-1 -right-1 rounded-full bg-slate-200 p-1 hover:bg-rose-500 hover:text-white dark:bg-obsidian-800">
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <img src={p.primaryImage} alt={p.name} className="h-28 w-full rounded-xl object-cover bg-obsidian-800 mb-2" />
                        <Link href={`/products/${p.slug}`} className="font-bold text-sm hover:text-electric line-clamp-2">{p.name}</Link>
                        <button
                          onClick={() => addToCart({ productId: p.id, slug: p.slug, name: p.name, sku: p.sku, image: p.primaryImage, unitPriceUsd: p.sellingPrice, stockQuantity: p.stockQuantity })}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-electric px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" /> Add
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-obsidian-800">
                {rows.map((r) => (
                  <tr key={r.label}>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50 dark:bg-obsidian-950/60">{r.label}</td>
                    {products.map((p) => (
                      <td key={p.id} className="p-4 font-medium">{r.render(p)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
