'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Upload,
  FolderTree,
  Car,
  ClipboardList,
  FileText,
  Warehouse,
  Users,
  Shield,
  CreditCard,
  Truck,
  Tag,
  Star,
  MessageCircle,
  BookOpen,
  Bot,
  Settings,
  ArrowLeft,
  Radio,
} from 'lucide-react';
import { SeliLogo } from '@/components/SeliLogo';
import { useStore } from '@/components/StoreProvider';

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/vehicles', label: 'Vehicles (Suzuki & BYD)', icon: Car },
  { href: '/admin/products', label: 'Spare Parts', icon: Package },
  { href: '/admin/products/bulk', label: 'Bulk Upload', icon: Upload },
  { href: '/admin/categories', label: 'Categories & Brands', icon: FolderTree },
  { href: '/admin/inventory', label: 'Inventory', icon: Warehouse },
  { href: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { href: '/admin/quotations', label: 'Quotations', icon: FileText },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/shipping', label: 'Shipping', icon: Truck },
  { href: '/admin/promotions', label: 'Promotions', icon: Tag },
  { href: '/admin/reviews', label: 'Reviews & Q&A', icon: Star },
  { href: '/admin/support', label: 'Support Inbox', icon: MessageCircle },
  { href: '/admin/content', label: 'Content & Testimonials', icon: BookOpen },
  { href: '/admin/telegram', label: 'Telegram Bot', icon: Bot },
  { href: '/admin/users', label: 'Admin Users & Audit', icon: Shield },
  { href: '/admin/settings', label: 'Settings & Security', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, notify } = useStore();
  const [checked, setChecked] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);

  const isLoginPage = pathname === '/admin/login';

  useEffect(() => {
    if (isLoginPage) {
      setChecked(true);
      return;
    }
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (!d.user || !d.user.isAdmin) {
          router.replace('/admin/login');
        } else {
          setChecked(true);
        }
      });
  }, [router, isLoginPage]);

  useEffect(() => {
    if (!checked || isLoginPage) return;
    const es = new EventSource('/api/events/stream');
    es.onopen = () => setLiveConnected(true);
    es.onerror = () => setLiveConnected(false);
    es.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data) as { type?: string; title?: string };
        if (data.type && data.type !== 'CONNECTED' && data.title) {
          notify(`Live Sync: ${data.title}`, 'info');
        }
      } catch {
        // ignore heartbeat
      }
    };
    return () => es.close();
  }, [checked, isLoginPage, notify]);

  if (isLoginPage) return <>{children}</>;

  if (!checked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-obsidian-950 text-white">
        <div className="text-center space-y-3">
          <div className="h-8 w-8 rounded-full border-2 border-seli-blue border-t-transparent animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Verifying SELI owner session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-obsidian-950 text-obsidian-950 dark:text-slate-100">
      <aside className="hidden lg:flex w-64 flex-col border-r border-slate-200 bg-white dark:border-obsidian-800 dark:bg-obsidian-900 shrink-0 sticky top-0 h-screen">
        <div className="p-4 border-b border-slate-200 dark:border-obsidian-800">
          <Link href="/admin"><SeliLogo size="md" /></Link>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold">
            <Radio className={`h-3.5 w-3.5 ${liveConnected ? 'text-emerald-500' : 'text-amber-500'}`} />
            <span className={liveConnected ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}>
              {liveConnected ? 'Real-Time Sync Live' : 'Sync Connecting...'}
            </span>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-seli-blue text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-obsidian-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-200 dark:border-obsidian-800 space-y-2">
          <div className="px-2 text-[11px] text-slate-500 truncate font-semibold">
            {user?.name} ({user?.roleName})
          </div>
          <Link
            href="/"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-2 text-xs font-bold hover:border-seli-blue dark:border-obsidian-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> View Storefront
          </Link>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="lg:hidden flex items-center gap-2 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2.5 dark:border-obsidian-800 dark:bg-obsidian-900">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                pathname === item.href ? 'bg-seli-blue text-white' : 'bg-slate-100 dark:bg-obsidian-800'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <main className="flex-1 p-5 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
