'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Car, ChevronRight, Search } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

interface Veh {
  id: string;
  slug: string;
  vehicleName: string | null;
  model: string;
  year: number;
  yearTo: number | null;
  generation: string | null;
  powertrainType: string;
  engine: string | null;
  batteryCapacity: string | null;
  chassisCode: string | null;
  primaryImageUrl: string | null;
  vehicle: { make: string };
  _count: { fitments: number };
}

export default function VehiclesCatalogPage() {
  const [vehicles, setVehicles] = useState<Veh[]>([]);
  const [make, setMake] = useState('');
  const [powertrain, setPowertrain] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    const p = new URLSearchParams();
    if (make) p.set('make', make);
    if (powertrain) p.set('powertrain', powertrain);
    if (q) p.set('q', q);
    fetch(`/api/vehicles?${p.toString()}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setVehicles(d.vehicles ?? []));
  }, [make, powertrain, q]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black flex items-center gap-2">
              <Car className="h-7 w-7 text-seli-blue" /> Vehicle Models Catalog
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Explore all supported Suzuki and BYD vehicle models maintained directly by SELI.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="flex items-center rounded-xl border border-slate-300 px-3 py-1.5 dark:border-obsidian-700">
              <Search className="h-4 w-4 text-slate-400 mr-2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search model or chassis..."
                className="bg-transparent text-xs outline-none w-44"
              />
            </div>
            <select
              value={make}
              onChange={(e) => setMake(e.target.value)}
              className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs font-bold dark:border-obsidian-700"
            >
              <option value="" className="text-obsidian-950">All Manufacturers</option>
              <option value="Suzuki" className="text-obsidian-950">Suzuki</option>
              <option value="BYD" className="text-obsidian-950">BYD</option>
            </select>
            <select
              value={powertrain}
              onChange={(e) => setPowertrain(e.target.value)}
              className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs font-bold dark:border-obsidian-700"
            >
              <option value="" className="text-obsidian-950">All Powertrains</option>
              <option value="ICE" className="text-obsidian-950">Petrol / ICE</option>
              <option value="HYBRID" className="text-obsidian-950">Hybrid</option>
              <option value="PHEV" className="text-obsidian-950">Plug-in Hybrid (DM-i)</option>
              <option value="BEV" className="text-obsidian-950">Pure Electric (BEV)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {vehicles.map((v) => {
            const isByd = v.vehicle.make === 'BYD';
            return (
              <Link
                key={v.id}
                href={`/vehicles/${v.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-lg hover:border-seli-blue transition dark:border-obsidian-800 dark:bg-obsidian-900"
              >
                <div className="relative aspect-[16/10] bg-slate-100 dark:bg-obsidian-800 overflow-hidden">
                  <img
                    src={v.primaryImageUrl || '/images/cat-exterior.png'}
                    alt={v.vehicleName || v.model}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white ${
                      isByd ? 'bg-seli-blue' : 'bg-seli-red'
                    }`}
                  >
                    {v.vehicle.make} • {v.powertrainType}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <h2 className="text-sm font-extrabold">{v.vehicleName || `${v.vehicle.make} ${v.model} ${v.year}`}</h2>
                  <p className="text-[11px] text-slate-500">
                    {v.year}{v.yearTo ? `–${v.yearTo}` : ''} • {v.generation || v.chassisCode || 'Standard'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {isByd ? (v.batteryCapacity ? `Battery: ${v.batteryCapacity}` : 'Electric / Hybrid') : (v.engine || 'Petrol')}
                  </p>
                  <div className="pt-2 flex items-center justify-between text-xs font-bold text-seli-blue">
                    <span>{v._count.fitments} Compatible Parts</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
