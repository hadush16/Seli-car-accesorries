'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Car,
  Zap,
  Package,
  Warehouse,
  AlertTriangle,
  Users,
  ClipboardList,
  CheckCircle2,
  FileText,
  DollarSign,
  TrendingUp,
  Download,
} from 'lucide-react';

interface DashboardStats {
  totalSuzukiModels: number;
  totalBydModels: number;
  totalProducts: number;
  totalAvailableStockUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalCustomers: number;
  pendingOrdersCount: number;
  completedOrdersCount: number;
  pendingQuotationsCount: number;
  totalOrders: number;
  totalRevenueUsd: number;
  inventoryValueUsd: number;
  topProducts: Array<{ name: string; sku: string; qty: number; revenueUsd: number }>;
  chartSeries: Array<{ date: string; revenueUsd: number; orders: number }>;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [preset, setPreset] = useState<'today' | 'week' | 'month' | 'all'>('all');

  useEffect(() => {
    fetch(`/api/admin/dashboard?preset=${preset}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setStats(d))
      .catch(() => {});
  }, [preset]);

  if (!stats) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading live database metrics...</div>;
  }

  const cards = [
    { label: 'Total Suzuki Models', value: stats.totalSuzukiModels, icon: Car, color: 'text-seli-red', href: '/admin/vehicles?make=Suzuki' },
    { label: 'Total BYD Models', value: stats.totalBydModels, icon: Zap, color: 'text-seli-blue', href: '/admin/vehicles?make=BYD' },
    { label: 'Active Spare Parts', value: stats.totalProducts, icon: Package, color: 'text-obsidian-950 dark:text-white', href: '/admin/products' },
    { label: 'Available Stock Units', value: stats.totalAvailableStockUnits, icon: Warehouse, color: 'text-emerald-600', href: '/admin/inventory' },
    { label: 'Out-of-Stock Products', value: stats.outOfStockCount, icon: AlertTriangle, color: 'text-rose-600', href: '/admin/inventory' },
    { label: 'Total Customers', value: stats.totalCustomers, icon: Users, color: 'text-seli-blue', href: '/admin/customers' },
    { label: 'Pending Orders', value: stats.pendingOrdersCount, icon: ClipboardList, color: 'text-amber-600', href: '/admin/orders' },
    { label: 'Completed Orders', value: stats.completedOrdersCount, icon: CheckCircle2, color: 'text-emerald-600', href: '/admin/orders' },
    { label: 'Pending Quotations', value: stats.pendingQuotationsCount, icon: FileText, color: 'text-seli-red', href: '/admin/quotations' },
    { label: 'Total Sales (Orders)', value: stats.totalOrders, icon: TrendingUp, color: 'text-indigo-600', href: '/admin/orders' },
    { label: 'Total Revenue', value: `$${stats.totalRevenueUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: DollarSign, color: 'text-emerald-600', href: '/admin/payments' },
  ];

  const maxRev = Math.max(1, ...(stats.chartSeries ?? []).map((c) => c.revenueUsd));
  const maxProd = Math.max(1, ...(stats.topProducts ?? []).map((p) => p.revenueUsd));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">SELI Owner Dashboard</h1>
          <p className="text-xs sm:text-sm text-slate-500">Real-time database analytics across Web Storefront &amp; Telegram Bot</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['today', 'week', 'month', 'all'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPreset(p)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize border ${
                preset === p ? 'bg-seli-blue border-seli-blue text-white' : 'border-slate-300 dark:border-obsidian-700'
              }`}
            >
              {p}
            </button>
          ))}
          <a
            href="/api/admin/analytics/export?type=orders"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold hover:border-seli-blue dark:border-obsidian-700"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-seli-blue hover:shadow-md transition dark:border-obsidian-800 dark:bg-obsidian-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">{c.label}</span>
                <Icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <div className="text-2xl font-black mt-2">{c.value}</div>
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-obsidian-800 dark:bg-obsidian-900">
          <h2 className="text-sm font-extrabold">Revenue Performance (Live Orders)</h2>
          {stats.chartSeries?.length ? (
            <div className="space-y-2.5">
              {stats.chartSeries.slice(-10).map((d) => (
                <div key={d.date} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono text-slate-500">{d.date}</span>
                    <span className="font-bold">${d.revenueUsd.toFixed(2)} ({d.orders} ord)</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-obsidian-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-seli-blue to-seli-red"
                      style={{ width: `${Math.max(4, (d.revenueUsd / maxRev) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">No orders recorded in this period yet.</p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-obsidian-800 dark:bg-obsidian-900">
          <h2 className="text-sm font-extrabold">Top Selling Spare Parts</h2>
          {stats.topProducts?.length ? (
            <div className="space-y-2.5">
              {stats.topProducts.slice(0, 6).map((p) => (
                <div key={p.sku} className="space-y-1">
                  <div className="flex justify-between text-xs gap-2">
                    <span className="font-bold truncate">{p.name}</span>
                    <span className="font-mono shrink-0 text-seli-blue">${p.revenueUsd.toFixed(2)}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-obsidian-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-seli-blue"
                      style={{ width: `${Math.max(4, (p.revenueUsd / maxProd) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">No product sales recorded in this period yet.</p>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/vehicles" className="rounded-xl bg-seli-red px-4 py-2.5 text-xs font-bold text-white">+ Add Suzuki / BYD Vehicle</Link>
        <Link href="/admin/products" className="rounded-xl bg-seli-blue px-4 py-2.5 text-xs font-bold text-white">+ Add Spare Part</Link>
        <Link href="/admin/products/bulk" className="rounded-xl bg-obsidian-950 px-4 py-2.5 text-xs font-bold text-white dark:bg-white dark:text-obsidian-950">Bulk Import CSV/Excel</Link>
        <Link href="/admin/quotations" className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold hover:border-seli-red dark:border-obsidian-700">Review Quotations ({stats.pendingQuotationsCount})</Link>
      </div>
    </div>
  );
}
