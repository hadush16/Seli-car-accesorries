'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Car,
  Zap,
  ShieldCheck,
  Search,
  ArrowRight,
  ChevronRight,
  Star,
  FileText,
  Upload,
  CheckCircle2,
  ChevronDown,
  BatteryCharging,
  Wrench,
  BookOpen,
} from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { ProductCard, type ProductCardData } from './ProductCard';
import { useStore } from './StoreProvider';

interface VehicleCard {
  id: string;
  slug: string;
  vehicleName: string | null;
  model: string;
  year: number;
  generation: string | null;
  powertrainType: string;
  batteryCapacity: string | null;
  rangeInfo: string | null;
  engine: string | null;
  primaryImageUrl: string | null;
  vehicle: { make: string };
  _count: { fitments: number };
}

interface HomeData {
  settings: Record<string, string>;
  banners: Array<{ id: string; title: string; subtitle: string | null; badgeText: string | null; imageUrl: string; linkUrl: string; ctaText: string }>;
  categories: Array<{ id: string; name: string; slug: string; imageUrl: string | null; description: string | null; _count: { products: number } }>;
  brands: Array<{ id: string; name: string; slug: string; country: string | null }>;
  bestSellers: ProductCardData[];
  newArrivals: ProductCardData[];
  specialOffers: ProductCardData[];
  testimonials: Array<{ id: string; customerName: string; vehicleOwned: string | null; rating: number; content: string }>;
  articles: Array<{ id: string; title: string; slug: string; category: string; excerpt: string | null; featuredImage: string | null }>;
  faqs: Array<{ id: string; question: string; answer: string }>;
  suzukiVehicles: VehicleCard[];
  bydVehicles: VehicleCard[];
  counts: { totalProducts: number; suzukiModels: number; bydModels: number };
}

