'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Trash2, Plus, Minus, ArrowRight, Tag, ShoppingBag } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useStore } from '@/components/StoreProvider';

export default function CartPage() {
  const { cart, cartSubtotalUsd, updateCartQty, removeFromCart, formatPrice, notify } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountUsd: number; discountType: string } | null>(null);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await fetch(
      `/api/cart/coupon?code=${encodeURIComponent(couponInput.trim())}&subtotal=${cartSubtotalUsd}`
    );
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Invalid coupon', 'error');
      setAppliedCoupon(null);
    } else {
      setAppliedCoupon(data.coupon);
      notify(`Coupon ${data.coupon.code} applied!`);
    }
  };

  const estShipping = appliedCoupon?.discountType === 'FREE_SHIPPING' || cartSubtotalUsd >= 150 ? 0 : 15;
  const estTotal = Math.max(0, cartSubtotalUsd - (appliedCoupon?.discountUsd ?? 0)) + estShipping;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-extrabold mb-6">Shopping Cart</h1>

        {cart.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-14 text-center dark:border-obsidian-800 dark:bg-obsidian-900">
            <ShoppingBag className="h-12 w-12 text-slate-400 mx-auto mb-3" />
            <h2 className="text-xl font-bold">Your cart is currently empty</h2>
            <Link href="/products" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-electric px-6 py-3 text-sm font-bold text-white">
              Browse Parts <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              {cart.map((item) => (
                <div key={item.productId} className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-obsidian-800 dark:bg-obsidian-900">
                  <img src={item.image} alt={item.name} className="h-28 w-36 rounded-xl object-cover bg-obsidian-800 shrink-0" />
                  <div className="flex-1">
                    <Link href={`/products/${item.slug}`} className="font-bold hover:text-electric">{item.name}</Link>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">{item.sku}</p>
                    {item.fitmentNote && <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">{item.fitmentNote}</p>}
                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center rounded-xl border border-slate-300 dark:border-obsidian-700">
                        <button onClick={() => updateCartQty(item.productId, item.quantity - 1)} className="p-2 hover:text-electric"><Minus className="h-4 w-4" /></button>
                        <span className="px-3 text-sm font-bold">{item.quantity}</span>
                        <button onClick={() => updateCartQty(item.productId, item.quantity + 1)} className="p-2 hover:text-electric"><Plus className="h-4 w-4" /></button>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-lg font-extrabold text-electric">{formatPrice(item.unitPriceUsd * item.quantity)}</span>
                        <button onClick={() => removeFromCart(item.productId)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 sticky top-28 dark:border-obsidian-800 dark:bg-obsidian-900">
                <h2 className="text-lg font-extrabold">Order Summary</h2>
                <div className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon (e.g. APEX10)"
                    className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs font-mono uppercase dark:border-obsidian-700"
                  />
                  <button onClick={applyCoupon} className="inline-flex items-center gap-1 rounded-xl border border-electric px-3 py-2 text-xs font-bold text-electric hover:bg-electric hover:text-white">
                    <Tag className="h-3.5 w-3.5" /> Apply
                  </button>
                </div>
                <div className="space-y-2 text-sm border-t border-slate-200 dark:border-obsidian-800 pt-3">
                  <div className="flex justify-between"><span>Subtotal</span><span className="font-semibold">{formatPrice(cartSubtotalUsd)}</span></div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-emerald-500"><span>Coupon ({appliedCoupon.code})</span><span>-{formatPrice(appliedCoupon.discountUsd)}</span></div>
                  )}
                  <div className="flex justify-between"><span>Est. Shipping</span><span className="font-semibold">{estShipping === 0 ? 'FREE' : formatPrice(estShipping)}</span></div>
                  <div className="flex justify-between text-lg font-extrabold pt-2 border-t border-slate-200 dark:border-obsidian-800">
                    <span>Total</span>
                    <span className="text-electric">{formatPrice(estTotal)}</span>
                  </div>
                </div>
                <Link
                  href={`/checkout${appliedCoupon ? `?coupon=${appliedCoupon.code}` : ''}`}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-electric py-3.5 text-sm font-bold text-white shadow-glow hover:bg-electric-dark"
                >
                  Proceed to Checkout <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
