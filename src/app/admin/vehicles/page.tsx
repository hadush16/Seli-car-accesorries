'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit2, Eye, EyeOff, Upload, X } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface VehRow {
  id: string;
  slug: string;
  vehicleName: string | null;
  year: number;
  yearTo: number | null;
  model: string;
  generation: string | null;
  trim: string | null;
  vehicleType: string | null;
  powertrainType: string;
  engine: string | null;
  engineCapacity: string | null;
  fuelType: string | null;
  transmission: string | null;
  bodyType: string | null;
  chassisCode: string | null;
  vinPrefix: string | null;
  batterySpec: string | null;
  motorSpec: string | null;
  batteryCapacity: string | null;
  rangeInfo: string | null;
  chargingSpec: string | null;
  primaryImageUrl: string | null;
  notes: string | null;
  isPublished: boolean;
  vehicle: { make: string };
  _count: { fitments: number };
}

const EMPTY_FORM = {
  make: 'Suzuki',
  vehicleName: '',
  model: '',
  year: '2024',
  yearTo: '',
  generation: '',
  trim: '',
  vehicleType: 'SUV',
  powertrainType: 'ICE',
  engine: '',
  engineCapacity: '',
  fuelType: 'Petrol',
  transmission: 'Automatic',
  bodyType: '',
  chassisCode: '',
  vinPrefix: '',
  batterySpec: '',
  motorSpec: '',
  batteryCapacity: '',
  rangeInfo: '',
  chargingSpec: '',
  primaryImageUrl: '/images/hero-offroad.png',
  notes: '',
  isPublished: true,
};

