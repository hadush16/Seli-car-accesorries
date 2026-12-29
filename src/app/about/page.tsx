import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Zap, Car, Wrench, FileText, MessageCircle } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { db } from '@/lib/db';
import { getStoreSettings } from '@/lib/services/settings';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const [settings, suzukiCount, bydCount, partCount] = await Promise.all([
    getStoreSettings(),
    db.vehicleModel.count({ where: { isPublished: true, vehicle: { make: 'Suzuki' } } }),
    db.vehicleModel.count({ where: { isPublished: true, vehicle: { make: 'BYD' } } }),
    db.product.count({ where: { isActive: true } }),
  ]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header announcementText={settings.announcement_bar_text} />
      <main className="flex-1">
        <section className="bg-obsidian-950 text-white py-14 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(230,30,30,0.25),transparent_45%),radial-gradient(circle_at_80%_40%,rgba(0,102,230,0.25),transparent_45%)]" />
          <div className="relative mx-auto max-w-5xl px-4 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-8 space-y-4">
              <span className="text-xs font-extrabold uppercase tracking-widest text-seli-blue-light">About Our Company</span>
              <h1 className="text-3xl sm:text-4xl font-black">{settings.store_name || 'SELI SUZUKI AND BYD SPARE PARTS'}</h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {settings.store_about ||
                  'SELI SUZUKI AND BYD SPARE PARTS is a specialized automotive spare-parts platform focused exclusively on Suzuki vehicles and BYD electric & plug-in hybrid vehicles.'}
              </p>
            </div>
            <div className="md:col-span-4 flex justify-center">
              <img src="/images/seli-logo-transparent.png" alt="SELI Logo" className="h-36 w-auto object-contain" />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-12 space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-obsidian-800 dark:bg-obsidian-900">
              <Car className="h-7 w-7 text-seli-red mx-auto mb-2" />
              <div className="text-3xl font-black">{suzukiCount}</div>
              <div className="text-xs font-bold text-slate-500 mt-1">Published Suzuki Models</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-obsidian-800 dark:bg-obsidian-900">
              <Zap className="h-7 w-7 text-seli-blue mx-auto mb-2" />
              <div className="text-3xl font-black">{bydCount}</div>
              <div className="text-xs font-bold text-slate-500 mt-1">Published BYD EV &amp; Hybrid Models</div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-obsidian-800 dark:bg-obsidian-900">
              <Wrench className="h-7 w-7 text-emerald-600 mx-auto mb-2" />
              <div className="text-3xl font-black">{partCount}</div>
              <div className="text-xs font-bold text-slate-500 mt-1">Verified Active Spare Parts</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 p-6 space-y-2 dark:border-obsidian-800 dark:bg-obsidian-900">
              <ShieldCheck className="h-6 w-6 text-seli-blue" />
              <h2 className="text-lg font-extrabold">Grade Transparency Promise</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Every spare part listing strictly states whether it is <strong>Genuine</strong> (Suzuki SGP / BYD Genuine), <strong>OEM</strong> (Denso, Aisin, KYB, Brembo, NGK, Bosch), or quality <strong>Aftermarket</strong>, alongside exact New, Used, or Refurbished condition.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-6 space-y-2 dark:border-obsidian-800 dark:bg-obsidian-900">
              <MessageCircle className="h-6 w-6 text-seli-red" />
              <h2 className="text-lg font-extrabold">Direct Technical &amp; Telegram Support</h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Customers can upload photos of unknown parts through our Quotation System or Telegram Bot and receive verified pricing, availability, and alternative options directly from our team.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4 dark:bg-obsidian-900 dark:border-obsidian-800">
            <div className="text-sm space-y-1">
              <div><strong>Address:</strong> {settings.store_address}</div>
              <div><strong>Business Hours:</strong> {settings.store_hours}</div>
              <div><strong>Phone:</strong> {settings.store_phone} | <strong>Email:</strong> {settings.store_email}</div>
            </div>
            <div className="flex gap-2">
              <Link href="/quotations" className="inline-flex items-center gap-1.5 rounded-xl bg-seli-red px-4 py-2.5 text-xs font-bold text-white">
                <FileText className="h-4 w-4" /> Request Quote
              </Link>
              <Link href="/contact" className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-4 py-2.5 text-xs font-bold text-white">
                Contact Us
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
