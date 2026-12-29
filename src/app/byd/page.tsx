'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Zap, BatteryCharging, ChevronRight, FileText } from 'lucide-react';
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
  powertrainType: string;
  batteryCapacity: string | null;
  rangeInfo: string | null;
  chargingSpec: string | null;
  primaryImageUrl: string | null;
  _count: { fitments: number };
}

export default function BydHubPage() {
  const [vehicles, setVehicles] = useState<Veh[]>([]);
  const [parts, setParts] = useState<ProductCardData[]>([]);
  const [powerFilter, setPowerFilter] = useState<'ALL' | 'BEV' | 'PHEV'>('ALL');

  useEffect(() => {
    fetch('/api/vehicles?make=BYD', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setVehicles(d.vehicles ?? []));
    fetch('/api/products?manufacturer=BYD&limit=16', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setParts(d.items ?? []));
  }, []);

  const filtered = vehicles.filter((v) => powerFilter === 'ALL' || v.powertrainType === powerFilter);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="bg-obsidian-950 text-white py-12 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_30%,rgba(0,102,230,0.36),transparent_50%)]" />
          <div className="relative mx-auto max-w-7xl px-4 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-seli-blue/20 border border-seli-blue/40 px-3 py-1 text-[11px] font-bold text-seli-blue-light">
                <BatteryCharging className="h-3.5 w-3.5" /> Electric (BEV) &amp; DM-i Plug-in Hybrid Specialist
              </span>
              <h1 className="text-3xl sm:text-4xl font-black">BYD Vehicle &amp; EV Spare Parts Catalog</h1>
              <p className="text-sm text-slate-300">
                Blade Battery thermal components, CCS2/GB-T charging ports, inverters, motors, suspension, brakes, sensors, and body parts. Only owner-verified specs are shown.
              </p>
            </div>
            <Link
              href="/quotations?manufacturer=BYD"
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-seli-blue px-5 py-3 text-sm font-bold text-white hover:bg-seli-blue-dark"
            >
              <FileText className="h-4 w-4" /> Request BYD Part Quote
            </Link>
          </div>
        </section>

        {/* EV Component Quick Links */}
        <section className="bg-slate-50 border-b border-slate-200 dark:bg-obsidian-900/50 dark:border-obsidian-800">
          <div className="mx-auto max-w-7xl px-4 py-4 flex flex-wrap gap-2">
            {[
              'EV Battery-Related Parts',
              'Charging Components',
              'Electric Motor Components',
              'Inverter Components',
              'High-Voltage Cooling Components',
              'EV Sensors and Electronics',
            ].map((label) => (
              <Link
                key={label}
                href={`/products?manufacturer=BYD&category=byd-ev-components&q=${encodeURIComponent(label.split(' ')[0])}`}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold hover:border-seli-blue hover:text-seli-blue dark:border-obsidian-700 dark:bg-obsidian-900"
              >
                <Zap className="h-3 w-3 inline mr-1 text-seli-blue" /> {label}
              </Link>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-black flex items-center gap-2">
              <Zap className="h-6 w-6 text-seli-blue" /> BYD Models ({filtered.length})
            </h2>
            <div className="flex gap-2">
              {(['ALL', 'BEV', 'PHEV'] as const).map((pt) => (
                <button
                  key={pt}
                  onClick={() => setPowerFilter(pt)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border transition ${
                    powerFilter === pt
                      ? 'bg-seli-blue border-seli-blue text-white'
                      : 'border-slate-300 hover:border-seli-blue dark:border-obsidian-700'
                  }`}
                >
                  {pt === 'ALL' ? 'All Powertrains' : pt === 'BEV' ? 'Pure Electric (BEV)' : 'DM-i Hybrid (PHEV)'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.map((v) => (
              <Link
                key={v.id}
                href={`/vehicles/${v.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-seli-blue hover:shadow-lg transition dark:border-obsidian-800 dark:bg-obsidian-900"
              >
                <div className="relative aspect-[16/10] bg-slate-100 dark:bg-obsidian-800 overflow-hidden">
                  <img
                    src={v.primaryImageUrl || '/images/cat-safety.png'}
                    alt={v.vehicleName || v.model}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-seli-blue px-2 py-0.5 text-[10px] font-extrabold text-white">
                    {v.powertrainType}
                  </span>
                </div>
                <div className="p-4 space-y-1.5">
                  <h3 className="text-sm font-extrabold group-hover:text-seli-blue">
                    {v.vehicleName || `BYD ${v.model} ${v.year}`}
                  </h3>
                  {v.batteryCapacity && (
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Battery: {v.batteryCapacity}
                    </p>
                  )}
                  {v.rangeInfo && (
                    <p className="text-[11px] text-slate-500 truncate">Range: {v.rangeInfo}</p>
                  )}
                  <div className="pt-2 flex items-center justify-between text-xs font-bold text-seli-blue">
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
            <h2 className="text-2xl font-black">BYD Spare Parts &amp; EV Components ({parts.length})</h2>
            <Link href="/products?manufacturer=BYD" className="text-xs font-bold text-seli-blue hover:underline">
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
