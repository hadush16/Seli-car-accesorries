'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, FileText, Zap, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard, type ProductCardData } from '@/components/ProductCard';
import { useStore } from '@/components/StoreProvider';

interface VehicleDetail {
  id: string;
  slug: string;
  vehicleName: string | null;
  model: string;
  year: number;
  yearTo: number | null;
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
  notes: string | null;
  vehicle: { make: string };
  exteriorImages: string[];
  interiorImages: string[];
  specs: Array<{ group: string; label: string; value: string }>;
  compatibleParts: ProductCardData[];
  compatibleAccessories: ProductCardData[];
}

export default function VehicleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { setSelectedVehicle } = useStore();
  const [v, setV] = useState<VehicleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'parts' | 'accessories'>('parts');
  const [activeImage, setActiveImage] = useState('');

  useEffect(() => {
    fetch(`/api/vehicles/${slug}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.vehicle) {
          setV(d.vehicle);
          setActiveImage(d.vehicle.exteriorImages?.[0] || '/images/cat-exterior.png');
        }
        setLoading(false);
      });
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center py-20 text-sm text-slate-500">Loading vehicle profile...</div>
        <Footer />
      </div>
    );
  }

  if (!v) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center py-20 space-y-3">
          <h1 className="text-xl font-black">Vehicle Model Not Found</h1>
          <Link href="/vehicles" className="text-sm font-bold text-seli-blue hover:underline">← Back to Vehicle Models</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const isByd = v.vehicle.make === 'BYD';
  const allGallery = [...v.exteriorImages, ...v.interiorImages];

  const baseInfo = [
    ['Manufacturer', v.vehicle.make],
    ['Model', v.model],
    ['Year Range', `${v.year}${v.yearTo ? ` – ${v.yearTo}` : ''}`],
    ['Generation', v.generation],
    ['Trim', v.trim],
    ['Body Type', v.bodyType || v.vehicleType],
    ['Powertrain', v.powertrainType],
    ['Engine', v.engine],
    ['Engine Capacity', v.engineCapacity],
    ['Fuel Type', v.fuelType],
    ['Transmission', v.transmission],
    ['Chassis Code', v.chassisCode],
    ['VIN Prefix', v.vinPrefix],
    ['Battery Specification', v.batterySpec],
    ['Battery Capacity', v.batteryCapacity],
    ['Motor Specification', v.motorSpec],
    ['Range Information', v.rangeInfo],
    ['Charging Specification', v.chargingSpec],
  ].filter(([, val]) => Boolean(val));

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 space-y-10">
        <Link href={isByd ? '/byd' : '/suzuki'} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-seli-blue">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {v.vehicle.make} Catalog
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="aspect-[16/10] rounded-3xl overflow-hidden bg-slate-100 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700">
              <img src={activeImage} alt={v.vehicleName || v.model} className="h-full w-full object-cover" />
            </div>
            {allGallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {allGallery.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(img)}
                    className={`h-16 w-24 shrink-0 rounded-xl overflow-hidden border-2 transition ${
                      activeImage === img ? 'border-seli-blue' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Summary & Verified Specifications */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className={`rounded-md px-2.5 py-0.5 text-[11px] font-extrabold text-white ${isByd ? 'bg-seli-blue' : 'bg-seli-red'}`}>
                  {v.vehicle.make}
                </span>
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold dark:bg-obsidian-800">
                  {v.powertrainType}
                </span>
                {v.chassisCode && (
                  <span className="rounded-md border border-slate-300 px-2 py-0.5 text-[11px] font-mono dark:border-obsidian-700">
                    {v.chassisCode}
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-black">{v.vehicleName || `${v.vehicle.make} ${v.model} ${v.year}`}</h1>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <ShieldCheck className="h-4 w-4" /> Owner-verified vehicle data only — no invented specifications
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() =>
                  setSelectedVehicle({
                    id: v.id,
                    year: v.year,
                    make: v.vehicle.make,
                    model: v.model,
                    trim: v.trim,
                    engine: v.engine,
                    transmission: v.transmission,
                    bodyType: v.bodyType,
                    label: v.vehicleName || `${v.year} ${v.vehicle.make} ${v.model}`,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-4 py-2.5 text-xs font-bold text-white hover:bg-seli-blue-dark"
              >
                <CheckCircle2 className="h-4 w-4" /> Set as My Active Vehicle
              </button>
              <Link
                href={`/quotations?manufacturer=${v.vehicle.make.toUpperCase()}&model=${encodeURIComponent(v.model)}&year=${v.year}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-seli-red px-4 py-2.5 text-xs font-bold text-white hover:bg-seli-red-dark"
              >
                <FileText className="h-4 w-4" /> Request Part Quote for This Model
              </Link>
            </div>

            {/* Key EV/Engine Cards */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden dark:border-obsidian-800 dark:bg-obsidian-900">
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-obsidian-800 text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                {isByd && <Zap className="h-3.5 w-3.5 text-seli-blue" />} Technical Specifications
              </div>
              <dl className="divide-y divide-slate-200/70 dark:divide-obsidian-800 text-xs">
                {baseInfo.map(([label, val]) => (
                  <div key={String(label)} className="grid grid-cols-5 px-4 py-2.5 gap-2">
                    <dt className="col-span-2 font-bold text-slate-500">{label}</dt>
                    <dd className="col-span-3 font-semibold">{val}</dd>
                  </div>
                ))}
                {v.specs.map((s, idx) => (
                  <div key={idx} className="grid grid-cols-5 px-4 py-2.5 gap-2">
                    <dt className="col-span-2 font-bold text-slate-500">{s.label}</dt>
                    <dd className="col-span-3 font-semibold">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {v.notes && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
                <strong>Important Fitment Note:</strong> {v.notes}
              </div>
            )}
          </div>
        </div>

        {/* Compatible Spare Parts & Accessories */}
        <section className="space-y-5">
          <div className="flex items-center gap-4 border-b border-slate-200 dark:border-obsidian-800">
            <button
              onClick={() => setActiveTab('parts')}
              className={`pb-3 text-sm font-extrabold border-b-2 transition ${
                activeTab === 'parts' ? 'border-seli-blue text-seli-blue' : 'border-transparent text-slate-500'
              }`}
            >
              Verified Compatible Spare Parts ({v.compatibleParts.length})
            </button>
            <button
              onClick={() => setActiveTab('accessories')}
              className={`pb-3 text-sm font-extrabold border-b-2 transition ${
                activeTab === 'accessories' ? 'border-seli-red text-seli-red' : 'border-transparent text-slate-500'
              }`}
            >
              Compatible Accessories ({v.compatibleAccessories.length})
            </button>
          </div>

          {activeTab === 'parts' ? (
            v.compatibleParts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {v.compatibleParts.map((p) => (
                  <ProductCard key={p.id} product={{ ...p, compatibility: 'COMPATIBLE' }} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2 dark:border-obsidian-700">
                <p className="text-sm font-bold">No spare parts linked to this model yet.</p>
                <Link href={`/quotations?manufacturer=${v.vehicle.make.toUpperCase()}&model=${encodeURIComponent(v.model)}&year=${v.year}`} className="text-xs font-bold text-seli-red hover:underline">
                  Request a price quote for this vehicle →
                </Link>
              </div>
            )
          ) : v.compatibleAccessories.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {v.compatibleAccessories.map((p) => (
                <ProductCard key={p.id} product={{ ...p, compatibility: 'COMPATIBLE' }} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-obsidian-700">
              No interior/exterior accessories linked yet.
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