export function HomeClient() {
  const router = useRouter();
  const { setSelectedVehicle, t, notify } = useStore();
  const [data, setData] = useState<HomeData | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [email, setEmail] = useState('');

  // Embedded Vehicle Compatibility Finder
  const [finderMake, setFinderMake] = useState('Suzuki');
  const [finderModel, setFinderModel] = useState('');
  const [finderYear, setFinderYear] = useState('');
  const [finderGen, setFinderGen] = useState('');
  const [finderOem, setFinderOem] = useState('');
  const [finderTab, setFinderTab] = useState<'vehicle' | 'oem'>('vehicle');
  const [finderOpts, setFinderOpts] = useState<{
    models: string[];
    years: number[];
    generations: string[];
    matches: Array<{ id: string; year: number; make: string; model: string; trim: string | null; label: string }>;
  }>({ models: [], years: [], generations: [], matches: [] });

  useEffect(() => {
    fetch('/api/storefront/home', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (finderMake) params.set('make', finderMake);
    if (finderModel) params.set('model', finderModel);
    if (finderYear) params.set('year', finderYear);
    if (finderGen) params.set('generation', finderGen);
    fetch(`/api/vehicles/options?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setFinderOpts(d))
      .catch(() => {});
  }, [finderMake, finderModel, finderYear, finderGen]);

  const submitFinder = (e: React.FormEvent) => {
    e.preventDefault();
    if (finderTab === 'oem') {
      if (!finderOem.trim()) return notify('Enter an OEM or Part number.', 'error');
      router.push(`/products?oem=${encodeURIComponent(finderOem.trim())}`);
      return;
    }
    const first = finderOpts.matches[0];
    if (first && (finderModel || finderYear)) {
      setSelectedVehicle(first);
      router.push(`/products?vehicleId=${first.id}&onlyCompatible=true`);
    } else {
      router.push(`/products?manufacturer=${finderMake.toUpperCase()}`);
    }
  };

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (res.ok) {
      notify('Subscribed to SELI spare parts updates!');
      setEmail('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-obsidian-950 dark:bg-obsidian-950 dark:text-slate-100">
      <Header announcementText={data?.settings?.announcement_bar_text} />

      <main className="flex-1">
        {/* HERO SECTION — High-contrast Black & White with SELI Blue & Red */}
        <section className="relative bg-obsidian-950 text-white overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(230,30,30,0.22),transparent_42%),radial-gradient(circle_at_85%_25%,rgba(0,102,230,0.26),transparent_45%)]" />
          <div className="relative mx-auto max-w-7xl px-4 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wider uppercase">
                  <span className="h-2 w-2 rounded-full bg-seli-red" />
                  <span className="h-2 w-2 rounded-full bg-seli-blue" />
                  {t('hero_badge')}
                </div>

                <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
                  <span className="text-white">SELI </span>
                  <span className="text-seli-red-light">SUZUKI</span>
                  <span className="text-slate-400"> &amp; </span>
                  <span className="text-seli-blue-light">BYD</span>
                  <span className="block mt-1 text-white">SPARE PARTS</span>
                </h1>

                <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                  {t('hero_subtitle')}
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    href="/suzuki"
                    className="inline-flex items-center gap-2 rounded-xl bg-seli-red px-5 py-3 text-sm font-bold text-white shadow-glow-red hover:bg-seli-red-dark transition"
                  >
                    <Car className="h-4 w-4" /> {t('suzuki_hub')} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/byd"
                    className="inline-flex items-center gap-2 rounded-xl bg-seli-blue px-5 py-3 text-sm font-bold text-white shadow-glow hover:bg-seli-blue-dark transition"
                  >
                    <Zap className="h-4 w-4" /> {t('byd_hub')} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/quotations"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-bold text-white hover:bg-white/15 transition"
                  >
                    <FileText className="h-4 w-4" /> {t('request_quote')}
                  </Link>
                </div>

                {/* Live Stats */}
                <div className="grid grid-cols-3 gap-4 pt-4 max-w-md border-t border-white/10">
                  <div>
                    <div className="text-2xl font-black text-white">{data?.counts?.suzukiModels ?? '—'}</div>
                    <div className="text-[11px] text-slate-400 font-semibold">Suzuki Models</div>
                  </div>
                  <div>
                    <div className="text-2xl font-black text-seli-blue-light">{data?.counts?.bydModels ?? '—'}</div>
                    <div className="text-[11px] text-slate-400 font-semibold">BYD EV/Hybrid Models</div>
                  </div>
                  <div>
                    <div className="text-2xl font-black text-seli-red-light">{data?.counts?.totalProducts ?? '—'}</div>
                    <div className="text-[11px] text-slate-400 font-semibold">Verified Spare Parts</div>
                  </div>
                </div>
              </div>

              {/* Right Logo Showcase Card */}
              <div className="lg:col-span-5">
                <div className="rounded-3xl border border-white/15 bg-white/5 backdrop-blur-md p-6 sm:p-8">
                  <div className="flex items-center justify-center rounded-2xl bg-black/50 p-6 mb-5 border border-white/10">
                    <img
                      src="/images/seli-logo-transparent.png"
                      alt="SELI Official Brand Logo"
                      className="h-36 sm:h-44 w-auto object-contain"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                      <ShieldCheck className="h-4 w-4 text-emerald-400 mb-1" />
                      <div className="font-bold text-white">Genuine / OEM / Aftermarket</div>
                      <div className="text-[11px] text-slate-400">Clear grade transparency</div>
                    </div>
                    <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                      <BatteryCharging className="h-4 w-4 text-seli-blue-light mb-1" />
                      <div className="font-bold text-white">EV &amp; Hybrid Specialist</div>
                      <div className="text-[11px] text-slate-400">Blade battery &amp; charging</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* EMBEDDED VEHICLE COMPATIBILITY FINDER */}
            <div className="mt-10 rounded-2xl bg-white text-obsidian-950 p-4 sm:p-5 shadow-2xl border border-slate-200 dark:bg-obsidian-900 dark:text-white dark:border-obsidian-700">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFinderTab('vehicle')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      finderTab === 'vehicle'
                        ? 'bg-obsidian-950 text-white dark:bg-white dark:text-obsidian-950'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-obsidian-800'
                    }`}
                  >
                    Find Parts by Vehicle
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinderTab('oem')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      finderTab === 'oem'
                        ? 'bg-seli-red text-white'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-obsidian-800'
                    }`}
                  >
                    Search OEM / Part #
                  </button>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline">
                  Verified database records only — never guesses compatibility
                </span>
              </div>

              <form onSubmit={submitFinder}>
                {finderTab === 'vehicle' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    <select
                      value={finderMake}
                      onChange={(e) => { setFinderMake(e.target.value); setFinderModel(''); setFinderYear(''); setFinderGen(''); }}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold dark:border-obsidian-700 dark:bg-obsidian-950"
                    >
                      <option value="Suzuki">Suzuki</option>
                      <option value="BYD">BYD</option>
                    </select>
                    <select
                      value={finderModel}
                      onChange={(e) => { setFinderModel(e.target.value); setFinderYear(''); setFinderGen(''); }}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold dark:border-obsidian-700 dark:bg-obsidian-950"
                    >
                      <option value="">Select Model</option>
                      {finderOpts.models.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select
                      value={finderYear}
                      onChange={(e) => { setFinderYear(e.target.value); setFinderGen(''); }}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold dark:border-obsidian-700 dark:bg-obsidian-950"
                    >
                      <option value="">Select Year</option>
                      {finderOpts.years.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <select
                      value={finderGen}
                      onChange={(e) => setFinderGen(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold dark:border-obsidian-700 dark:bg-obsidian-950"
                    >
                      <option value="">Generation / Trim</option>
                      {finderOpts.generations.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <button
                      type="submit"
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white transition ${
                        finderMake === 'BYD' ? 'bg-seli-blue hover:bg-seli-blue-dark' : 'bg-seli-red hover:bg-seli-red-dark'
                      }`}
                    >
                      <Search className="h-4 w-4" /> {t('find_parts')}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      value={finderOem}
                      onChange={(e) => setFinderOem(e.target.value)}
                      placeholder="Enter OEM Number, Part Number, or SKU (e.g., 16510-61A31 or SC2E-3724100)"
                      className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs sm:text-sm font-mono dark:border-obsidian-700 dark:bg-obsidian-950"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-seli-red px-6 py-2.5 text-xs font-extrabold text-white hover:bg-seli-red-dark"
                    >
                      <Search className="h-4 w-4" /> Lookup OEM Part
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>
        </section>

        {/* DUAL BRAND SPLIT — Suzuki vs BYD */}
        <section className="mx-auto max-w-7xl px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link
              href="/suzuki"
              className="group relative rounded-3xl overflow-hidden bg-obsidian-950 text-white p-7 sm:p-9 min-h-[220px] flex flex-col justify-between border-2 border-transparent hover:border-seli-red transition"
            >
              <img
                src="/images/hero-offroad.png"
                alt="Suzuki Spare Parts"
                className="absolute inset-0 h-full w-full object-cover opacity-35 transition duration-500 group-hover:scale-105"
              />
              <div className="relative flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-seli-red-light">
                <Wrench className="h-4 w-4" /> Petrol &amp; Mild-Hybrid Catalog
              </div>
              <div className="relative">
                <h2 className="text-2xl sm:text-3xl font-black">SUZUKI SPARE PARTS</h2>
                <p className="text-sm text-slate-300 mt-1.5 max-w-md">
                  Swift, Dzire, Vitara, Jimny JB74W, Ertiga, Baleno, S-Presso &amp; Grand Vitara parts.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-seli-red px-4 py-2 text-xs font-bold">
                  Explore Suzuki Catalog <ChevronRight className="h-4 w-4" />
                </span>
              </div>
            </Link>

            <Link
              href="/byd"
              className="group relative rounded-3xl overflow-hidden bg-obsidian-950 text-white p-7 sm:p-9 min-h-[220px] flex flex-col justify-between border-2 border-transparent hover:border-seli-blue transition"
            >
              <img
                src="/images/cat-safety.png"
                alt="BYD Electric and Hybrid Spare Parts"
                className="absolute inset-0 h-full w-full object-cover opacity-35 transition duration-500 group-hover:scale-105"
              />
              <div className="relative flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-seli-blue-light">
                <Zap className="h-4 w-4" /> BEV &amp; DM-i Plug-in Hybrid Catalog
              </div>
              <div className="relative">
                <h2 className="text-2xl sm:text-3xl font-black">BYD EV &amp; HYBRID PARTS</h2>
                <p className="text-sm text-slate-300 mt-1.5 max-w-md">
                  Atto 3, Dolphin, Seal, Song Plus DM-i, Tang EV, Han EV, Seagull &amp; Qin Plus DM-i components.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-4 py-2 text-xs font-bold">
                  Explore BYD Catalog <ChevronRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* SPARE PART CATEGORIES (8 Categories including BYD EV Components) */}
        <section className="mx-auto max-w-7xl px-4 py-8">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-black tracking-tight">{t('shop_categories')}</h2>
              <p className="text-xs sm:text-sm text-slate-500">Expandable database categories organized by automotive system</p>
            </div>
            <Link href="/products" className="text-xs font-bold text-seli-blue hover:underline inline-flex items-center gap-1">
              View All <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {(data?.categories ?? []).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-seli-blue hover:shadow-lg transition dark:border-obsidian-800 dark:bg-obsidian-900"
              >
                <div className="aspect-[16/10] bg-slate-100 dark:bg-obsidian-800 overflow-hidden">
                  <img
                    src={cat.imageUrl || '/images/cat-maintenance.png'}
                    alt={cat.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-3.5">
                  <h3 className="text-xs sm:text-sm font-extrabold leading-snug group-hover:text-seli-blue">{cat.name}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">{cat._count.products} parts listed</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* SUPPORTED VEHICLES SHOWCASE */}
        {(data?.suzukiVehicles?.length || data?.bydVehicles?.length) ? (
          <section className="mx-auto max-w-7xl px-4 py-10">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight">{t('featured_vehicles')}</h2>
                <p className="text-xs sm:text-sm text-slate-500">Click any vehicle to view verified specifications and compatible spare parts</p>
              </div>
              <Link href="/vehicles" className="text-xs font-bold text-seli-blue hover:underline inline-flex items-center gap-1">
                All Models <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...(data?.suzukiVehicles.slice(0, 4) ?? []), ...(data?.bydVehicles.slice(0, 4) ?? [])].map((v) => {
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
                    <div className="p-3.5">
                      <div className="text-sm font-extrabold truncate">{v.vehicleName || `${v.vehicle.make} ${v.model} ${v.year}`}</div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {isByd ? (v.batteryCapacity || v.rangeInfo || 'EV/Hybrid') : (v.engine || v.generation || `${v.year}`)}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] font-bold">
                        <span className="text-emerald-600 dark:text-emerald-400">{v._count.fitments} compatible parts</span>
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* BEST SELLERS */}
        {data?.bestSellers?.length ? (
          <section className="mx-auto max-w-7xl px-4 py-10">
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight">{t('best_sellers')}</h2>
                <p className="text-xs sm:text-sm text-slate-500">Top-ordered Suzuki and BYD spare parts in stock</p>
              </div>
              <Link href="/products?bestSeller=true" className="text-xs font-bold text-seli-blue hover:underline inline-flex items-center gap-1">
                See More <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {data.bestSellers.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        {/* QUOTATION REQUEST BANNER */}
        <section className="mx-auto max-w-7xl px-4 py-8">
          <div className="rounded-3xl bg-obsidian-950 text-white p-8 sm:p-10 relative overflow-hidden border border-obsidian-800">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_90%_50%,rgba(230,30,30,0.28),transparent_50%),radial-gradient(circle_at_10%_50%,rgba(0,102,230,0.25),transparent_50%)]" />
            <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="max-w-2xl space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-seli-red/20 border border-seli-red/40 px-3 py-1 text-[11px] font-bold text-seli-red-light">
                  <Upload className="h-3.5 w-3.5" /> Photo-Based Parts Sourcing
                </span>
                <h2 className="text-2xl sm:text-3xl font-black">{t('quote_cta_title')}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{t('quote_cta_desc')}</p>
              </div>
              <Link
                href="/quotations"
                className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-seli-red px-6 py-3.5 text-sm font-extrabold text-white shadow-glow-red hover:bg-seli-red-dark transition"
              >
                <FileText className="h-4 w-4" /> Submit Quotation Request <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* SPECIAL OFFERS */}
        {data?.specialOffers?.length ? (
          <section className="mx-auto max-w-7xl px-4 py-10">
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight">{t('special_offers')}</h2>
                <p className="text-xs sm:text-sm text-slate-500">Live discounted spare parts — use code <strong className="text-seli-red">SELI10</strong> at checkout</p>
              </div>
              <Link href="/products?onSale=true" className="text-xs font-bold text-seli-red hover:underline inline-flex items-center gap-1">
                All Offers <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {data.specialOffers.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        ) : null}

        {/* TESTIMONIALS */}
        {data?.testimonials?.length ? (
          <section className="bg-slate-50 dark:bg-obsidian-900/50 border-y border-slate-200 dark:border-obsidian-800 py-12 mt-6">
            <div className="mx-auto max-w-7xl px-4">
              <h2 className="text-2xl font-black tracking-tight mb-6">{t('testimonials')}</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {data.testimonials.slice(0, 3).map((tm) => (
                  <div
                    key={tm.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900"
                  >
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: tm.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      &ldquo;{tm.content}&rdquo;
                    </p>
                    <div className="pt-2 border-t border-slate-100 dark:border-obsidian-800 flex items-center justify-between text-xs">
                      <span className="font-extrabold">{tm.customerName}</span>
                      {tm.vehicleOwned && (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" /> {tm.vehicleOwned}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* TECHNICAL GUIDES */}
        {data?.articles?.length ? (
          <section className="mx-auto max-w-7xl px-4 py-12">
            <div className="flex items-end justify-between mb-6">
              <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-seli-blue" /> {t('guides')}
              </h2>
              <Link href="/guides" className="text-xs font-bold text-seli-blue hover:underline inline-flex items-center gap-1">
                All Articles <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {data.articles.map((a) => (
                <Link
                  key={a.id}
                  href={`/guides/${a.slug}`}
                  className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-lg transition dark:border-obsidian-800 dark:bg-obsidian-900"
                >
                  <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                    <img
                      src={a.featuredImage || '/images/cat-maintenance.png'}
                      alt={a.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  </div>
                  <div className="p-4">
                    <span className="text-[10px] font-extrabold uppercase text-seli-blue">{a.category}</span>
                    <h3 className="text-sm font-extrabold mt-1 group-hover:text-seli-blue">{a.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{a.excerpt}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* FAQs + NEWSLETTER */}
        <section className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="text-2xl font-black tracking-tight mb-4">{t('faqs')}</h2>
            {(data?.faqs ?? []).map((f) => (
              <div
                key={f.id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-obsidian-800 dark:bg-obsidian-900"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === f.id ? null : f.id)}
                  className="w-full flex items-center justify-between px-4 py-3.5 text-left text-sm font-bold"
                >
                  <span>{f.question}</span>
                  <ChevronDown className={`h-4 w-4 transition ${openFaq === f.id ? 'rotate-180 text-seli-blue' : ''}`} />
                </button>
                {openFaq === f.id && (
                  <div className="px-4 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {f.answer}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8 dark:border-obsidian-800 dark:bg-obsidian-900 space-y-4">
              <h3 className="text-xl font-black">Stock Arrivals &amp; Offers</h3>
              <p className="text-xs sm:text-sm text-slate-500">
                Get notified when new Suzuki Genuine shipments and BYD EV charging/cooling parts arrive in inventory.
              </p>
              <form onSubmit={subscribe} className="space-y-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-obsidian-700 dark:bg-obsidian-950"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-obsidian-950 py-2.5 text-sm font-bold text-white hover:bg-seli-blue transition dark:bg-seli-blue"
                >
                  Subscribe
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
