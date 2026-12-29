'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Car,
  Heart,
  ShoppingCart,
  User,
  Sun,
  Moon,
  Menu,
  X,
  MessageCircle,
  Shield,
  Package,
  Globe,
  FileText,
} from 'lucide-react';
import { SeliLogo } from './SeliLogo';
import { useStore } from './StoreProvider';
import { useTheme } from './ThemeProvider';
import { LOCALES, type Locale } from '@/lib/i18n';

export function Header({ announcementText }: { announcementText?: string }) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const {
    user,
    selectedVehicle,
    setVehicleModalOpen,
    currencies,
    currency,
    setCurrencyByCode,
    language,
    setLanguage,
    t,
    cartCount,
    setCartOpen,
    wishlistIds,
    formatPrice,
  } = useStore();

  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<{
    suggestions: Array<{ id: string; name: string; slug: string; sku: string; sellingPrice: number; image?: string }>;
    categories: Array<{ id: string; name: string; slug: string }>;
  } | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!showDropdown) return;
    const timer = setTimeout(() => {
      fetch(`/api/products/autocomplete?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((d) => setSuggestions(d))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [query, showDropdown]);

  const submitSearch = (qText?: string) => {
    const q = (qText ?? query).trim();
    setShowDropdown(false);
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  const navLinks = [
    { href: '/', label: t('nav_home') },
    { href: '/suzuki', label: t('nav_suzuki'), accent: 'text-seli-red' },
    { href: '/byd', label: t('nav_byd'), accent: 'text-seli-blue' },
    { href: '/vehicles', label: t('nav_vehicles') },
    { href: '/products?category=interior-and-accessories', label: t('nav_accessories') },
    { href: '/products', label: t('nav_all_products') },
    { href: '/products?onSale=true', label: t('nav_offers') },
    { href: '/quotations', label: t('nav_quote') },
    { href: '/about', label: t('nav_about') },
    { href: '/contact', label: t('nav_contact') },
    { href: '/support', label: t('nav_support') },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200 dark:bg-obsidian-950/95 dark:border-obsidian-800">
      {/* Top Announcement Bar */}
      <div className="bg-obsidian-950 text-white text-[11px]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 gap-3">
          <p className="truncate font-medium">
            {announcementText ||
              'Official Suzuki & BYD Spare Parts Specialist • Code SELI10 for 10% Off • Upload a Part Photo for a Fast Price Quote'}
          </p>
          <div className="hidden sm:flex items-center gap-3 shrink-0 text-slate-300">
            <Link href="/quotations" className="hover:text-white inline-flex items-center gap-1">
              <FileText className="h-3 w-3 text-seli-red-light" /> {t('nav_quote')}
            </Link>
            <Link href="/orders/track" className="hover:text-white inline-flex items-center gap-1">
              <Package className="h-3 w-3 text-seli-blue-light" /> {t('track_order')}
            </Link>
            <Link href="/support" className="hover:text-white inline-flex items-center gap-1">
              <MessageCircle className="h-3 w-3" /> {t('nav_support')}
            </Link>
            {user?.isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded bg-seli-blue px-2 py-0.5 font-bold text-white hover:bg-seli-blue-dark"
              >
                <Shield className="h-3 w-3" /> {t('admin')}
              </Link>
            )}
          </div>
        </div>
        <div className="seli-accent-bar" />
      </div>

      {/* Main Bar */}
      <div className="mx-auto flex max-w-7xl items-center gap-2.5 lg:gap-4 px-4 py-2.5">
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="lg:hidden rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-obsidian-800"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <Link href="/" className="shrink-0">
          <SeliLogo size="md" />
        </Link>

        {/* Vehicle Compatibility Selector Pill */}
        <button
          onClick={() => setVehicleModalOpen(true)}
          className={`hidden md:flex items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition shrink-0 ${
            selectedVehicle
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-seli-blue dark:border-obsidian-700 dark:bg-obsidian-900 dark:text-slate-200'
          }`}
        >
          <Car className={`h-4 w-4 shrink-0 ${selectedVehicle ? 'text-emerald-600' : 'text-seli-blue'}`} />
          <div className="leading-tight max-w-[140px]">
            <div className="text-[9px] font-bold uppercase tracking-wider opacity-70">
              {selectedVehicle ? t('active_vehicle') : t('vehicle_finder')}
            </div>
            <div className="text-[11px] font-extrabold truncate">
              {selectedVehicle ? `${selectedVehicle.year} ${selectedVehicle.make} ${selectedVehicle.model}` : 'Suzuki / BYD'}
            </div>
          </div>
        </button>

        {/* Search Bar */}
        <div ref={searchRef} className="relative flex-1 min-w-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitSearch();
            }}
            className="flex items-center rounded-xl border border-slate-300 bg-slate-50 overflow-hidden focus-within:border-seli-blue focus-within:ring-2 focus-within:ring-seli-blue/20 dark:border-obsidian-700 dark:bg-obsidian-900"
          >
            <input
              value={query}
              onFocus={() => setShowDropdown(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowDropdown(true);
              }}
              placeholder={t('search_placeholder')}
              className="w-full bg-transparent px-3.5 py-2 text-xs sm:text-sm outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              aria-label="Search"
              className="bg-seli-blue px-3.5 py-2 text-white hover:bg-seli-blue-dark transition"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {showDropdown && suggestions && (suggestions.suggestions.length > 0 || suggestions.categories.length > 0) && (
            <div className="absolute left-0 right-0 top-full mt-1.5 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden z-50 dark:border-obsidian-700 dark:bg-obsidian-900">
              {suggestions.suggestions.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">Matching Spare Parts</div>
                  {suggestions.suggestions.slice(0, 5).map((p) => (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-obsidian-800"
                    >
                      <img src={p.image || '/images/cat-maintenance.png'} alt={p.name} className="h-9 w-9 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{p.sku}</div>
                      </div>
                      <div className="text-xs font-extrabold text-seli-blue">{formatPrice(p.sellingPrice)}</div>
                    </Link>
                  ))}
                </div>
              )}
              {suggestions.categories.length > 0 && (
                <div className="border-t border-slate-100 p-2 dark:border-obsidian-800">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">Categories</div>
                  <div className="flex flex-wrap gap-1.5 px-2 pb-1">
                    {suggestions.categories.slice(0, 4).map((c) => (
                      <Link
                        key={c.id}
                        href={`/categories/${c.slug}`}
                        onClick={() => setShowDropdown(false)}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold hover:bg-seli-blue hover:text-white dark:bg-obsidian-800"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Selector */}
          <div className="hidden xl:flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 dark:border-obsidian-700">
            <Globe className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Locale)}
              aria-label="Language selector"
              className="bg-transparent text-[11px] font-bold outline-none cursor-pointer"
            >
              {LOCALES.map((l) => (
                <option key={l.code} value={l.code} className="text-obsidian-950">
                  {l.short}
                </option>
              ))}
            </select>
          </div>

          {/* Currency Selector */}
          <select
            value={currency.code}
            onChange={(e) => setCurrencyByCode(e.target.value)}
            aria-label="Currency selector"
            className="hidden sm:block rounded-lg border border-slate-200 bg-transparent px-2 py-1.5 text-[11px] font-bold outline-none cursor-pointer dark:border-obsidian-700"
          >
            {currencies.map((c) => (
              <option key={c.code} value={c.code} className="text-obsidian-950">
                {c.code}
              </option>
            ))}
          </select>

          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-obsidian-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </button>

          <Link
            href="/account?tab=wishlist"
            aria-label="Wishlist"
            className="relative hidden sm:flex rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-obsidian-800"
          >
            <Heart className="h-4 w-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-seli-red text-[9px] font-bold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <button
            onClick={() => setCartOpen(true)}
            aria-label="Shopping cart"
            className="relative rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-obsidian-800"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-seli-blue text-[9px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>

          <Link
            href={user ? '/account' : '/auth/login'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-obsidian-950 px-3 py-1.5 text-xs font-bold text-white hover:bg-seli-blue transition dark:bg-white dark:text-obsidian-950 dark:hover:bg-seli-blue dark:hover:text-white"
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{user ? t('account') : t('login')}</span>
          </Link>
        </div>
      </div>

      {/* Desktop Navigation Links Row */}
      <nav className="hidden lg:block border-t border-slate-100 bg-slate-50/80 dark:border-obsidian-800 dark:bg-obsidian-900/70">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto no-scrollbar px-4 py-1.5">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold transition hover:bg-white hover:shadow-sm dark:hover:bg-obsidian-800 ${
                item.accent ?? 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 dark:border-obsidian-800 dark:bg-obsidian-950">
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              setVehicleModalOpen(true);
            }}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-seli-blue/40 bg-seli-blue/10 py-2 text-xs font-bold text-seli-blue"
          >
            <Car className="h-4 w-4" />
            {selectedVehicle ? `${selectedVehicle.year} ${selectedVehicle.make} ${selectedVehicle.model}` : t('vehicle_finder')}
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-bold dark:bg-obsidian-900"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-obsidian-800">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Locale)}
              className="flex-1 rounded-lg border border-slate-200 bg-transparent px-2 py-1.5 text-xs font-bold dark:border-obsidian-700"
            >
              {LOCALES.map((l) => (
                <option key={l.code} value={l.code} className="text-obsidian-950">{l.label}</option>
              ))}
            </select>
            <select
              value={currency.code}
              onChange={(e) => setCurrencyByCode(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 bg-transparent px-2 py-1.5 text-xs font-bold dark:border-obsidian-700"
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code} className="text-obsidian-950">{c.code}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
