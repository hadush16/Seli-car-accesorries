'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { SlidersHorizontal, Car, CheckCircle2, X, Search } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { ProductCard, type ProductCardData } from './ProductCard';
import { useStore } from './StoreProvider';
import { INSTALLATION_TYPES, PRODUCT_CONDITIONS, PRODUCT_TYPES } from '@/lib/constants';

export function CatalogClient({ fixedCategorySlug, categoryTitle, categoryDescription }: {
  fixedCategorySlug?: string;
  categoryTitle?: string;
  categoryDescription?: string;
}) {
  const sp = useSearchParams();
  const router = useRouter();
  const { selectedVehicle, setVehicleModalOpen } = useStore();

  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string; children: Array<{ id: string; name: string; slug: string }> }>>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [q, setQ] = useState(sp.get('q') ?? '');
  const [manufacturer, setManufacturer] = useState(sp.get('manufacturer') ?? '');
  const [productType, setProductType] = useState(sp.get('productType') ?? '');
  const [oem, setOem] = useState(sp.get('oem') ?? '');
  const [year, setYear] = useState(sp.get('year') ?? '');
  const [category, setCategory] = useState(fixedCategorySlug ?? sp.get('category') ?? '');
  const [brand, setBrand] = useState(sp.get('brand') ?? '');
  const [sort, setSort] = useState(sp.get('sort') ?? 'featured');
  const [onlyCompatible, setOnlyCompatible] = useState(sp.get('onlyCompatible') === 'true');
  const [minPrice, setMinPrice] = useState(sp.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(sp.get('maxPrice') ?? '');
  const [inStock, setInStock] = useState(sp.get('inStock') === 'true');
  const [onSale, setOnSale] = useState(sp.get('onSale') === 'true');
  const [minRating, setMinRating] = useState(sp.get('minRating') ?? '');
  const [condition, setCondition] = useState(sp.get('condition') ?? '');
  const [material, setMaterial] = useState(sp.get('material') ?? '');
  const [color, setColor] = useState(sp.get('color') ?? '');
  const [installationType, setInstallationType] = useState(sp.get('installationType') ?? '');
  const [page, setPage] = useState(Number(sp.get('page') ?? 1));

  useEffect(() => {
    fetch('/api/categories').then((r) => r.json()).then((d) => setCategories(d.categories ?? []));
    fetch('/api/brands').then((r) => r.json()).then((d) => setBrands(d.brands ?? []));
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (manufacturer) params.set('manufacturer', manufacturer);
    if (productType) params.set('productType', productType);
    if (oem) params.set('oem', oem);
    if (year) params.set('year', year);
    if (category) params.set('category', category);
    if (brand) params.set('brand', brand);
    if (selectedVehicle?.id) params.set('vehicleId', selectedVehicle.id);
    if (onlyCompatible && selectedVehicle?.id) params.set('onlyCompatible', 'true');
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (inStock) params.set('inStock', 'true');
    if (onSale) params.set('onSale', 'true');
    if (minRating) params.set('minRating', minRating);
    if (condition) params.set('condition', condition);
    if (material) params.set('material', material);
    if (color) params.set('color', color);
    if (installationType) params.set('installationType', installationType);
    if (sort) params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '12');

    const res = await fetch(`/api/products?${params.toString()}`, { cache: 'no-store' });
    const data = await res.json();
    setProducts(data.items ?? []);
    setTotal(data.total ?? 0);
    setTotalPages(data.totalPages ?? 1);
    setLoading(false);
  }, [
    q, manufacturer, productType, oem, year, category, brand, selectedVehicle, onlyCompatible, minPrice, maxPrice,
    inStock, onSale, minRating, condition, material, color, installationType, sort, page,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const resetAll = () => {
    setQ('');
    setManufacturer('');
    setProductType('');
    setOem('');
    setYear('');
    if (!fixedCategorySlug) setCategory('');
    setBrand('');
    setOnlyCompatible(false);
    setMinPrice('');
    setMaxPrice('');
    setInStock(false);
    setOnSale(false);
    setMinRating('');
    setCondition('');
    setMaterial('');
    setColor('');
    setInstallationType('');
    setPage(1);
    if (!fixedCategorySlug) router.push('/products');
  };

  const activeCategoryObj = categories.find((c) => c.slug === (fixedCategorySlug ?? category));

  const filterPanel = (
    <div className="space-y-5 text-sm">
      {/* Vehicle filter */}
      <div className="rounded-xl border border-slate-200 p-3.5 dark:border-obsidian-700">
        <div className="flex items-center justify-between mb-2">
          <span className="font-bold text-xs uppercase tracking-wider text-slate-500">
            Vehicle Fitment
          </span>
          <Car className="h-4 w-4 text-electric" />
        </div>
        {selectedVehicle ? (
          <div className="space-y-2">
            <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={onlyCompatible}
                onChange={(e) => {
                  setOnlyCompatible(e.target.checked);
                  setPage(1);
                }}
                className="accent-electric rounded"
              />
              Show compatible parts only
            </label>
            <button
              onClick={() => setVehicleModalOpen(true)}
              className="text-xs font-semibold text-electric hover:underline"
            >
              Change vehicle
            </button>
          </div>
        ) : (
          <button
            onClick={() => setVehicleModalOpen(true)}
            className="w-full rounded-lg bg-electric/10 py-2 text-xs font-bold text-electric hover:bg-electric hover:text-white transition"
          >
            Select Vehicle
          </button>
        )}
      </div>

      {/* Keyword */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Search Keywords / SKU
        </label>
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="Name, SKU, OEM #..."
          className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-obsidian-700"
        />
      </div>

      {/* Manufacturer */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Manufacturer
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {['', 'SUZUKI', 'BYD'].map((m) => (
            <button
              key={m || 'ALL'}
              type="button"
              onClick={() => { setManufacturer(m); setPage(1); }}
              className={`rounded-lg py-1.5 text-[11px] font-bold border transition ${
                manufacturer === m
                  ? m === 'SUZUKI'
                    ? 'bg-seli-red border-seli-red text-white'
                    : m === 'BYD'
                      ? 'bg-seli-blue border-seli-blue text-white'
                      : 'bg-obsidian-950 border-obsidian-950 text-white dark:bg-white dark:text-obsidian-950'
                  : 'border-slate-300 dark:border-obsidian-700'
              }`}
            >
              {m || 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Product Type */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Part Grade / Type
        </label>
        <select
          value={productType}
          onChange={(e) => { setProductType(e.target.value); setPage(1); }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900"
        >
          <option value="">All Grades (Genuine / OEM / Aftermarket)</option>
          {PRODUCT_TYPES.map((pt) => (
            <option key={pt.value} value={pt.value}>{pt.label}</option>
          ))}
        </select>
      </div>

      {/* OEM / Year */}
      <div className="grid grid-cols-2 gap-2">
        <input
          value={oem}
          onChange={(e) => { setOem(e.target.value); setPage(1); }}
          placeholder="OEM / Part #"
          className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-2 text-xs font-mono dark:border-obsidian-700"
        />
        <input
          value={year}
          type="number"
          onChange={(e) => { setYear(e.target.value); setPage(1); }}
          placeholder="Year"
          className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-2 text-xs dark:border-obsidian-700"
        />
      </div>

      {/* Category */}
      {!fixedCategorySlug && (
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Brand */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Brand
        </label>
        <select
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900"
        >
          <option value="">All Brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.slug}>{b.name}</option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Price Range (USD)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min $"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-1.5 text-xs dark:border-obsidian-700"
          />
          <input
            type="number"
            placeholder="Max $"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-1.5 text-xs dark:border-obsidian-700"
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2 text-xs">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={inStock} onChange={(e) => { setInStock(e.target.checked); setPage(1); }} className="accent-electric" />
          In stock only
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={onSale} onChange={(e) => { setOnSale(e.target.checked); setPage(1); }} className="accent-electric" />
          On sale / discounted
        </label>
      </div>

      {/* Rating */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Minimum Rating
        </label>
        <select
          value={minRating}
          onChange={(e) => {
            setMinRating(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900"
        >
          <option value="">Any Rating</option>
          <option value="4.5">4.5★ & up</option>
          <option value="4">4.0★ & up</option>
          <option value="3">3.0★ & up</option>
        </select>
      </div>

      {/* Condition */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Condition
        </label>
        <select
          value={condition}
          onChange={(e) => {
            setCondition(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900"
        >
          <option value="">Any Condition</option>
          {PRODUCT_CONDITIONS.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {/* Installation Type */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Installation Type
        </label>
        <select
          value={installationType}
          onChange={(e) => {
            setInstallationType(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-obsidian-700 dark:bg-obsidian-900"
        >
          <option value="">Any Installation</option>
          {INSTALLATION_TYPES.map((i) => (
            <option key={i.value} value={i.value}>{i.label}</option>
          ))}
        </select>
      </div>

      {/* Color & Material */}
      <div className="grid grid-cols-2 gap-2">
        <input
          placeholder="Color..."
          value={color}
          onChange={(e) => { setColor(e.target.value); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-1.5 text-xs dark:border-obsidian-700"
        />
        <input
          placeholder="Material..."
          value={material}
          onChange={(e) => { setMaterial(e.target.value); setPage(1); }}
          className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-1.5 text-xs dark:border-obsidian-700"
        />
      </div>

      <button
        onClick={resetAll}
        className="w-full rounded-xl border border-slate-300 py-2 text-xs font-bold hover:bg-slate-100 dark:border-obsidian-700 dark:hover:bg-obsidian-800"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8">
        {/* Breadcrumb & Header */}
        <div className="mb-6">
          <div className="text-xs text-slate-500 mb-2 flex items-center gap-1.5">
            <Link href="/" className="hover:text-electric">Home</Link>
            <span>/</span>
            <Link href="/products" className="hover:text-electric">Catalog</Link>
            {categoryTitle && (
              <>
                <span>/</span>
                <span className="text-obsidian-950 dark:text-white font-semibold">{categoryTitle}</span>
              </>
            )}
          </div>
          <h1 className="text-3xl font-extrabold">
            {categoryTitle || (q ? `Search Results for "${q}"` : 'All Automotive Parts & Accessories')}
          </h1>
          {categoryDescription && (
            <p className="text-sm text-slate-500 dark:text-silver-muted mt-1 max-w-3xl">
              {categoryDescription}
            </p>
          )}
        </div>

        {/* Subcategory pills when viewing a main category */}
        {activeCategoryObj?.children && activeCategoryObj.children.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {activeCategoryObj.children.map((sub) => (
              <Link
                key={sub.id}
                href={`/products?category=${sub.slug}`}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold hover:border-electric hover:text-electric dark:border-obsidian-700 dark:bg-obsidian-900"
              >
                {sub.name}
              </Link>
            ))}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-7">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-5 dark:border-obsidian-800 dark:bg-obsidian-900">
              <div className="flex items-center gap-2 font-extrabold text-sm mb-4">
                <SlidersHorizontal className="h-4 w-4 text-electric" /> Filters
              </div>
              {filterPanel}
            </div>
          </aside>

          {/* Main Grid */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-200 dark:border-obsidian-800">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setShowMobileFilters(true)}
                  className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold dark:border-obsidian-700"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
                </button>
                <span className="text-sm font-semibold text-slate-600 dark:text-silver-muted">
                  <strong className="text-obsidian-950 dark:text-white">{total}</strong> product{total === 1 ? '' : 's'} found
                </span>
                {selectedVehicle && onlyCompatible && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Fitment Filtered
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500 font-semibold">Sort:</label>
                <select
                  value={sort}
                  onChange={(e) => { setSort(e.target.value); setPage(1); }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-obsidian-700 dark:bg-obsidian-900"
                >
                  <option value="featured">Featured</option>
                  <option value="best_selling">Best Selling</option>
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                  <option value="popular">Most Popular</option>
                  <option value="discount">Biggest Discount</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-80 rounded-2xl bg-slate-200 dark:bg-obsidian-800 animate-pulse" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-obsidian-800 dark:bg-obsidian-900">
                <Search className="h-10 w-10 text-slate-400 mx-auto mb-3" />
                <h2 className="text-lg font-bold">No exact matches found</h2>
                <p className="text-sm text-slate-500 mt-1 mb-5">
                  Try clearing some filters or search by a broader keyword, brand, or SKU.
                </p>
                <button
                  onClick={resetAll}
                  className="rounded-xl bg-electric px-5 py-2.5 text-sm font-bold text-white"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex justify-center gap-2 mt-8">
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setPage(i + 1)}
                        className={`h-9 w-9 rounded-lg text-xs font-bold border ${
                          page === i + 1
                            ? 'bg-electric text-white border-electric'
                            : 'border-slate-300 dark:border-obsidian-700 hover:border-electric'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Filter Drawer */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-[85] bg-black/60 flex justify-end lg:hidden">
          <div className="w-80 max-w-full bg-white dark:bg-obsidian-900 h-full overflow-y-auto p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold">Filters</h3>
              <button onClick={() => setShowMobileFilters(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
