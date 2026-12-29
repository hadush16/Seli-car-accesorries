'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingCart, Heart, CheckCircle2, AlertTriangle, Globe } from 'lucide-react';
import { useStore } from './StoreProvider';

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  sku: string;
  partNumber?: string | null;
  oemNumber?: string | null;
  manufacturer?: string;
  productType?: string;
  condition?: string;
  originalPrice: number;
  sellingPrice: number;
  discountPercent?: number;
  averageRating: number;
  reviewCount: number;
  stockQuantity: number;
  primaryImage: string;
  isUniversalFit?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  compatibility?: 'COMPATIBLE' | 'UNIVERSAL' | 'INCOMPATIBLE' | 'UNKNOWN';
  brand?: { name: string } | null;
  category?: { name: string; slug: string } | null;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { addToCart, formatPrice, wishlistIds, toggleWishlist, selectedVehicle } = useStore();

  const saved = wishlistIds.includes(product.id);
  const discount =
    product.discountPercent ??
    (product.originalPrice > product.sellingPrice
      ? Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)
      : 0);

  const inStock = product.stockQuantity > 0;
  const isByd = product.manufacturer === 'BYD';

  const compatBadge = () => {
    if (product.compatibility === 'COMPATIBLE') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-400">
          <CheckCircle2 className="h-3 w-3" /> Fits {selectedVehicle?.model}
        </span>
      );
    }
    if (product.compatibility === 'INCOMPATIBLE') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-500/15 dark:border-rose-500/30 dark:text-rose-400">
          <AlertTriangle className="h-3 w-3" /> Not Matched
        </span>
      );
    }
    if (product.isUniversalFit || product.compatibility === 'UNIVERSAL') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-seli-blue dark:bg-seli-blue/15 dark:border-seli-blue/30">
          <Globe className="h-3 w-3" /> Universal
        </span>
      );
    }
    return null;
  };

  return (
    <div className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden transition hover:shadow-lg hover:border-seli-blue/60 dark:border-obsidian-800 dark:bg-obsidian-900">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-obsidian-800">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={product.primaryImage}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          {product.manufacturer && (
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white ${
                isByd ? 'bg-seli-blue' : product.manufacturer === 'SUZUKI' ? 'bg-seli-red' : 'bg-obsidian-950'
              }`}
            >
              {product.manufacturer === 'BOTH' ? 'SZ / BYD' : product.manufacturer}
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-md bg-obsidian-950 px-2 py-0.5 text-[10px] font-extrabold text-white">
              -{discount}%
            </span>
          )}
        </div>

        <button
          onClick={() => toggleWishlist(product.id)}
          aria-label="Toggle wishlist"
          className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full transition ${
            saved ? 'bg-seli-red text-white' : 'bg-white/90 text-slate-700 hover:bg-seli-red hover:text-white'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
        </button>

        {!inStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
            <span className="rounded-full bg-seli-red px-3 py-1 text-[11px] font-bold text-white uppercase">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 truncate">
            {product.productType || product.brand?.name || 'SELI'}
          </span>
          {compatBadge()}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="text-sm font-extrabold leading-snug text-obsidian-950 line-clamp-2 hover:text-seli-blue dark:text-white min-h-[2.45rem]"
        >
          {product.name}
        </Link>

        {(product.oemNumber || product.partNumber) && (
          <div className="mt-1 text-[11px] font-mono text-slate-500 truncate">
            OEM: {product.oemNumber || product.partNumber}
          </div>
        )}

        <div className="mt-auto pt-3 flex items-end justify-between gap-2 border-t border-slate-100 dark:border-obsidian-800">
          <div>
            <div className="text-lg font-black text-obsidian-950 dark:text-white">
              {formatPrice(product.sellingPrice)}
            </div>
            {discount > 0 && (
              <div className="text-xs text-slate-400 line-through">
                {formatPrice(product.originalPrice)}
              </div>
            )}
          </div>
          <button
            disabled={!inStock}
            onClick={() =>
              addToCart({
                productId: product.id,
                slug: product.slug,
                name: product.name,
                sku: product.sku,
                image: product.primaryImage,
                unitPriceUsd: product.sellingPrice,
                stockQuantity: product.stockQuantity,
                fitmentNote:
                  product.compatibility === 'COMPATIBLE'
                    ? `Fits ${selectedVehicle?.label}`
                    : product.isUniversalFit
                      ? 'Universal Fit'
                      : undefined,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-3.5 py-2 text-xs font-bold text-white transition hover:bg-seli-blue-dark disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
