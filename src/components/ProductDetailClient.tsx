'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Star,
  ShoppingCart,
  Heart,
  GitCompare,
  Share2,
  ShieldCheck,
  Truck,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Globe,
  Wrench,
  Car,
  Plus,
  Minus,
  MessageSquare,
} from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { ProductCard, type ProductCardData } from './ProductCard';
import { useStore } from './StoreProvider';

interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  sku: string;
  partNumber: string | null;
  oemNumber: string | null;
  manufacturer?: string;
  productType?: string;
  condition?: string;
  yearFrom?: number | null;
  yearTo?: number | null;
  documentUrl?: string | null;
  additionalNotes?: string | null;
  description: string;
  originalPrice: number;
  sellingPrice: number;
  discountPercent: number;
  stockQuantity: number;
  color: string | null;
  material: string | null;
  weightKg: number | null;
  dimensions: string | null;
  installationType: string | null;
  installationNotes: string | null;
  warrantyInfo: string | null;
  shippingInfo: string | null;
  videoUrl: string | null;
  isUniversalFit: boolean;
  averageRating: number;
  reviewCount: number;
  primaryImage: string;
  category: { id: string; name: string; slug: string };
  subcategory: { id: string; name: string; slug: string } | null;
  brand: { id: string; name: string; slug: string } | null;
  images: Array<{ id: string; url: string; altText: string | null }>;
  attributes: Array<{ id: string; name: string; value: string; groupName: string }>;
  fitments: Array<{
    id: string;
    fitmentNotes: string | null;
    position: string | null;
    verified: boolean;
    vehicleModel: {
      id: string;
      year: number;
      model: string;
      trim: string | null;
      engine: string | null;
      transmission: string | null;
      vehicle: { make: string };
    };
  }>;
  reviews: Array<{
    id: string;
    authorName: string;
    rating: number;
    title: string | null;
    comment: string;
    isVerified: boolean;
    createdAt: string;
  }>;
  questions: Array<{
    id: string;
    authorName: string;
    question: string;
    answer: string | null;
    answeredBy: string | null;
  }>;
  compatibilityStatus: 'COMPATIBLE' | 'UNIVERSAL' | 'INCOMPATIBLE' | 'UNKNOWN' | null;
  compatibilityNote: string | null;
  relatedProducts: ProductCardData[];
  frequentlyBoughtTogether: ProductCardData[];
}

