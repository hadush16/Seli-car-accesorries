'use client';

import React from 'react';
import Link from 'next/link';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, ShieldCheck } from 'lucide-react';
import { useStore } from './StoreProvider';

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotalUsd,
    updateCartQty,
    removeFromCart,
    formatPrice,
    selectedVehicle,
  } = useStore();

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-[85] flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:bg-obsidian-900 animate-slide-in-right">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-obsidian-700">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-electric" />
            <h2 className="text-lg font-bold">Shopping Cart</h2>
            <span className="rounded-full bg-electric/15 px-2 py-0.5 text-xs font-bold text-electric">
              {cart.reduce((s, i) => s + i.quantity, 0)}
            </span>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-obsidian-800"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {selectedVehicle && (
          <div className="flex items-center gap-2 bg-emerald-500/10 border-b border-emerald-500/20 px-5 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="truncate">Selected: {selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <ShoppingBag className="h-12 w-12 text-slate-300 dark:text-obsidian-700 mb-3" />
              <p className="text-base font-semibold text-slate-600 dark:text-slate-300">
                Your cart is empty
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-5">
                Explore precision parts engineered for your vehicle.
              </p>
              <Link
                href="/products"
                onClick={() => setCartOpen(false)}
                className="rounded-xl bg-electric px-5 py-2.5 text-sm font-semibold text-white hover:bg-electric-dark"
              >
                Browse Catalog
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="flex gap-3.5 rounded-xl border border-slate-200 p-3 dark:border-obsidian-700"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-20 w-20 rounded-lg object-cover bg-obsidian-800 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={() => setCartOpen(false)}
                    className="text-sm font-semibold leading-snug line-clamp-2 hover:text-electric"
                  >
                    {item.name}
                  </Link>
                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{item.sku}</p>
                  <div className="flex items-center justify-between mt-2.5">
                    <div className="flex items-center rounded-lg border border-slate-200 dark:border-obsidian-700">
                      <button
                        onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                        className="p-1.5 hover:text-electric"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                        className="p-1.5 hover:text-electric"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-electric">
                        {formatPrice(item.unitPriceUsd * item.quantity)}
                      </span>
                      <button
                        onClick={() => removeFromCart(item.productId)}
                        className="text-slate-400 hover:text-rose-500"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-slate-200 p-5 space-y-3 bg-slate-50 dark:border-obsidian-700 dark:bg-obsidian-950">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500 dark:text-silver-muted">Subtotal</span>
              <span className="text-lg font-extrabold">{formatPrice(cartSubtotalUsd)}</span>
            </div>
            <p className="text-xs text-slate-500">
              Shipping, taxes, and coupons calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/cart"
                onClick={() => setCartOpen(false)}
                className="flex items-center justify-center rounded-xl border border-slate-300 py-3 text-sm font-semibold hover:bg-slate-100 dark:border-obsidian-700 dark:hover:bg-obsidian-800"
              >
                View Cart
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-electric py-3 text-sm font-bold text-white shadow-glow hover:bg-electric-dark"
              >
                Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
