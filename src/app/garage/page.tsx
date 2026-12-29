'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Car, Plus, Trash2, CheckCircle2, ArrowRight } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useStore } from '@/components/StoreProvider';

interface SavedVehicleUI {
  id: string;
  nickname: string | null;
  vin: string | null;
  vehicleModel: {
    id: string;
    year: number;
    model: string;
    trim: string | null;
    engine: string | null;
    transmission: string | null;
    bodyType: string | null;
    vehicle: { make: string };
  };
}

export default function GaragePage() {
  const { user, selectedVehicle, setSelectedVehicle, setVehicleModalOpen, notify } = useStore();
  const [saved, setSaved] = useState<SavedVehicleUI[]>([]);

  const loadSaved = () => {
    if (!user) return;
    fetch('/api/account/vehicles')
      .then((r) => (r.ok ? r.json() : { savedVehicles: [] }))
      .then((d) => setSaved(d.savedVehicles ?? []));
  };

  useEffect(() => {
    loadSaved();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const saveCurrentToAccount = async () => {
    if (!user) return notify('Sign in to save vehicles to your account garage.', 'info');
    if (!selectedVehicle) return;
    const res = await fetch('/api/account/vehicles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vehicleModelId: selectedVehicle.id, isDefault: true }),
    });
    if (res.ok) {
      notify('Vehicle saved to your account garage!');
      loadSaved();
    }
  };

  const removeSaved = async (id: string) => {
    await fetch(`/api/account/vehicles?id=${id}`, { method: 'DELETE' });
    loadSaved();
    notify('Vehicle removed from garage', 'info');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold flex items-center gap-2.5">
              <Car className="h-8 w-8 text-electric" /> My Vehicle Garage
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Save multiple vehicles, switch instantly, and only shop parts verified to fit.
            </p>
          </div>
          <button
            onClick={() => setVehicleModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-electric px-5 py-3 text-sm font-bold text-white shadow-glow"
          >
            <Plus className="h-4 w-4" /> Select / Add Vehicle
          </button>
        </div>

        {/* Active Session Vehicle */}
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Currently Active Vehicle
            </div>
            <div className="text-xl font-extrabold mt-1">
              {selectedVehicle ? selectedVehicle.label : 'No vehicle selected yet'}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedVehicle && (
              <>
                <Link
                  href={`/products?vehicleId=${selectedVehicle.id}&onlyCompatible=true`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white"
                >
                  Shop Compatible Parts <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {user && (
                  <button
                    onClick={saveCurrentToAccount}
                    className="rounded-xl border border-emerald-600/40 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    Save to Account
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Saved Account Vehicles */}
        <div className="space-y-4">
          <h2 className="text-xl font-extrabold">Saved Account Vehicles</h2>
          {!user ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-obsidian-800 dark:bg-obsidian-900">
              <p className="text-sm text-slate-500 mb-4">Sign in to store unlimited vehicles across devices.</p>
              <Link href="/auth/login" className="rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white">Sign In</Link>
            </div>
          ) : saved.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-obsidian-800 dark:bg-obsidian-900">
              No vehicles saved yet. Select a vehicle above and click &ldquo;Save to Account&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {saved.map((sv) => {
                const v = sv.vehicleModel;
                const label = [v.year, v.vehicle.make, v.model, v.trim, v.engine, v.transmission].filter(Boolean).join(' ');
                const active = selectedVehicle?.id === v.id;
                return (
                  <div key={sv.id} className={`rounded-2xl border p-5 bg-white dark:bg-obsidian-900 ${active ? 'border-emerald-500' : 'border-slate-200 dark:border-obsidian-700'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-base">{v.year} {v.vehicle.make} {v.model}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{[v.trim, v.engine, v.transmission, v.bodyType].filter(Boolean).join(' • ')}</div>
                        {sv.vin && <div className="text-[11px] font-mono text-electric mt-1">VIN: {sv.vin}</div>}
                      </div>
                      <button onClick={() => removeSaved(sv.id)} className="text-slate-400 hover:text-rose-500">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => setSelectedVehicle({ id: v.id, year: v.year, make: v.vehicle.make, model: v.model, trim: v.trim, engine: v.engine, transmission: v.transmission, bodyType: v.bodyType, label })}
                        className="inline-flex items-center gap-1 rounded-lg bg-electric/10 px-3 py-1.5 text-xs font-bold text-electric"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> {active ? 'Active' : 'Set Active'}
                      </button>
                      <Link href={`/products?vehicleId=${v.id}&onlyCompatible=true`} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-obsidian-700">
                        Browse Parts
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