export default function AdminVehiclesPage() {
  const { notify } = useStore();
  const [vehicles, setVehicles] = useState<VehRow[]>([]);
  const [filterMake, setFilterMake] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<VehRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = () =>
    fetch(`/api/admin/vehicles${filterMake ? `?make=${filterMake}` : ''}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setVehicles(d.vehicles ?? []));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterMake]);

  const openAdd = (make: 'Suzuki' | 'BYD') => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      make,
      powertrainType: make === 'BYD' ? 'BEV' : 'ICE',
      fuelType: make === 'BYD' ? 'Electric' : 'Petrol',
      primaryImageUrl: make === 'BYD' ? '/images/cat-safety.png' : '/images/hero-offroad.png',
    });
    setModalOpen(true);
  };

  const openEdit = (v: VehRow) => {
    setEditing(v);
    setForm({
      make: v.vehicle.make,
      vehicleName: v.vehicleName || '',
      model: v.model,
      year: String(v.year),
      yearTo: v.yearTo ? String(v.yearTo) : '',
      generation: v.generation || '',
      trim: v.trim || '',
      vehicleType: v.vehicleType || '',
      powertrainType: v.powertrainType || 'ICE',
      engine: v.engine || '',
      engineCapacity: v.engineCapacity || '',
      fuelType: v.fuelType || '',
      transmission: v.transmission || '',
      bodyType: v.bodyType || '',
      chassisCode: v.chassisCode || '',
      vinPrefix: v.vinPrefix || '',
      batterySpec: v.batterySpec || '',
      motorSpec: v.motorSpec || '',
      batteryCapacity: v.batteryCapacity || '',
      rangeInfo: v.rangeInfo || '',
      chargingSpec: v.chargingSpec || '',
      primaryImageUrl: v.primaryImageUrl || '/images/cat-exterior.png',
      notes: v.notes || '',
      isPublished: v.isPublished,
    });
    setModalOpen(true);
  };

  const uploadImg = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok) {
      setForm((f) => ({ ...f, primaryImageUrl: data.url }));
      notify('Vehicle photo uploaded!');
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      year: Number(form.year),
      yearTo: form.yearTo ? Number(form.yearTo) : null,
      exteriorImages: [form.primaryImageUrl],
    };
    const res = editing
      ? await fetch(`/api/admin/vehicles/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      : await fetch('/api/admin/vehicles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
    if (res.ok) {
      notify(editing ? 'Vehicle updated!' : `${form.make} ${form.model} added!`);
      setModalOpen(false);
      load();
    } else {
      const d = await res.json();
      notify(d.error || 'Failed to save vehicle', 'error');
    }
  };

  const togglePublish = async (v: VehRow) => {
    await fetch(`/api/admin/vehicles/${v.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublished: !v.isPublished }),
    });
    notify(`${v.model} ${!v.isPublished ? 'published' : 'unpublished'}`);
    load();
  };

  const remove = async (v: VehRow) => {
    if (!confirm(`Delete ${v.year} ${v.vehicle.make} ${v.model}?`)) return;
    await fetch(`/api/admin/vehicles/${v.id}`, { method: 'DELETE' });
    notify('Vehicle deleted');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black">Suzuki &amp; BYD Vehicle Management ({vehicles.length})</h1>
          <p className="text-xs text-slate-500">Add unlimited Suzuki and BYD models with verified specs, EV battery info &amp; photos</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={filterMake}
            onChange={(e) => setFilterMake(e.target.value)}
            className="rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs font-bold dark:border-obsidian-700"
          >
            <option value="" className="text-obsidian-950">All Manufacturers</option>
            <option value="Suzuki" className="text-obsidian-950">Suzuki Only</option>
            <option value="BYD" className="text-obsidian-950">BYD Only</option>
          </select>
          <button onClick={() => openAdd('Suzuki')} className="inline-flex items-center gap-1.5 rounded-xl bg-seli-red px-4 py-2 text-xs font-bold text-white">
            <Plus className="h-4 w-4" /> Add Suzuki Model
          </button>
          <button onClick={() => openAdd('BYD')} className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-4 py-2 text-xs font-bold text-white">
            <Plus className="h-4 w-4" /> Add BYD Model
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto dark:border-obsidian-800 dark:bg-obsidian-900">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500">
            <tr>
              <th className="p-3">Vehicle</th>
              <th className="p-3">Powertrain</th>
              <th className="p-3">Key Specs</th>
              <th className="p-3">Parts</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-obsidian-800">
            {vehicles.map((v) => (
              <tr key={v.id}>
                <td className="p-3 flex items-center gap-2.5">
                  <img src={v.primaryImageUrl || '/images/cat-exterior.png'} alt="" className="h-9 w-12 rounded object-cover" />
                  <div>
                    <div className="font-extrabold">
                      <span className={v.vehicle.make === 'BYD' ? 'text-seli-blue' : 'text-seli-red'}>{v.vehicle.make}</span>{' '}
                      {v.model} ({v.year}{v.yearTo ? `–${v.yearTo}` : ''})
                    </div>
                    <div className="text-[11px] text-slate-400">{[v.generation, v.chassisCode].filter(Boolean).join(' • ')}</div>
                  </div>
                </td>
                <td className="p-3 font-bold">{v.powertrainType}</td>
                <td className="p-3 text-slate-500 max-w-xs truncate">
                  {v.vehicle.make === 'BYD'
                    ? [v.batteryCapacity, v.rangeInfo].filter(Boolean).join(' • ') || v.motorSpec || '—'
                    : [v.engine, v.engineCapacity, v.transmission].filter(Boolean).join(' • ') || '—'}
                </td>
                <td className="p-3 font-bold text-seli-blue">{v._count.fitments}</td>
                <td className="p-3">
                  <button
                    onClick={() => togglePublish(v)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      v.isPublished ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {v.isPublished ? <><Eye className="h-3 w-3" /> Published</> : <><EyeOff className="h-3 w-3" /> Hidden</>}
                  </button>
                </td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => openEdit(v)} className="text-seli-blue hover:underline"><Edit2 className="h-3.5 w-3.5 inline" /></button>
                  <button onClick={() => remove(v)} className="text-rose-500 hover:underline"><Trash2 className="h-3.5 w-3.5 inline" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <form onSubmit={save} className="w-full max-w-3xl rounded-3xl bg-white p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto dark:bg-obsidian-900">
            <div className="flex items-center justify-between border-b pb-3 dark:border-obsidian-800">
              <h2 className="text-lg font-black">
                {editing ? 'Edit Vehicle' : `Add ${form.make} Vehicle Model`}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="h-5 w-5" /></button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Manufacturer</label>
                <select value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700">
                  <option value="Suzuki" className="text-obsidian-950">Suzuki</option>
                  <option value="BYD" className="text-obsidian-950">BYD</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Model *</label>
                <input required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="e.g. Swift / Atto 3" className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Display Vehicle Name</label>
                <input value={form.vehicleName} onChange={(e) => setForm({ ...form, vehicleName: e.target.value })} placeholder="Full marketing title" className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Year From *</label>
                <input required type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Year To</label>
                <input type="number" value={form.yearTo} onChange={(e) => setForm({ ...form, yearTo: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Generation</label>
                <input value={form.generation} onChange={(e) => setForm({ ...form, generation: e.target.value })} placeholder="e.g. JB74W / e-Platform 3.0" className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Trim</label>
                <input value={form.trim} onChange={(e) => setForm({ ...form, trim: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Powertrain Type</label>
                <select value={form.powertrainType} onChange={(e) => setForm({ ...form, powertrainType: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700">
                  <option value="ICE" className="text-obsidian-950">Petrol / Diesel (ICE)</option>
                  <option value="HYBRID" className="text-obsidian-950">Hybrid</option>
                  <option value="PHEV" className="text-obsidian-950">Plug-in Hybrid (DM-i)</option>
                  <option value="BEV" className="text-obsidian-950">Pure Electric (BEV)</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Body Type</label>
                <input value={form.bodyType} onChange={(e) => setForm({ ...form, bodyType: e.target.value })} placeholder="SUV / Sedan / Hatchback" className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Engine Type</label>
                <input value={form.engine} onChange={(e) => setForm({ ...form, engine: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Engine Capacity</label>
                <input value={form.engineCapacity} onChange={(e) => setForm({ ...form, engineCapacity: e.target.value })} placeholder="e.g. 1462 cc" className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Transmission</label>
                <input value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Chassis Code</label>
                <input value={form.chassisCode} onChange={(e) => setForm({ ...form, chassisCode: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 font-mono uppercase bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">VIN Prefix</label>
                <input value={form.vinPrefix} onChange={(e) => setForm({ ...form, vinPrefix: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 font-mono uppercase bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">Fuel Type</label>
                <input value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} className="w-full rounded-lg border px-2.5 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
            </div>

            {form.make === 'BYD' && (
              <div className="rounded-2xl border border-seli-blue/30 bg-seli-blue/5 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2 font-extrabold text-seli-blue">BYD Electric / Hybrid Verified Specifications</div>
                <input placeholder="Battery Spec (e.g. BYD Blade LFP)" value={form.batterySpec} onChange={(e) => setForm({ ...form, batterySpec: e.target.value })} className="rounded-lg border px-2.5 py-2 bg-white dark:bg-obsidian-950 dark:border-obsidian-700" />
                <input placeholder="Battery Capacity (e.g. 60.48 kWh)" value={form.batteryCapacity} onChange={(e) => setForm({ ...form, batteryCapacity: e.target.value })} className="rounded-lg border px-2.5 py-2 bg-white dark:bg-obsidian-950 dark:border-obsidian-700" />
                <input placeholder="Motor Spec (e.g. 150 kW FWD)" value={form.motorSpec} onChange={(e) => setForm({ ...form, motorSpec: e.target.value })} className="rounded-lg border px-2.5 py-2 bg-white dark:bg-obsidian-950 dark:border-obsidian-700" />
                <input placeholder="Range Info (owner-verified)" value={form.rangeInfo} onChange={(e) => setForm({ ...form, rangeInfo: e.target.value })} className="rounded-lg border px-2.5 py-2 bg-white dark:bg-obsidian-950 dark:border-obsidian-700" />
                <input placeholder="Charging Spec (e.g. AC 11kW / DC CCS2)" value={form.chargingSpec} onChange={(e) => setForm({ ...form, chargingSpec: e.target.value })} className="sm:col-span-2 rounded-lg border px-2.5 py-2 bg-white dark:bg-obsidian-950 dark:border-obsidian-700" />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <input value={form.primaryImageUrl} onChange={(e) => setForm({ ...form, primaryImageUrl: e.target.value })} placeholder="Image URL" className="flex-1 rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-seli-blue px-3 py-2 cursor-pointer font-bold text-seli-blue">
                <Upload className="h-3.5 w-3.5" /> Upload Photo
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadImg(e.target.files[0])} />
              </label>
            </div>

            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional compatibility notes..." className="w-full rounded-lg border px-3 py-2 text-xs bg-transparent dark:border-obsidian-700" />

            <div className="flex items-center justify-between pt-2 border-t dark:border-obsidian-800">
              <label className="flex items-center gap-2 text-xs font-bold">
                <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} className="accent-seli-blue" />
                Publish immediately to website
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-bold dark:border-obsidian-700">Cancel</button>
                <button type="submit" className="rounded-xl bg-seli-blue px-5 py-2 text-xs font-bold text-white">Save Vehicle</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