export function ProductDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const {
    selectedVehicle,
    setVehicleModalOpen,
    addToCart,
    formatPrice,
    wishlistIds,
    toggleWishlist,
    compareIds,
    toggleCompare,
    markViewed,
    notify,
  } = useStore();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<'desc' | 'specs' | 'fitment' | 'reviews' | 'qa'>('desc');
  const [zoomed, setZoomed] = useState(false);

  // Review form
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');

  // Q&A form
  const [qName, setQName] = useState('');
  const [qText, setQText] = useState('');

  const loadProduct = () => {
    const qs = selectedVehicle?.id ? `?vehicleId=${selectedVehicle.id}` : '';
    setLoading(true);
    fetch(`/api/products/${slug}${qs}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.product) {
          setProduct(d.product);
          markViewed(d.product.id);
        } else setProduct(null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, selectedVehicle?.id]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 mx-auto max-w-7xl w-full px-4 py-12">
          <div className="h-96 rounded-2xl bg-slate-200 dark:bg-obsidian-800 animate-pulse" />
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
          <h1 className="text-2xl font-extrabold">Product Not Found</h1>
          <Link href="/products" className="mt-4 rounded-xl bg-electric px-5 py-2.5 text-sm font-bold text-white">
            Back to Catalog
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const inStock = product.stockQuantity > 0;
  const images = product.images.length > 0 ? product.images : [{ id: 'p', url: product.primaryImage, altText: product.name }];
  const saved = wishlistIds.includes(product.id);
  const compared = compareIds.includes(product.id);

  const handleAdd = (buyNow = false) => {
    addToCart(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        image: product.primaryImage,
        unitPriceUsd: product.sellingPrice,
        stockQuantity: product.stockQuantity,
        fitmentNote:
          product.compatibilityStatus === 'COMPATIBLE'
            ? `Fits ${selectedVehicle?.label}`
            : product.isUniversalFit
              ? 'Universal Fit'
              : undefined,
      },
      qty,
      !buyNow
    );
    if (buyNow) router.push('/checkout');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/products/${product.slug}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorName: revName || 'Customer', rating: revRating, title: revTitle, comment: revComment }),
    });
    if (res.ok) {
      notify('Thank you! Your review has been published.');
      setRevTitle('');
      setRevComment('');
      loadProduct();
    } else {
      const err = await res.json();
      notify(err.error || 'Could not submit review', 'error');
    }
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/products/${product.slug}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ authorName: qName || 'Driver', question: qText }),
    });
    if (res.ok) {
      notify('Question submitted! Our fitment team & Telegram desk were notified.');
      setQText('');
      loadProduct();
    } else {
      const err = await res.json();
      notify(err.error || 'Could not submit question', 'error');
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(window.location.href);
      notify('Product link copied to clipboard!', 'info');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8">
        {/* Breadcrumb */}
        <nav className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 mb-6">
          <Link href="/" className="hover:text-electric">Home</Link>
          <span>/</span>
          <Link href={`/categories/${product.category.slug}`} className="hover:text-electric">
            {product.category.name}
          </Link>
          {product.subcategory && (
            <>
              <span>/</span>
              <Link href={`/products?category=${product.subcategory.slug}`} className="hover:text-electric">
                {product.subcategory.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-obsidian-950 dark:text-white font-semibold truncate">{product.name}</span>
        </nav>

        {/* Top 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div
              onClick={() => setZoomed((z) => !z)}
              className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-obsidian-900 cursor-zoom-in dark:border-obsidian-700"
            >
              <img
                src={images[activeImg]?.url ?? product.primaryImage}
                alt={product.name}
                className={`h-full w-full object-cover transition-transform duration-300 ${
                  zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
                }`}
              />
              {product.discountPercent > 0 && (
                <span className="absolute top-4 left-4 rounded-xl bg-electric px-3 py-1 text-xs font-extrabold text-white shadow">
                  Save {product.discountPercent}%
                </span>
              )}
            </div>
            <div className="flex gap-2.5 overflow-x-auto">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => { setActiveImg(i); setZoomed(false); }}
                  className={`h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    activeImg === i ? 'border-electric' : 'border-slate-200 dark:border-obsidian-700'
                  }`}
                >
                  <img src={img.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Info & Purchase Panel */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider mb-2">
                {product.manufacturer && (
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white ${product.manufacturer === 'BYD' ? 'bg-seli-blue' : 'bg-seli-red'}`}>
                    {product.manufacturer}
                  </span>
                )}
                {product.productType && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-obsidian-950 dark:bg-obsidian-800 dark:text-white">
                    {product.productType}
                  </span>
                )}
                {product.condition && (
                  <span className="rounded-md border border-slate-300 px-2 py-0.5 text-[10px] font-bold dark:border-obsidian-700">
                    {product.condition}
                  </span>
                )}
                <span className="text-seli-blue">{product.brand?.name ?? 'SELI'}</span>
                <span className="text-slate-400 font-mono">SKU: {product.sku}</span>
              </div>
              {(product.oemNumber || product.partNumber) && (
                <div className="text-xs font-mono text-slate-500 mb-1.5">
                  {product.partNumber && <span className="mr-3">Part #: <strong>{product.partNumber}</strong></span>}
                  {product.oemNumber && <span>OEM #: <strong>{product.oemNumber}</strong></span>}
                  {(product.yearFrom || product.yearTo) && (
                    <span className="ml-3">Years: <strong>{product.yearFrom ?? ''}{product.yearTo ? `–${product.yearTo}` : ''}</strong></span>
                  )}
                </div>
              )}
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                {product.name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs">
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${i < Math.round(product.averageRating) ? 'fill-current' : 'opacity-30'}`}
                    />
                  ))}
                  <span className="ml-1 font-bold text-obsidian-950 dark:text-white">
                    {product.averageRating.toFixed(1)}
                  </span>
                </div>
                <span className="text-slate-500">({product.reviewCount} reviews)</span>
                {product.partNumber && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono dark:bg-obsidian-800">
                    Part #: {product.partNumber}
                  </span>
                )}
                {product.oemNumber && (
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono dark:bg-obsidian-800">
                    OEM: {product.oemNumber}
                  </span>
                )}
              </div>
            </div>

            {/* Pricing */}
            <div className="flex items-baseline gap-3 rounded-2xl bg-slate-50 p-4 border border-slate-200 dark:bg-obsidian-900 dark:border-obsidian-700">
              <span className="text-3xl font-extrabold text-obsidian-950 dark:text-white">
                {formatPrice(product.sellingPrice)}
              </span>
              {product.discountPercent > 0 && (
                <>
                  <span className="text-lg text-slate-400 line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    Save {formatPrice(product.originalPrice - product.sellingPrice)}
                  </span>
                </>
              )}
              <span
                className={`ml-auto text-xs font-bold px-2.5 py-1 rounded-full ${
                  inStock
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                }`}
              >
                {inStock ? `${product.stockQuantity} in stock` : 'Out of Stock'}
              </span>
            </div>

            {/* Vehicle Compatibility Status Banner */}
            <div
              className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                product.compatibilityStatus === 'COMPATIBLE'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : product.compatibilityStatus === 'INCOMPATIBLE'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                    : product.isUniversalFit
                      ? 'border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-200'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {product.compatibilityStatus === 'COMPATIBLE' ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : product.compatibilityStatus === 'INCOMPATIBLE' ? (
                  <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                ) : product.isUniversalFit ? (
                  <Globe className="h-5 w-5 text-sky-500 shrink-0 mt-0.5" />
                ) : (
                  <HelpCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div className="text-xs leading-relaxed">
                  <div className="font-extrabold text-sm">
                    {product.compatibilityStatus === 'COMPATIBLE'
                      ? `Verified Fit for your ${selectedVehicle?.year} ${selectedVehicle?.make} ${selectedVehicle?.model}`
                      : product.compatibilityStatus === 'INCOMPATIBLE'
                        ? `Not Listed as Compatible with your ${selectedVehicle?.year} ${selectedVehicle?.make} ${selectedVehicle?.model}`
                        : product.isUniversalFit
                          ? 'Universal Fit — Most Vehicles'
                          : 'Check Exact Vehicle Fitment'}
                  </div>
                  <p className="mt-0.5 opacity-90">
                    {product.compatibilityNote ??
                      'Select your vehicle to confirm exact trim, engine, and mounting compatibility before ordering.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setVehicleModalOpen(true)}
                className="shrink-0 rounded-lg bg-white/80 dark:bg-black/30 px-3 py-1.5 text-xs font-bold hover:bg-white dark:hover:bg-black/50 inline-flex items-center gap-1"
              >
                <Car className="h-3.5 w-3.5" /> {selectedVehicle ? 'Switch' : 'Select'}
              </button>
            </div>

            {/* Qty + Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-xl border border-slate-300 dark:border-obsidian-700">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-3 hover:text-electric"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="px-4 text-sm font-bold">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(product.stockQuantity || 1, q + 1))}
                  className="p-3 hover:text-electric"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                disabled={!inStock}
                onClick={() => handleAdd(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-electric px-6 py-3.5 text-sm font-bold text-white shadow-glow hover:bg-electric-dark disabled:opacity-40"
              >
                <ShoppingCart className="h-4 w-4" /> Add to Cart
              </button>
              <button
                disabled={!inStock}
                onClick={() => handleAdd(true)}
                className="inline-flex items-center justify-center rounded-xl bg-obsidian-950 px-5 py-3.5 text-sm font-bold text-white hover:bg-obsidian-800 dark:bg-white dark:text-obsidian-950 dark:hover:bg-slate-200 disabled:opacity-40"
              >
                Buy Now
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <button
                onClick={() => toggleWishlist(product.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 ${
                  saved ? 'border-rose-500 text-rose-500 bg-rose-500/10' : 'border-slate-200 dark:border-obsidian-700'
                }`}
              >
                <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} /> {saved ? 'Wishlisted' : 'Wishlist'}
              </button>
              <button
                onClick={() => toggleCompare(product.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 ${
                  compared ? 'border-electric text-electric bg-electric/10' : 'border-slate-200 dark:border-obsidian-700'
                }`}
              >
                <GitCompare className="h-4 w-4" /> Compare
              </button>
              <button
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 dark:border-obsidian-700"
              >
                <Share2 className="h-4 w-4" /> Share
              </button>
              <Link
                href={`/quotations?manufacturer=${product.manufacturer === 'BYD' ? 'BYD' : 'SUZUKI'}&part=${encodeURIComponent(product.name)}&partNumber=${encodeURIComponent(product.oemNumber || product.partNumber || product.sku)}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-seli-red/40 bg-seli-red/10 px-3 py-2 text-seli-red hover:bg-seli-red hover:text-white transition"
              >
                Request Quote
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 dark:border-obsidian-700 hover:border-seli-blue"
              >
                Contact Seller
              </Link>
              <Link
                href="/support"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 dark:border-obsidian-700 hover:border-seli-blue"
              >
                <MessageSquare className="h-4 w-4" /> Ask Compatibility
              </Link>
              {product.documentUrl && (
                <a
                  href={product.documentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-seli-blue/40 bg-seli-blue/10 px-3 py-2 text-seli-blue"
                >
                  PDF Spec Sheet
                </a>
              )}
            </div>

            {/* Key Guarantees */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
              <div className="rounded-xl border border-slate-200 p-3 dark:border-obsidian-800 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-electric shrink-0" />
                <span>{product.warrantyInfo || '1-Year Warranty'}</span>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 dark:border-obsidian-800 flex items-center gap-2">
                <Truck className="h-4 w-4 text-electric shrink-0" />
                <span>Ships in 24 Hours</span>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 dark:border-obsidian-800 flex items-center gap-2">
                <Wrench className="h-4 w-4 text-electric shrink-0" />
                <span>{(product.installationType || 'Standard').replace('_', ' ')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-12">
          <div className="flex gap-2 border-b border-slate-200 dark:border-obsidian-800 overflow-x-auto no-scrollbar">
            {[
              { id: 'desc', label: 'Description & Install' },
              { id: 'specs', label: 'Technical Specs' },
              { id: 'fitment', label: `Compatible Vehicles (${product.fitments.length})` },
              { id: 'reviews', label: `Reviews (${product.reviews.length})` },
              { id: 'qa', label: `Q&A (${product.questions.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`shrink-0 px-4 py-3 text-sm font-bold border-b-2 transition ${
                  tab === t.id
                    ? 'border-electric text-electric'
                    : 'border-transparent text-slate-500 hover:text-obsidian-950 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="py-6">
            {tab === 'desc' && (
              <div className="max-w-3xl space-y-4 text-sm leading-relaxed text-slate-700 dark:text-silver">
                <p>{product.description}</p>
                {product.installationNotes && (
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 dark:bg-obsidian-900 dark:border-obsidian-700">
                    <h3 className="font-bold text-obsidian-950 dark:text-white mb-1">Installation Notes</h3>
                    <p>{product.installationNotes}</p>
                  </div>
                )}
                {product.shippingInfo && (
                  <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 dark:bg-obsidian-900 dark:border-obsidian-700">
                    <h3 className="font-bold text-obsidian-950 dark:text-white mb-1">Shipping & Warranty</h3>
                    <p>{product.shippingInfo}</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'specs' && (
              <div className="max-w-3xl overflow-hidden rounded-2xl border border-slate-200 dark:border-obsidian-700">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-slate-200 dark:divide-obsidian-800">
                    {product.material && (
                      <tr><td className="px-4 py-3 font-semibold text-slate-500 bg-slate-50 dark:bg-obsidian-900 w-44">Material</td><td className="px-4 py-3">{product.material}</td></tr>
                    )}
                    {product.color && (
                      <tr><td className="px-4 py-3 font-semibold text-slate-500 bg-slate-50 dark:bg-obsidian-900">Color / Finish</td><td className="px-4 py-3">{product.color}</td></tr>
                    )}
                    {product.dimensions && (
                      <tr><td className="px-4 py-3 font-semibold text-slate-500 bg-slate-50 dark:bg-obsidian-900">Dimensions</td><td className="px-4 py-3">{product.dimensions}</td></tr>
                    )}
                    {product.weightKg && (
                      <tr><td className="px-4 py-3 font-semibold text-slate-500 bg-slate-50 dark:bg-obsidian-900">Weight</td><td className="px-4 py-3">{product.weightKg} kg</td></tr>
                    )}
                    {product.attributes.map((a) => (
                      <tr key={a.id}>
                        <td className="px-4 py-3 font-semibold text-slate-500 bg-slate-50 dark:bg-obsidian-900">{a.name}</td>
                        <td className="px-4 py-3">{a.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'fitment' && (
              <div className="space-y-3">
                {product.isUniversalFit ? (
                  <p className="text-sm text-sky-600 dark:text-sky-400 font-semibold">
                    This is a universal-fit accessory compatible with most cars, SUVs, and trucks. Check product dimensions prior to mounting.
                  </p>
                ) : product.fitments.length === 0 ? (
                  <p className="text-sm text-amber-600 dark:text-amber-400">
                    Vehicle-specific compatibility records are pending verification. Contact support with your VIN before ordering.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {product.fitments.map((f) => (
                      <div key={f.id} className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-sm">
                        <div className="font-bold">
                          {f.vehicleModel.year} {f.vehicleModel.vehicle.make} {f.vehicleModel.model}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-silver-muted">
                          {[f.vehicleModel.trim, f.vehicleModel.engine, f.vehicleModel.transmission].filter(Boolean).join(' • ')}
                        </div>
                        {f.fitmentNotes && <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">{f.fitmentNotes}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'reviews' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-4">
                  {product.reviews.map((r) => (
                    <div key={r.id} className="rounded-xl border border-slate-200 p-4 dark:border-obsidian-700">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-amber-400">
                          {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}
                        </div>
                        <span className="text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</span>
                      </div>
                      {r.title && <h4 className="font-bold text-sm mt-1.5">{r.title}</h4>}
                      <p className="text-sm text-slate-600 dark:text-silver mt-1">{r.comment}</p>
                      <p className="text-xs font-semibold text-slate-500 mt-2">
                        — {r.authorName} {r.isVerified && <span className="text-emerald-500 ml-1">✓ Verified</span>}
                      </p>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSubmitReview} className="lg:col-span-5 rounded-2xl border border-slate-200 p-5 space-y-3 h-fit dark:border-obsidian-700">
                  <h3 className="font-bold">Write a Review</h3>
                  <input required placeholder="Your name" value={revName} onChange={(e) => setRevName(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-obsidian-700" />
                  <select value={revRating} onChange={(e) => setRevRating(Number(e.target.value))} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-obsidian-700 dark:bg-obsidian-900">
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                  <input placeholder="Headline (optional)" value={revTitle} onChange={(e) => setRevTitle(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-obsidian-700" />
                  <textarea required rows={3} placeholder="Share your fitment and installation experience..." value={revComment} onChange={(e) => setRevComment(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-obsidian-700" />
                  <button className="w-full rounded-xl bg-electric py-2.5 text-sm font-bold text-white">Submit Review</button>
                </form>
              </div>
            )}

            {tab === 'qa' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-4">
                  {product.questions.map((q) => (
                    <div key={q.id} className="rounded-xl border border-slate-200 p-4 dark:border-obsidian-700">
                      <div className="text-sm font-bold">Q: {q.question}</div>
                      <div className="text-xs text-slate-400 mt-0.5">Asked by {q.authorName}</div>
                      {q.answer ? (
                        <div className="mt-2.5 rounded-lg bg-electric/10 p-3 text-sm text-obsidian-950 dark:text-slate-100">
                          <strong>A:</strong> {q.answer}
                          <div className="text-[11px] text-electric mt-1">— {q.answeredBy}</div>
                        </div>
                      ) : (
                        <div className="mt-2 text-xs text-amber-500">Awaiting specialist response.</div>
                      )}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSubmitQuestion} className="lg:col-span-5 rounded-2xl border border-slate-200 p-5 space-y-3 h-fit dark:border-obsidian-700">
                  <h3 className="font-bold">Ask a Question About This Part</h3>
                  <input required placeholder="Your name" value={qName} onChange={(e) => setQName(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-obsidian-700" />
                  <textarea required rows={3} placeholder="Ask about fitment, wiring, warranty, or shipping..." value={qText} onChange={(e) => setQText(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-obsidian-700" />
                  <button className="w-full rounded-xl bg-electric py-2.5 text-sm font-bold text-white">Post Question</button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Frequently Bought Together */}
        {product.frequentlyBoughtTogether.length > 0 && (
          <section className="mt-12 pt-8 border-t border-slate-200 dark:border-obsidian-800">
            <h2 className="text-2xl font-extrabold mb-5">Frequently Bought Together</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {product.frequentlyBoughtTogether.map((rp) => (
                <ProductCard key={rp.id} product={rp} />
              ))}
            </div>
          </section>
        )}

        {/* Related Products */}
        {product.relatedProducts.length > 0 && (
          <section className="mt-12 pt-8 border-t border-slate-200 dark:border-obsidian-800">
            <h2 className="text-2xl font-extrabold mb-5">Related Products</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {product.relatedProducts.map((rp) => (
                <ProductCard key={rp.id} product={rp} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
