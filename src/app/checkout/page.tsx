'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Truck, CreditCard, CheckCircle2, Tag, Lock } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useStore } from '@/components/StoreProvider';

interface ShippingMethodUI {
  id: string;
  name: string;
  zone: string;
  description: string | null;
  baseFee: number;
  freeShippingMin: number | null;
  estimatedDays: string;
}

interface PaymentProviderUI {
  code: string;
  name: string;
  description: string;
  regions: string;
  configured: boolean;
}

function CheckoutInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const { cart, cartSubtotalUsd, clearCart, currency, formatPrice, selectedVehicle, user, notify } = useStore();

  const [shippingMethods, setShippingMethods] = useState<ShippingMethodUI[]>([]);
  const [providers, setProviders] = useState<PaymentProviderUI[]>([]);
  const [bankInstructions, setBankInstructions] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('Ethiopia');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');
  const [shippingMethodId, setShippingMethodId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [couponCode, setCouponCode] = useState(sp.get('coupon') ?? '');
  const [couponDiscountUsd, setCouponDiscountUsd] = useState(0);
  const [freeShippingCoupon, setFreeShippingCoupon] = useState(false);
  const [fitmentConfirmed, setFitmentConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName((v) => v || user.name);
      setCustomerEmail((v) => v || user.email);
      setCustomerPhone((v) => v || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    fetch('/api/shipping').then((r) => r.json()).then((d) => {
      setShippingMethods(d.methods ?? []);
      if (d.methods?.[0]) setShippingMethodId(d.methods[0].id);
    });
    fetch('/api/payments/methods').then((r) => r.json()).then((d) => {
      setProviders(d.providers ?? []);
      setBankInstructions(d.bankInstructions ?? '');
      if (d.providers?.some((p: PaymentProviderUI) => p.code === 'STRIPE')) setPaymentMethod('STRIPE');
      else if (d.providers?.[0]) setPaymentMethod(d.providers[0].code);
    });
  }, []);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    const res = await fetch(
      `/api/cart/coupon?code=${encodeURIComponent(couponCode.trim())}&subtotal=${cartSubtotalUsd}`
    );
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Invalid coupon', 'error');
      setCouponDiscountUsd(0);
      setFreeShippingCoupon(false);
    } else {
      setCouponDiscountUsd(data.coupon.discountUsd ?? 0);
      setFreeShippingCoupon(data.coupon.discountType === 'FREE_SHIPPING');
      notify(`Coupon ${data.coupon.code} applied!`);
    }
  };

  const activeShipping = shippingMethods.find((m) => m.id === shippingMethodId);
  const shippingFeeUsd = activeShipping
    ? freeShippingCoupon || (activeShipping.freeShippingMin !== null && cartSubtotalUsd - couponDiscountUsd >= activeShipping.freeShippingMin)
      ? 0
      : activeShipping.baseFee
    : 0;
  const totalUsd = Math.max(0, cartSubtotalUsd - couponDiscountUsd) + shippingFeeUsd;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return notify('Your cart is empty', 'error');
    if (selectedVehicle && !fitmentConfirmed) {
      return notify('Please confirm vehicle fitment before placing your order.', 'error');
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          addressLine1,
          city,
          country,
          postalCode,
          notes,
          shippingMethodId,
          paymentMethod,
          couponCode: couponCode.trim() || undefined,
          currency: currency.code,
          selectedVehicleSnapshot: selectedVehicle ? { ...selectedVehicle } : null,
          items: cart.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            fitmentNote: i.fitmentNote,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Order failed', 'error');
      } else {
        clearCart();
        notify(`Order #${data.order.orderNumber} placed successfully!`);
        router.push(`/orders/track?orderNumber=${data.order.orderNumber}&new=1`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-extrabold">Secure Checkout</h1>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <Lock className="h-4 w-4" /> Server-Verified Order & Inventory
          </span>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-obsidian-800 dark:bg-obsidian-900">
            <p className="text-lg font-bold mb-4">Your cart is empty.</p>
            <Link href="/products" className="rounded-xl bg-electric px-5 py-2.5 text-sm font-bold text-white">
              Shop Accessories
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
              {/* Customer Details */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-obsidian-800 dark:bg-obsidian-900">
                <h2 className="text-lg font-extrabold">1. Contact & Delivery Address</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input required placeholder="Full Name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                  <input required type="email" placeholder="Email Address" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                  <input required placeholder="Phone Number (+...)" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                  <input required placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                  <input required placeholder="Street Address / Building" value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} className="sm:col-span-2 rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                  <input required placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                  <input placeholder="Postal Code (optional)" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                </div>
                <textarea rows={2} placeholder="Order or delivery notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
              </div>

              {/* Fitment Confirmation */}
              {selectedVehicle && (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                    <div className="space-y-2 text-sm">
                      <div className="font-extrabold">Vehicle Fitment Confirmation</div>
                      <p className="text-xs opacity-90">
                        Active vehicle: <strong>{selectedVehicle.label}</strong>. Always verify any part marked universal or unverified prior to installation.
                      </p>
                      <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                        <input type="checkbox" checked={fitmentConfirmed} onChange={(e) => setFitmentConfirmed(e.target.checked)} className="accent-emerald-500" />
                        I confirm my selected vehicle details above are accurate for this order.
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Shipping Method */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900">
                <h2 className="text-lg font-extrabold flex items-center gap-2"><Truck className="h-5 w-5 text-electric" /> 2. Delivery Method</h2>
                <div className="space-y-2.5">
                  {shippingMethods.map((sm) => (
                    <label
                      key={sm.id}
                      className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 cursor-pointer transition ${
                        shippingMethodId === sm.id ? 'border-electric bg-electric/5' : 'border-slate-200 dark:border-obsidian-700'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input type="radio" name="shipping" checked={shippingMethodId === sm.id} onChange={() => setShippingMethodId(sm.id)} className="mt-1 accent-electric" />
                        <div>
                          <div className="text-sm font-bold">{sm.name}</div>
                          <div className="text-xs text-slate-500">{sm.description} • {sm.estimatedDays}</div>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-electric">
                        {sm.baseFee === 0 ? 'FREE' : formatPrice(sm.baseFee)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900">
                <h2 className="text-lg font-extrabold flex items-center gap-2"><CreditCard className="h-5 w-5 text-electric" /> 3. Payment Method</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {providers.map((p) => (
                    <label
                      key={p.code}
                      className={`rounded-xl border p-3.5 cursor-pointer transition ${
                        paymentMethod === p.code ? 'border-electric bg-electric/5' : 'border-slate-200 dark:border-obsidian-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input type="radio" name="payment" checked={paymentMethod === p.code} onChange={() => setPaymentMethod(p.code)} className="accent-electric" />
                        <span className="text-sm font-bold">{p.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{p.description}</p>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] font-bold">
                        <span className="text-slate-400">{p.regions}</span>
                        <span className={p.configured ? 'text-emerald-500' : 'text-amber-500'}>
                          {p.configured ? 'Ready' : 'Sandbox / Manual'}
                        </span>
                      </div>
                    </label>
                  ))}
                </div>
                {paymentMethod === 'BANK_TRANSFER' && bankInstructions && (
                  <pre className="rounded-xl bg-slate-100 p-3 text-xs whitespace-pre-wrap dark:bg-obsidian-800">
                    {bankInstructions}
                  </pre>
                )}
              </div>
            </div>

            {/* Summary Column */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 sticky top-28 dark:border-obsidian-800 dark:bg-obsidian-900">
                <h2 className="text-lg font-extrabold">Order Summary</h2>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {cart.map((i) => (
                    <div key={i.productId} className="flex gap-3 text-sm">
                      <img src={i.image} alt="" className="h-14 w-14 rounded-lg object-cover bg-obsidian-800" />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold line-clamp-1">{i.name}</div>
                        <div className="text-xs text-slate-500">Qty: {i.quantity}</div>
                      </div>
                      <span className="font-bold">{formatPrice(i.unitPriceUsd * i.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-200 dark:border-obsidian-800">
                  <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Promo code" className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs font-mono uppercase dark:border-obsidian-700" />
                  <button type="button" onClick={applyCoupon} className="rounded-xl border border-electric px-3 py-2 text-xs font-bold text-electric inline-flex items-center gap-1">
                    <Tag className="h-3.5 w-3.5" /> Apply
                  </button>
                </div>

                <div className="space-y-2 text-sm border-t border-slate-200 dark:border-obsidian-800 pt-3">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(cartSubtotalUsd)}</span></div>
                  {couponDiscountUsd > 0 && (
                    <div className="flex justify-between text-emerald-500"><span>Discount</span><span>-{formatPrice(couponDiscountUsd)}</span></div>
                  )}
                  <div className="flex justify-between"><span>Shipping</span><span>{shippingFeeUsd === 0 ? 'FREE' : formatPrice(shippingFeeUsd)}</span></div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Locked Currency</span>
                    <span className="font-bold">{currency.code} (rate {currency.rateToUsd})</span>
                  </div>
                  <div className="flex justify-between text-xl font-extrabold pt-2 border-t border-slate-200 dark:border-obsidian-800">
                    <span>Total</span>
                    <span className="text-electric">{formatPrice(totalUsd)}</span>
                  </div>
                </div>

                <button
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-electric py-4 text-sm font-bold text-white shadow-glow hover:bg-electric-dark disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting ? 'Processing Order...' : 'Place Order Now'}
                </button>
                <p className="text-[11px] text-center text-slate-500">
                  Order notifies our Admin Web Dashboard and Telegram Store Control Bot instantaneously.
                </p>
              </div>
            </div>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-950" />}>
      <CheckoutInner />
    </Suspense>
  );
}
