'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LogOut, Package, Car, Heart, MapPin, MessageSquare, FileText, User as UserIcon } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard, type ProductCardData } from '@/components/ProductCard';
import { useStore } from '@/components/StoreProvider';
import { ORDER_STATUS_COLORS } from '@/lib/constants';

interface AccountOverview {
  profile: { name: string; email: string; phone: string | null; preferredCurrency: string; notifyOrderUpdates: boolean; notifyPromotions: boolean };
  orders: Array<{ id: string; orderNumber: string; status: string; paymentStatus: string; currency: string; totalAmount: number; createdAt: string; items: Array<{ id: string }> }>;
  savedVehicles: Array<{ id: string; vehicleModel: { id: string; year: number; model: string; trim: string | null; vehicle: { make: string } } }>;
  addresses: Array<{ id: string; label: string; fullName: string; line1: string; city: string; country: string }>;
  wishlists: Array<{ id: string; product: ProductCardData }>;
  tickets: Array<{ id: string; ticketNumber: string; subject: string; status: string }>;
}

function AccountInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const { user, refreshUser, notify } = useStore();
  const [tab, setTab] = useState(sp.get('tab') ?? 'orders');
  const [data, setData] = useState<AccountOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/account/overview', { cache: 'no-store' })
      .then((r) => {
        if (r.status === 401) {
          router.push('/auth/login');
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d) setData(d);
      })
      .finally(() => setLoading(false));
  }, [router]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    await refreshUser();
    notify('Signed out');
    router.push('/');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold">My Account</h1>
            <p className="text-sm text-slate-500">{user?.name} • {user?.email}</p>
          </div>
          <div className="flex gap-2">
            {user?.isAdmin && (
              <Link href="/admin" className="rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white">
                Open Admin Dashboard
              </Link>
            )}
            <button onClick={logout} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold hover:border-rose-500 hover:text-rose-500 dark:border-obsidian-700">
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'orders', label: 'Orders', icon: Package },
            { id: 'quotations', label: 'Quotations', icon: FileText },
            { id: 'vehicles', label: 'Garage', icon: Car },
            { id: 'wishlist', label: 'Wishlist', icon: Heart },
            { id: 'addresses', label: 'Addresses', icon: MapPin },
            { id: 'tickets', label: 'Support', icon: MessageSquare },
            { id: 'profile', label: 'Profile', icon: UserIcon },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border ${
                  tab === t.id ? 'bg-electric text-white border-electric' : 'border-slate-200 dark:border-obsidian-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {loading || !data ? (
          <div className="h-64 rounded-2xl bg-slate-200 dark:bg-obsidian-800 animate-pulse" />
        ) : (
          <div>
            {tab === 'quotations' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900">
                <h2 className="text-lg font-extrabold flex items-center gap-2">
                  <FileText className="h-5 w-5 text-seli-red" /> My Spare Part Quotations
                </h2>
                <p className="text-sm text-slate-500">
                  Track incoming price quotes, review owner responses and alternative options, or submit a new photo-based quotation request.
                </p>
                <Link
                  href="/quotations"
                  className="inline-flex items-center gap-2 rounded-xl bg-seli-red px-5 py-2.5 text-xs font-bold text-white hover:bg-seli-red-dark"
                >
                  Open My Quotations &amp; Request Quote
                </Link>
              </div>
            )}
            {tab === 'orders' && (
              <div className="space-y-3">
                {data.orders.map((o) => (
                  <Link key={o.id} href={`/orders/track?orderNumber=${o.orderNumber}`} className="block rounded-2xl border border-slate-200 bg-white p-5 hover:border-electric transition dark:border-obsidian-800 dark:bg-obsidian-900">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-mono font-extrabold text-base">#{o.orderNumber}</div>
                        <div className="text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString()} • {o.items.length} item(s)</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`rounded-full border px-3 py-1 text-xs font-bold ${ORDER_STATUS_COLORS[o.status] ?? ''}`}>{o.status}</span>
                        <span className="font-extrabold text-electric">{o.currency} {o.totalAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  </Link>
                ))}
                {data.orders.length === 0 && <p className="text-sm text-slate-500">No orders placed yet.</p>}
              </div>
            )}

            {tab === 'vehicles' && (
              <div className="space-y-3">
                {data.savedVehicles.map((sv) => (
                  <div key={sv.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-obsidian-800 dark:bg-obsidian-900">
                    <strong>{sv.vehicleModel.year} {sv.vehicleModel.vehicle.make} {sv.vehicleModel.model}</strong> {sv.vehicleModel.trim}
                  </div>
                ))}
                <Link href="/garage" className="inline-block text-xs font-bold text-electric hover:underline">Manage Garage →</Link>
              </div>
            )}

            {tab === 'wishlist' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {data.wishlists.map((w) => <ProductCard key={w.id} product={w.product} />)}
                {data.wishlists.length === 0 && <p className="text-sm text-slate-500">No saved wishlist items yet.</p>}
              </div>
            )}

            {tab === 'addresses' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data.addresses.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-obsidian-800 dark:bg-obsidian-900">
                    <div className="font-bold">{a.label} — {a.fullName}</div>
                    <div className="text-slate-500">{a.line1}, {a.city}, {a.country}</div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'tickets' && (
              <div className="space-y-3">
                {data.tickets.map((t) => (
                  <div key={t.id} className="rounded-xl border border-slate-200 bg-white p-4 flex justify-between dark:border-obsidian-800 dark:bg-obsidian-900">
                    <div><span className="font-mono text-xs text-electric font-bold">{t.ticketNumber}</span> — {t.subject}</div>
                    <span className="text-xs font-bold">{t.status}</span>
                  </div>
                ))}
                <Link href="/support" className="inline-block text-xs font-bold text-electric hover:underline">Open New Ticket →</Link>
              </div>
            )}

            {tab === 'profile' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 max-w-lg text-sm space-y-2 dark:border-obsidian-800 dark:bg-obsidian-900">
                <div><strong>Name:</strong> {data.profile.name}</div>
                <div><strong>Email:</strong> {data.profile.email}</div>
                <div><strong>Phone:</strong> {data.profile.phone ?? 'Not set'}</div>
                <div><strong>Preferred Currency:</strong> {data.profile.preferredCurrency}</div>
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-950" />}>
      <AccountInner />
    </Suspense>
  );
}
