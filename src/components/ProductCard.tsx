'use client';

import React from 'react';
import Link from 'next/link';
import { Star, ShoppingCart, Heart, GitCompare, CheckCircle2, AlertTriangle, HelpCircle, Globe } from 'lucide-react';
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
  const { addToCart, formatPrice, wishlistIds, toggleWishlist, compareIds, toggleCompare, selectedVehicle } =
    useStore();

  const saved = wishlistIds.includes(product.id);
  const compared = compareIds.includes(product.id);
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
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3 w-3" /> Fits {selectedVehicle?.model}
        </span>
      );
    }
    if (product.compatibility === 'INCOMPATIBLE') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
          <AlertTriangle className="h-3 w-3" /> Not Matched
        </span>
      );
    }
    if (product.isUniversalFit || product.compatibility === 'UNIVERSAL') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 border border-blue-500/30 px-2 py-0.5 text-[10px] font-bold text-seli-blue">
          <Globe className="h-3 w-3" /> Universal
        </span>
      );
    }
    if (selectedVehicle && product.compatibility === 'UNKNOWN') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
          <HelpCircle className="h-3 w-3" /> Verify Fit
        </span>
      );
    }
    return null;
  };

  return (
    <div className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:border-seli-blue/50 dark:border-obsidian-700 dark:bg-obsidian-900">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-obsidian-800">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={product.primaryImage}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          {product.manufacturer && (
            <span
              className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white shadow ${
                isByd ? 'bg-seli-blue' : product.manufacturer === 'SUZUKI' ? 'bg-seli-red' : 'bg-obsidian-950'
              }`}
            >
              {product.manufacturer === 'BOTH' ? 'SZ/BYD' : product.manufacturer}
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-md bg-obsidian-950 px-2 py-0.5 text-[10px] font-extrabold text-white">
              -{discount}%
            </span>
          )}
          {product.productType && (
            <span className="rounded-md bg-white/90 px-1.5 py-0.5 text-[9px] font-extrabold text-obsidian-950">
              {product.productType}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            onClick={() => toggleWishlist(product.id)}
            aria-label="Toggle wishlist"
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
              saved ? 'bg-seli-red text-white' : 'bg-black/50 text-white hover:bg-seli-red'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
          </button>
          <button
            onClick={() => toggleCompare(product.id)}
            aria-label="Toggle compare"
            className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
              compared ? 'bg-seli-blue text-white' : 'bg-black/50 text-white hover:bg-seli-blue'
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" />
          </button>
        </div>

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
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
            {product.brand?.name ?? product.category?.name ?? 'SELI'}
          </span>
          {compatBadge()}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="text-sm font-bold leading-snug text-obsidian-950 line-clamp-2 hover:text-seli-blue dark:text-white min-h-[2.4rem]"
        >
          {product.name}
        </Link>

        {(product.oemNumber || product.partNumber) && (
          <div className="mt-1 text-[10px] font-mono text-slate-500 truncate">
            OEM: {product.oemNumber || product.partNumber}
          </div>
        )}

        <div className="flex items-center gap-1.5 mt-1.5">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="text-xs font-semibold">{product.averageRating.toFixed(1)}</span>
          <span className="text-[11px] text-slate-400">({product.reviewCount})</span>
          <span className="ml-auto text-[10px] font-mono text-slate-400">{product.sku}</span>
        </div>

        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          <div>
            <div className="text-lg font-extrabold text-obsidian-950 dark:text-white">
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-seli-blue-dark disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="h-3.5 w-3.5" /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
