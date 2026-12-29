'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { X, Car, CheckCircle2, Search, Hash, FileText } from 'lucide-react';
import { useStore, type SelectedVehicle } from './StoreProvider';

export function VehicleSelectorModal() {
  const router = useRouter();
  const { vehicleModalOpen, setVehicleModalOpen, selectedVehicle, setSelectedVehicle, user, notify } = useStore();
  const [tab, setTab] = useState<'selector' | 'oem'>('selector');

  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [generation, setGeneration] = useState('');
  const [engine, setEngine] = useState('');

  const [options, setOptions] = useState<{
    makes: string[];
    models: string[];
    years: number[];
    generations: string[];
    engines: string[];
    matches: SelectedVehicle[];
  }>({ makes: [], models: [], years: [], generations: [], engines: [], matches: [] });

  const [oemQuery, setOemQuery] = useState('');

  useEffect(() => {
    if (!vehicleModalOpen) return;
    const params = new URLSearchParams();
    if (make) params.set('make', make);
    if (model) params.set('model', model);
    if (year) params.set('year', year);
    if (generation) params.set('generation', generation);
    if (engine) params.set('engine', engine);

    fetch(`/api/vehicles/options?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setOptions(d))
      .catch(() => {});
  }, [vehicleModalOpen, make, model, year, generation, engine]);

  if (!vehicleModalOpen) return null;

  const confirmVehicle = (v: SelectedVehicle) => {
    setSelectedVehicle(v);
    if (user) {
      fetch('/api/account/vehicles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vehicleModelId: v.id, isDefault: true }),
      }).catch(() => {});
    }
    setVehicleModalOpen(false);
    router.push(`/products?vehicleId=${v.id}&onlyCompatible=true`);
  };

  const handleOemSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oemQuery.trim()) return notify('Enter an OEM or Part number.', 'error');
    setVehicleModalOpen(false);
    router.push(`/products?oem=${encodeURIComponent(oemQuery.trim())}`);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden dark:border-obsidian-700 dark:bg-obsidian-900">
        <div className="seli-accent-bar" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-obsidian-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-seli-blue/15 text-seli-blue">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">SELI Vehicle Compatibility Finder</h2>
              <p className="text-xs text-slate-500">Select Manufacturer → Model → Year → Generation to view verified parts</p>
            </div>
          </div>
          <button
            onClick={() => setVehicleModalOpen(false)}
            className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-obsidian-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-100 px-6 pt-3 gap-4 dark:border-obsidian-800">
          <button
            onClick={() => setTab('selector')}
            className={`pb-2.5 text-xs font-bold border-b-2 transition ${
              tab === 'selector' ? 'border-seli-blue text-seli-blue' : 'border-transparent text-slate-500'
            }`}
          >
            <Car className="h-3.5 w-3.5 inline mr-1" /> Select Vehicle
          </button>
          <button
            onClick={() => setTab('oem')}
            className={`pb-2.5 text-xs font-bold border-b-2 transition ${
              tab === 'oem' ? 'border-seli-red text-seli-red' : 'border-transparent text-slate-500'
            }`}
          >
            <Hash className="h-3.5 w-3.5 inline mr-1" /> Search by OEM / Part Number
          </button>
        </div>

        <div className="p-6 space-y-4">
          {tab === 'selector' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">1. Manufacturer</label>
                  <select
                    value={make}
                    onChange={(e) => { setMake(e.target.value); setModel(''); setYear(''); setGeneration(''); setEngine(''); }}
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm font-semibold dark:border-obsidian-700"
                  >
                    <option value="" className="text-obsidian-950">Select Suzuki or BYD</option>
                    {options.makes.map((m) => (
                      <option key={m} value={m} className="text-obsidian-950">{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">2. Model</label>
                  <select
                    value={model}
                    onChange={(e) => { setModel(e.target.value); setYear(''); setGeneration(''); setEngine(''); }}
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm font-semibold dark:border-obsidian-700"
                  >
                    <option value="" className="text-obsidian-950">All Models</option>
                    {options.models.map((m) => (
                      <option key={m} value={m} className="text-obsidian-950">{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">3. Year</label>
                  <select
                    value={year}
                    onChange={(e) => { setYear(e.target.value); setGeneration(''); setEngine(''); }}
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm font-semibold dark:border-obsidian-700"
                  >
                    <option value="" className="text-obsidian-950">All Years</option>
                    {options.years.map((y) => (
                      <option key={y} value={y} className="text-obsidian-950">{y}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">4. Generation</label>
                  <select
                    value={generation}
                    onChange={(e) => { setGeneration(e.target.value); setEngine(''); }}
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm font-semibold dark:border-obsidian-700"
                  >
                    <option value="" className="text-obsidian-950">Any Generation</option>
                    {options.generations.map((g) => (
                      <option key={g} value={g} className="text-obsidian-950">{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              {options.engines.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">5. Engine / Variant</label>
                  <select
                    value={engine}
                    onChange={(e) => setEngine(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm font-semibold dark:border-obsidian-700"
                  >
                    <option value="" className="text-obsidian-950">Any Engine / Powertrain</option>
                    {options.engines.map((eng) => (
                      <option key={eng} value={eng} className="text-obsidian-950">{eng}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="max-h-48 overflow-y-auto space-y-2 pt-2">
                <div className="text-[11px] font-bold uppercase text-slate-400">
                  Matching Vehicles ({options.matches.length})
                </div>
                {options.matches.slice(0, 8).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => confirmVehicle(v)}
                    className="w-full flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left hover:border-seli-blue hover:bg-seli-blue/5 transition dark:border-obsidian-700"
                  >
                    <div>
                      <div className="text-sm font-bold">{v.label}</div>
                      <div className="text-[11px] text-slate-500">
                        {[v.engine, v.transmission, v.trim].filter(Boolean).join(' • ')}
                      </div>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-seli-blue shrink-0" />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <form onSubmit={handleOemSearch} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">Enter OEM Number, Part Number, or SKU</label>
                <div className="flex gap-2">
                  <input
                    value={oemQuery}
                    onChange={(e) => setOemQuery(e.target.value)}
                    placeholder="e.g. 16510-61A31 or SC2E-3724100"
                    className="flex-1 rounded-xl border border-slate-300 bg-transparent px-4 py-2.5 text-sm font-mono dark:border-obsidian-700"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-seli-red px-5 py-2.5 text-sm font-bold text-white hover:bg-seli-red-dark"
                  >
                    <Search className="h-4 w-4" /> Find Part
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-obsidian-800">
            {selectedVehicle ? (
              <button
                onClick={() => setSelectedVehicle(null)}
                className="text-xs font-bold text-slate-500 hover:text-seli-red"
              >
                Clear Active Vehicle
              </button>
            ) : (
              <span className="text-xs text-slate-400">Can&apos;t find your exact model or part?</span>
            )}
            <Link
              href="/quotations"
              onClick={() => setVehicleModalOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-seli-red hover:underline"
            >
              <FileText className="h-3.5 w-3.5" /> Request Assistance / Price Quote
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
