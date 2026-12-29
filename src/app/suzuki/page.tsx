'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Car, ChevronRight, FileText, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard, type ProductCardData } from '@/components/ProductCard';

interface Veh {
  id: string;
  slug: string;
  vehicleName: string | null;
  model: string;
  year: number;
  yearTo: number | null;
  generation: string | null;
  engine: string | null;
  engineCapacity: string | null;
  fuelType: string | null;
  transmission: string | null;
  chassisCode: string | null;
  primaryImageUrl: string | null;
  _count: { fitments: number };
}

export default function SuzukiHubPage() {
  const [vehicles, setVehicles] = useState<Veh[]>([]);
  const [parts, setParts] = useState<ProductCardData[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/vehicles?make=Suzuki', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setVehicles(d.vehicles ?? []));
    fetch('/api/products?manufacturer=SUZUKI&limit=16', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setParts(d.items ?? []));
  }, []);

  const filteredVehicles = vehicles.filter((v) =>
    `${v.vehicleName ?? ''} ${v.model} ${v.generation ?? ''} ${v.chassisCode ?? ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="bg-obsidian-950 text-white py-12 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_30%,rgba(230,30,30,0.32),transparent_50%)]" />
          <div className="relative mx-auto max-w-7xl px-4 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-seli-red/20 border border-seli-red/40 px-3 py-1 text-[11px] font-bold text-seli-red-light">
                <ShieldCheck className="h-3.5 w-3.5" /> Suzuki Genuine, OEM &amp; Aftermarket
              </span>
              <h1 className="text-3xl sm:text-4xl font-black">Suzuki Vehicle &amp; Spare Parts Catalog</h1>
              <p className="text-sm text-slate-300">
                Browse supported Suzuki passenger cars, SUVs, and 4x4 models. Select any vehicle to see verified technical specs and exact compatible parts.
              </p>
            </div>
            <Link
              href="/quotations?manufacturer=SUZUKI"
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-seli-red px-5 py-3 text-sm font-bold text-white hover:bg-seli-red-dark"
            >
              <FileText className="h-4 w-4" /> Request Suzuki Part Quote
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-black flex items-center gap-2">
              <Car className="h-6 w-6 text-seli-red" /> Suzuki Models ({filteredVehicles.length})
            </h2>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter model or chassis (e.g. Jimny, ZC83S)..."
              className="rounded-xl border border-slate-300 bg-transparent px-4 py-2 text-xs w-64 dark:border-obsidian-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredVehicles.map((v) => (
              <Link
                key={v.id}
                href={`/vehicles/${v.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-seli-red hover:shadow-lg transition dark:border-obsidian-800 dark:bg-obsidian-900"
              >
                <div className="relative aspect-[16/10] bg-slate-100 dark:bg-obsidian-800 overflow-hidden">
                  <img
                    src={v.primaryImageUrl || '/images/hero-offroad.png'}
                    alt={v.vehicleName || v.model}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  {v.chassisCode && (
                    <span className="absolute top-2.5 left-2.5 rounded-md bg-obsidian-950/90 px-2 py-0.5 text-[10px] font-mono font-bold text-white">
                      {v.chassisCode}
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <h3 className="text-sm font-extrabold group-hover:text-seli-red">
                    {v.vehicleName || `Suzuki ${v.model} ${v.year}`}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {v.year}{v.yearTo ? `–${v.yearTo}` : ''} • {v.engine || v.engineCapacity || v.generation || 'Standard'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {[v.fuelType, v.transmission].filter(Boolean).join(' • ')}
                  </p>
                  <div className="pt-2 flex items-center justify-between text-xs font-bold text-seli-red">
                    <span>{v._count.fitments} Compatible Parts</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 space-y-6">
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-black">Suzuki Spare Parts ({parts.length})</h2>
            <Link href="/products?manufacturer=SUZUKI" className="text-xs font-bold text-seli-red hover:underline">
              Filter Full Catalog →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {parts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
