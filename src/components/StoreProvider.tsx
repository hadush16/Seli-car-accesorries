'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { translate, type Locale } from '@/lib/i18n';

export interface SelectedVehicle {
  id: string;
  year: number;
  make: string;
  model: string;
  trim?: string | null;
  engine?: string | null;
  transmission?: string | null;
  bodyType?: string | null;
  label: string;
}

export interface CurrencyRateUI {
  code: string;
  name: string;
  symbol: string;
  rateToUsd: number;
  isDefault: boolean;
}

export interface CartItemUI {
  productId: string;
  slug: string;
  name: string;
  sku: string;
  image: string;
  unitPriceUsd: number;
  quantity: number;
  stockQuantity: number;
  fitmentNote?: string;
}

export interface AuthUserUI {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  isAdmin: boolean;
  roleName?: string;
}

interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  user: AuthUserUI | null;
  refreshUser: () => Promise<void>;
  selectedVehicle: SelectedVehicle | null;
  setSelectedVehicle: (v: SelectedVehicle | null) => void;
  vehicleModalOpen: boolean;
  setVehicleModalOpen: (open: boolean) => void;
  currencies: CurrencyRateUI[];
  currency: CurrencyRateUI;
  setCurrencyByCode: (code: string) => void;
  language: Locale;
  setLanguage: (lang: Locale) => void;
  t: (key: string) => string;
  formatPrice: (amountUsd: number) => string;
  cart: CartItemUI[];
  cartCount: number;
  cartSubtotalUsd: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItemUI, 'quantity'>, qty?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  recentlyViewedIds: string[];
  markViewed: (productId: string) => void;
  notify: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const DEFAULT_CURRENCY: CurrencyRateUI = {
  code: 'USD',
  name: 'US Dollar',
  symbol: '$',
  rateToUsd: 1,
  isDefault: true,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserUI | null>(null);
  const [selectedVehicle, setSelectedVehicleState] = useState<SelectedVehicle | null>(null);
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [currencies, setCurrencies] = useState<CurrencyRateUI[]>([DEFAULT_CURRENCY]);
  const [currency, setCurrency] = useState<CurrencyRateUI>(DEFAULT_CURRENCY);
  const [language, setLanguageState] = useState<Locale>('en');
  const [cart, setCart] = useState<CartItemUI[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    try {
      const v = localStorage.getItem('seli_vehicle');
      if (v) setSelectedVehicleState(JSON.parse(v));
      const c = localStorage.getItem('seli_cart');
      if (c) setCart(JSON.parse(c));
      const w = localStorage.getItem('seli_wishlist');
      if (w) setWishlistIds(JSON.parse(w));
      const cmp = localStorage.getItem('seli_compare');
      if (cmp) setCompareIds(JSON.parse(cmp));
      const rv = localStorage.getItem('seli_recent');
      if (rv) setRecentlyViewedIds(JSON.parse(rv));
      const lg = localStorage.getItem('seli_lang') as Locale | null;
      if (lg === 'en' || lg === 'am' || lg === 'zh') setLanguageState(lg);
    } catch {
      // ignore malformed storage
    }
    setHydrated(true);

    refreshUser();

    fetch('/api/currencies')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.currencies) && d.currencies.length > 0) {
          setCurrencies(d.currencies);
          const savedCode = localStorage.getItem('seli_currency') || 'USD';
          const found =
            d.currencies.find((x: CurrencyRateUI) => x.code === savedCode) ??
            d.currencies.find((x: CurrencyRateUI) => x.isDefault) ??
            d.currencies[0];
          setCurrency(found);
        }
      })
      .catch(() => {});
  }, [refreshUser]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem('seli_cart', JSON.stringify(cart));
  }, [cart, hydrated]);

  const setSelectedVehicle = useCallback(
    (v: SelectedVehicle | null) => {
      setSelectedVehicleState(v);
      if (v) {
        localStorage.setItem('seli_vehicle', JSON.stringify(v));
        notify(`Vehicle set: ${v.year} ${v.make} ${v.model}`, 'info');
      } else {
        localStorage.removeItem('seli_vehicle');
      }
    },
    [notify]
  );

  const setCurrencyByCode = useCallback(
    (code: string) => {
      const found = currencies.find((c) => c.code === code);
      if (found) {
        setCurrency(found);
        localStorage.setItem('seli_currency', found.code);
      }
    },
    [currencies]
  );

  const setLanguage = useCallback((lang: Locale) => {
    setLanguageState(lang);
    localStorage.setItem('seli_lang', lang);
  }, []);

  const t = useCallback((key: string) => translate(language, key), [language]);

  const formatPrice = useCallback(
    (amountUsd: number) => {
      const converted = Math.round(amountUsd * currency.rateToUsd * 100) / 100;
      const decimals = currency.code === 'ETB' ? 0 : 2;
      return `${currency.symbol}${converted.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}`;
    },
    [currency]
  );

  const addToCart = useCallback(
    (item: Omit<CartItemUI, 'quantity'>, qty = 1, openDrawer = true) => {
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.productId === item.productId);
        if (idx >= 0) {
          const next = [...prev];
          const newQty = Math.min(item.stockQuantity || 99, next[idx].quantity + qty);
          next[idx] = { ...next[idx], quantity: newQty };
          return next;
        }
        return [...prev, { ...item, quantity: Math.min(item.stockQuantity || 99, qty) }];
      });
      notify(`Added "${item.name.slice(0, 32)}..." to cart`);
      if (openDrawer) setCartOpen(true);
    },
    [notify]
  );

  const updateCartQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(i.stockQuantity || 99, qty) } : i
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        localStorage.setItem('seli_wishlist', JSON.stringify(next));
        notify(exists ? 'Removed from wishlist' : 'Saved to wishlist', 'info');
        return next;
      });
      if (user) {
        fetch('/api/account/wishlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId }),
        }).catch(() => {});
      }
    },
    [user, notify]
  );

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          const next = prev.filter((id) => id !== productId);
          localStorage.setItem('seli_compare', JSON.stringify(next));
          return next;
        }
        if (prev.length >= 4) {
          notify('You can compare up to 4 products at a time.', 'error');
          return prev;
        }
        const next = [...prev, productId];
        localStorage.setItem('seli_compare', JSON.stringify(next));
        notify('Added to comparison list', 'info');
        return next;
      });
    },
    [notify]
  );

  const markViewed = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      localStorage.setItem('seli_recent', JSON.stringify(next));
      return next;
    });
  }, []);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotalUsd = cart.reduce((s, i) => s + i.unitPriceUsd * i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        user,
        refreshUser,
        selectedVehicle,
        setSelectedVehicle,
        vehicleModalOpen,
        setVehicleModalOpen,
        currencies,
        currency,
        setCurrencyByCode,
        language,
        setLanguage,
        t,
        formatPrice,
        cart,
        cartCount,
        cartSubtotalUsd,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        compareIds,
        toggleCompare,
        recentlyViewedIds,
        markViewed,
        notify,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto animate-slide-up rounded-xl px-4 py-3 text-sm font-medium shadow-xl border backdrop-blur-md ${
              t.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
                : t.type === 'info'
                  ? 'bg-obsidian-900/95 border-electric/40 text-white'
                  : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-100'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
