'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Car,
  Zap,
  Search,
  ArrowRight,
  ChevronRight,
  Star,
  FileText,
  CheckCircle2,
  ChevronDown,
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
  categories: Array<{ id: string; name: string; slug: string; imageUrl: string | null; _count: { products: number } }>;
  bestSellers: ProductCardData[];
  newArrivals: ProductCardData[];
  specialOffers: ProductCardData[];
  testimonials: Array<{ id: string; customerName: string; vehicleOwned: string | null; rating: number; content: string }>;
  articles: Array<{ id: string; title: string; slug: string; category: string; excerpt: string | null; featuredImage: string | null }>;
  faqs: Array<{ id: string; question: string; answer: string }>;
  suzukiVehicles: VehicleCard[];
  bydVehicles: VehicleCard[];
}

export function HomeClient() {
  const router = useRouter();
  const { setSelectedVehicle, t, notify } = useStore();
  const [data, setData] = useState<HomeData | null>(null);
  const [openFaq, setOpenFaq] = useState<string | null>(null);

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
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (finderMake) params.set('make', finderMake);
    if (finderModel) params.set('model', finderModel);
    if (finderYear) params.set('year', finderYear);
    if (finderGen) params.set('generation', finderGen);
    fetch(`/api/vehicles/options?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setFinderOpts(d);
      })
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

  return (
    <div className="min-h-screen flex flex-col bg-white text-obsidian-950 dark:bg-obsidian-950 dark:text-slate-100">
      <Header announcementText={data?.settings?.announcement_bar_text} />

      <main className="flex-1">
        {/* EXECUTIVE HIGH-CONTRAST HERO */}
        <section className="bg-obsidian-950 text-white">
          <div className="mx-auto max-w-7xl px-4 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-8 space-y-5">
                <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-black tracking-tight leading-[1.05]">
                  <span>SELI </span>
                  <span className="text-seli-red-light">SUZUKI</span>
                  <span className="text-slate-400"> &amp; </span>
                  <span className="text-seli-blue-light">BYD</span>
                  <span className="block text-white mt-1">SPARE PARTS</span>
                </h1>

                <p className="text-base text-slate-300 max-w-xl leading-relaxed">
                  {t('hero_subtitle')}
                </p>

                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    href="/suzuki"
                    className="inline-flex items-center gap-2 rounded-xl bg-seli-red px-6 py-3 text-sm font-bold text-white hover:bg-seli-red-dark transition"
                  >
                    <Car className="h-4 w-4" /> {t('suzuki_hub')} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/byd"
                    className="inline-flex items-center gap-2 rounded-xl bg-seli-blue px-6 py-3 text-sm font-bold text-white hover:bg-seli-blue-dark transition"
                  >
                    <Zap className="h-4 w-4" /> {t('byd_hub')} <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/quotations"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-6 py-3 text-sm font-bold text-white hover:bg-white/10 transition"
                  >
                    <FileText className="h-4 w-4" /> {t('request_quote')}
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4 flex justify-center lg:justify-end">
                <div className="rounded-2xl bg-black border border-white/15 p-8 flex items-center justify-center w-full max-w-[280px]">
                  <img
                    src="/images/seli-logo-transparent.png"
                    alt="SELI Official Logo"
                    className="h-40 w-auto object-contain"
                  />
                </div>
              </div>
            </div>

            {/* CLEAN VEHICLE & OEM COMPATIBILITY FINDER */}
            <div className="mt-10 rounded-2xl bg-white text-obsidian-950 p-5 shadow-2xl border border-slate-200 dark:bg-obsidian-900 dark:text-white dark:border-obsidian-700">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFinderTab('vehicle')}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                      finderTab === 'vehicle'
                        ? 'bg-obsidian-950 text-white dark:bg-white dark:text-obsidian-950'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-obsidian-800'
                    }`}
                  >
                    Find Parts by Vehicle
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinderTab('oem')}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                      finderTab === 'oem'
                        ? 'bg-seli-red text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-obsidian-800'
                    }`}
                  >
                    Search OEM / Part #
                  </button>
                </div>
              </div>

              <form onSubmit={submitFinder}>
                {finderTab === 'vehicle' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <select
                      value={finderMake}
                      onChange={(e) => { setFinderMake(e.target.value); setFinderModel(''); setFinderYear(''); setFinderGen(''); }}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-obsidian-950 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
                    >
                      <option value="Suzuki">Suzuki</option>
                      <option value="BYD">BYD</option>
                    </select>
                    <select
                      value={finderModel}
                      onChange={(e) => { setFinderModel(e.target.value); setFinderYear(''); setFinderGen(''); }}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-obsidian-950 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
                    >
                      <option value="">All Models</option>
                      {finderOpts.models.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <select
                      value={finderYear}
                      onChange={(e) => { setFinderYear(e.target.value); setFinderGen(''); }}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-obsidian-950 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
                    >
                      <option value="">All Years</option>
                      {finderOpts.years.map((y) => <option key={y} value={y}>{y}</option>)}
                    </select>
                    <select
                      value={finderGen}
                      onChange={(e) => setFinderGen(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-obsidian-950 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
                    >
                      <option value="">Any Generation</option>
                      {finderOpts.generations.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                    <button
                      type="submit"
                      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-white transition ${
                        finderMake === 'BYD' ? 'bg-seli-blue hover:bg-seli-blue-dark' : 'bg-seli-red hover:bg-seli-red-dark'
                      }`}
                    >
                      <Search className="h-4 w-4" /> {t('find_parts')}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      value={finderOem}
                      onChange={(e) => setFinderOem(e.target.value)}
                      placeholder="Enter OEM Number, Part Number, or SKU (e.g., 16510-61A31 or SC2E-3724100)"
                      className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-mono text-obsidian-950 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-seli-red px-6 py-2.5 text-sm font-extrabold text-white hover:bg-seli-red-dark"
                    >
                      <Search className="h-4 w-4" /> Lookup Part
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>
        </section>

        {/* DUAL BRAND HUB */}
        <section className="mx-auto max-w-7xl px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link
              href="/suzuki"
              className="group relative rounded-2xl overflow-hidden bg-obsidian-950 text-white p-8 min-h-[200px] flex flex-col justify-end border border-slate-200 hover:border-seli-red transition"
            >
              <img
                src="/images/hero-offroad.png"
                alt="Suzuki Spare Parts"
                className="absolute inset-0 h-full w-full object-cover opacity-40 transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
              <div className="relative space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black">SUZUKI SPARE PARTS</h2>
                <p className="text-sm text-slate-200">Swift, Dzire, Vitara, Jimny, Ertiga, Baleno, S-Presso &amp; Grand Vitara.</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-seli-red-light pt-1">
                  Open Suzuki Catalog <ChevronRight className="h-4 w-4" />
                </span>
              </div>
            </Link>

            <Link
              href="/byd"
              className="group relative rounded-2xl overflow-hidden bg-obsidian-950 text-white p-8 min-h-[200px] flex flex-col justify-end border border-slate-200 hover:border-seli-blue transition"
            >
              <img
                src="/images/cat-safety.png"
                alt="BYD Electric and Hybrid Spare Parts"
                className="absolute inset-0 h-full w-full object-cover opacity-40 transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
              <div className="relative space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black">BYD EV &amp; HYBRID PARTS</h2>
                <p className="text-sm text-slate-200">Atto 3, Dolphin, Seal, Song Plus DM-i, Tang EV, Han EV, Seagull &amp; Qin Plus.</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-seli-blue-light pt-1">
                  Open BYD Catalog <ChevronRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* SPARE-PART CATEGORIES */}
        <section className="bg-slate-50 border-y border-slate-200 py-12 dark:bg-obsidian-900/50 dark:border-obsidian-800">
          <div className="mx-auto max-w-7xl px-4">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="text-2xl font-black tracking-tight text-obsidian-950 dark:text-white">{t('shop_categories')}</h2>
              <Link href="/products" className="text-xs font-bold text-seli-blue hover:underline inline-flex items-center gap-1">
                All Products <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(data?.categories ?? []).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-seli-blue hover:shadow-md transition dark:border-obsidian-800 dark:bg-obsidian-900"
                >
                  <div className="aspect-[16/10] bg-slate-100 dark:bg-obsidian-800 overflow-hidden">
                    <img
                      src={cat.imageUrl || '/images/cat-maintenance.png'}
                      alt={cat.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5">
                    <h3 className="text-sm font-extrabold text-obsidian-950 dark:text-white leading-snug group-hover:text-seli-blue">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{cat._count.products} parts</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* SUPPORTED VEHICLES */}
        {(data?.suzukiVehicles?.length || data?.bydVehicles?.length) ? (
          <section className="mx-auto max-w-7xl px-4 py-12">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="text-2xl font-black tracking-tight text-obsidian-950 dark:text-white">{t('featured_vehicles')}</h2>
              <Link href="/vehicles" className="text-xs font-bold text-seli-blue hover:underline inline-flex items-center gap-1">
                View All Models <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[...(data?.suzukiVehicles.slice(0, 4) ?? []), ...(data?.bydVehicles.slice(0, 4) ?? [])].map((v) => {
                const isByd = v.vehicle.make === 'BYD';
                return (
                  <Link
                    key={v.id}
                    href={`/vehicles/${v.slug}`}
                    className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-md hover:border-seli-blue transition dark:border-obsidian-800 dark:bg-obsidian-900"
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
                    <div className="p-4">
                      <div className="text-sm font-extrabold text-obsidian-950 dark:text-white truncate">
                        {v.vehicleName || `${v.vehicle.make} ${v.model} ${v.year}`}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {isByd ? (v.batteryCapacity || v.rangeInfo || 'EV/Hybrid') : (v.engine || `${v.year}`)}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs font-bold text-seli-blue">
                        <span>{v._count.fitments} compatible parts</span>
                        <ChevronRight className="h-3.5 w-3.5" />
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
          <section className="bg-slate-50 border-y border-slate-200 py-12 dark:bg-obsidian-900/50 dark:border-obsidian-800">
            <div className="mx-auto max-w-7xl px-4">
              <div className="flex items-end justify-between mb-6">
                <h2 className="text-2xl font-black tracking-tight text-obsidian-950 dark:text-white">{t('best_sellers')}</h2>
                <Link href="/products?bestSeller=true" className="text-xs font-bold text-seli-blue hover:underline inline-flex items-center gap-1">
                  See All <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {data.bestSellers.slice(0, 8).map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* QUOTATION CTA STRIP */}
        <section className="mx-auto max-w-7xl px-4 py-12">
          <div className="rounded-2xl bg-obsidian-950 text-white p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black">{t('quote_cta_title')}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{t('quote_cta_desc')}</p>
            </div>
            <Link
              href="/quotations"
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-seli-red px-6 py-3.5 text-sm font-extrabold text-white hover:bg-seli-red-dark transition"
            >
              <FileText className="h-4 w-4" /> Submit Quotation Request <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* SPECIAL OFFERS */}
        {data?.specialOffers?.length ? (
          <section className="mx-auto max-w-7xl px-4 pb-12">
            <div className="flex items-end justify-between mb-6">
              <h2 className="text-2xl font-black tracking-tight text-obsidian-950 dark:text-white">{t('special_offers')}</h2>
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
          <section className="bg-slate-50 border-y border-slate-200 py-12 dark:bg-obsidian-900/50 dark:border-obsidian-800">
            <div className="mx-auto max-w-7xl px-4">
              <h2 className="text-2xl font-black tracking-tight mb-6 text-obsidian-950 dark:text-white">{t('testimonials')}</h2>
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
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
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

        {/* GUIDES & FAQS */}
        <section className="mx-auto max-w-7xl px-4 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {data?.articles?.length ? (
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-seli-blue" /> {t('guides')}
                </h2>
                <Link href="/guides" className="text-xs font-bold text-seli-blue hover:underline">All Guides</Link>
              </div>
              <div className="space-y-3">
                {data.articles.map((a) => (
                  <Link
                    key={a.id}
                    href={`/guides/${a.slug}`}
                    className="flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-seli-blue transition dark:border-obsidian-800 dark:bg-obsidian-900"
                  >
                    <img
                      src={a.featuredImage || '/images/cat-maintenance.png'}
                      alt={a.title}
                      className="h-16 w-24 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-extrabold uppercase text-seli-blue">{a.category}</span>
                      <h3 className="text-sm font-extrabold line-clamp-1">{a.title}</h3>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{a.excerpt}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className={data?.articles?.length ? 'lg:col-span-6 space-y-3' : 'lg:col-span-12 space-y-3'}>
            <h2 className="text-xl font-black mb-3">{t('faqs')}</h2>
            {(data?.faqs ?? []).map((f) => (
              <div
                key={f.id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-obsidian-800 dark:bg-obsidian-900"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === f.id ? null : f.id)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-bold text-obsidian-950 dark:text-white"
                >
                  <span>{f.question}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 transition ${openFaq === f.id ? 'rotate-180 text-seli-blue' : ''}`} />
                </button>
                {openFaq === f.id && (
                  <div className="px-4 pb-3.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {f.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
