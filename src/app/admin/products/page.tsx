'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Trash2, Search, X, Edit2, Upload, FileText } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  partNumber: string | null;
  oemNumber: string | null;
  manufacturer: string;
  productType: string;
  condition: string;
  yearFrom: number | null;
  yearTo: number | null;
  status: string;
  availability: string;
  description: string;
  originalPrice: number;
  sellingPrice: number;
  isActive: boolean;
  isUniversalFit: boolean;
  isFeatured: boolean;
  categoryId: string;
  subcategoryId: string | null;
  brandId: string | null;
  warrantyInfo: string | null;
  installationType: string | null;
  installationNotes: string | null;
  additionalNotes: string | null;
  videoUrl: string | null;
  documentUrl: string | null;
  category: { name: string };
  brand: { name: string } | null;
  inventory: { quantity: number; minStockLevel: number } | null;
  images: Array<{ url: string }>;
  fitments: Array<{ vehicleModelId: string }>;
}

interface CatOption {
  id: string;
  name: string;
  children?: Array<{ id: string; name: string }>;
}

interface VehOption {
  id: string;
  year: number;
  model: string;
  vehicle: { make: string };
}

export default function AdminProductsPage() {
  const { notify } = useStore();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<CatOption[]>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [vehicles, setVehicles] = useState<VehOption[]>([]);
  const [q, setQ] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkPct, setBulkPct] = useState('5');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);

  const [form, setForm] = useState({
    name: '',
    manufacturer: 'SUZUKI',
    sku: '',
    partNumber: '',
    oemNumber: '',
    categoryId: '',
    subcategoryId: '',
    brandId: '',
    yearFrom: '2018',
    yearTo: '2025',
    condition: 'NEW',
    productType: 'GENUINE',
    availability: 'IN_STOCK',
    originalPrice: '100',
    sellingPrice: '85',
    stockQuantity: '10',
    warrantyInfo: '1-Year Warranty',
    installationType: 'BOLT_ON',
    installationNotes: '',
    additionalNotes: '',
    description: '',
    videoUrl: '',
    documentUrl: '',
    images: ['/images/cat-maintenance.png'],
    fitmentVehicleIds: [] as string[],
    isUniversalFit: false,
    isFeatured: false,
  });

  const load = () => {
    fetch(`/api/admin/products?q=${encodeURIComponent(q)}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []));
  };

  useEffect(() => {
    load();
    fetch('/api/categories').then((r) => r.json()).then((d) => setCategories(d.categories ?? []));
    fetch('/api/brands').then((r) => r.json()).then((d) => setBrands(d.brands ?? []));
    fetch('/api/admin/vehicles').then((r) => r.json()).then((d) => setVehicles(d.vehicles ?? []));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      manufacturer: 'SUZUKI',
      sku: '',
      partNumber: '',
      oemNumber: '',
      categoryId: categories[0]?.id ?? '',
      subcategoryId: '',
      brandId: brands[0]?.id ?? '',
      yearFrom: '2018',
      yearTo: '2025',
      condition: 'NEW',
      productType: 'GENUINE',
      availability: 'IN_STOCK',
      originalPrice: '100',
      sellingPrice: '85',
      stockQuantity: '10',
      warrantyInfo: '1-Year Warranty',
      installationType: 'BOLT_ON',
      installationNotes: '',
      additionalNotes: '',
      description: '',
      videoUrl: '',
      documentUrl: '',
      images: ['/images/cat-maintenance.png'],
      fitmentVehicleIds: [],
      isUniversalFit: false,
      isFeatured: false,
    });
    setModalOpen(true);
  };

  const openEdit = (p: AdminProduct) => {
    setEditing(p);
    setForm({
      name: p.name,
      manufacturer: p.manufacturer || 'SUZUKI',
      sku: p.sku,
      partNumber: p.partNumber || '',
      oemNumber: p.oemNumber || '',
      categoryId: p.categoryId,
      subcategoryId: p.subcategoryId || '',
      brandId: p.brandId || '',
      yearFrom: p.yearFrom ? String(p.yearFrom) : '',
      yearTo: p.yearTo ? String(p.yearTo) : '',
      condition: p.condition || 'NEW',
      productType: p.productType || 'GENUINE',
      availability: p.availability || 'IN_STOCK',
      originalPrice: String(p.originalPrice),
      sellingPrice: String(p.sellingPrice),
      stockQuantity: String(p.inventory?.quantity ?? 0),
      warrantyInfo: p.warrantyInfo || '1-Year Warranty',
      installationType: p.installationType || 'BOLT_ON',
      installationNotes: p.installationNotes || '',
      additionalNotes: p.additionalNotes || '',
      description: p.description || '',
      videoUrl: p.videoUrl || '',
      documentUrl: p.documentUrl || '',
      images: p.images?.length ? p.images.map((i) => i.url) : ['/images/cat-maintenance.png'],
      fitmentVehicleIds: p.fitments?.map((f) => f.vehicleModelId) ?? [],
      isUniversalFit: p.isUniversalFit,
      isFeatured: p.isFeatured,
    });
    setModalOpen(true);
  };

  const uploadFile = async (file: File, kind: 'image' | 'pdf') => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) return notify(data.error || 'Upload failed', 'error');
    if (kind === 'pdf') {
      setForm((f) => ({ ...f, documentUrl: data.url }));
      notify('PDF datasheet uploaded!');
    } else {
      setForm((f) => ({ ...f, images: [...f.images.filter((u) => !u.startsWith('/images/cat-maintenance.png') || f.images.length > 1), data.url] }));
      notify('Product photo uploaded!');
    }
  };

  const saveProduct = async (status: 'PUBLISHED' | 'DRAFT') => {
    if (!form.name || !form.sku || !form.categoryId) {
      return notify('Product name, SKU, and Category are required.', 'error');
    }
    const payload = {
      ...form,
      yearFrom: form.yearFrom ? Number(form.yearFrom) : null,
      yearTo: form.yearTo ? Number(form.yearTo) : null,
      originalPrice: Number(form.originalPrice),
      sellingPrice: Number(form.sellingPrice),
      stockQuantity: Number(form.stockQuantity),
      status,
    };
    const res = editing
      ? await fetch(`/api/admin/products/${editing.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      : await fetch('/api/admin/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
    const data = await res.json();
    if (!res.ok) return notify(data.error || 'Failed to save', 'error');
    notify(status === 'PUBLISHED' ? 'Product published live!' : 'Saved as draft.');
    setModalOpen(false);
    load();
  };

  const runBulk = async (action: 'PRICE_PERCENT' | 'SET_STATUS', value: number | string) => {
    if (selectedIds.length === 0) return;
    const res = await fetch('/api/admin/products/bulk/update', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productIds: selectedIds, action, value }),
    });
    const d = await res.json();
    if (res.ok) {
      notify(`Updated ${d.updatedCount} products!`);
      setSelectedIds([]);
      load();
    }
  };

  const toggleVehicle = (id: string) => {
    setForm((f) => ({
      ...f,
      fitmentVehicleIds: f.fitmentVehicleIds.includes(id)
        ? f.fitmentVehicleIds.filter((x) => x !== id)
        : [...f.fitmentVehicleIds, id],
    }));
  };

  const activeCategory = categories.find((c) => c.id === form.categoryId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black">Spare Parts Management ({products.length})</h1>
          <p className="text-xs text-slate-500">Full 22-field spare parts catalog with drafts, multi-image &amp; PDF uploads</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-xl border border-slate-300 bg-white overflow-hidden dark:border-obsidian-700 dark:bg-obsidian-900">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search SKU / OEM / name..." className="px-3 py-2 text-xs bg-transparent outline-none" />
            <button onClick={load} className="px-3 bg-slate-100 dark:bg-obsidian-800"><Search className="h-3.5 w-3.5" /></button>
          </div>
          <Link href="/admin/products/bulk" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold hover:border-seli-blue dark:border-obsidian-700">
            <Upload className="h-4 w-4" /> Bulk Upload
          </Link>
          <button onClick={openCreate} className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-4 py-2 text-xs font-bold text-white">
            <Plus className="h-4 w-4" /> Add New Spare Part
          </button>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="rounded-xl bg-seli-blue/10 border border-seli-blue/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-seli-blue">{selectedIds.length} parts selected</span>
          <div className="flex flex-wrap items-center gap-2">
            <input value={bulkPct} onChange={(e) => setBulkPct(e.target.value)} className="w-16 rounded border px-2 py-1 bg-white dark:bg-obsidian-900" />
            <button onClick={() => runBulk('PRICE_PERCENT', Number(bulkPct))} className="rounded-lg bg-seli-blue px-3 py-1.5 font-bold text-white">Adjust Price %</button>
            <button onClick={() => runBulk('SET_STATUS', 'PUBLISHED')} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white">Publish</button>
            <button onClick={() => runBulk('SET_STATUS', 'DRAFT')} className="rounded-lg bg-slate-600 px-3 py-1.5 font-bold text-white">Set Draft</button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto dark:border-obsidian-800 dark:bg-obsidian-900">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500">
            <tr>
              <th className="p-3 w-8"><input type="checkbox" checked={selectedIds.length === products.length && products.length > 0} onChange={(e) => setSelectedIds(e.target.checked ? products.map((p) => p.id) : [])} /></th>
              <th className="p-3">Spare Part</th>
              <th className="p-3">Make / Grade</th>
              <th className="p-3">SKU / OEM #</th>
              <th className="p-3">Price</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-obsidian-800">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p.id)}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                      )
                    }
                  />
                </td>
                <td className="p-3 font-bold max-w-xs truncate">{p.name}</td>
                <td className="p-3">
                  <span className={`font-extrabold ${p.manufacturer === 'BYD' ? 'text-seli-blue' : 'text-seli-red'}`}>{p.manufacturer}</span>
                  <div className="text-[10px] text-slate-400">{p.productType} • {p.condition}</div>
                </td>
                <td className="p-3 font-mono text-[11px]">
                  <div>{p.sku}</div>
                  <div className="text-slate-400">{p.oemNumber || p.partNumber || '—'}</div>
                </td>
                <td className="p-3 font-bold">${p.sellingPrice.toFixed(2)}</td>
                <td className="p-3 font-bold">{p.inventory?.quantity ?? 0}</td>
                <td className="p-3">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${p.isActive ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700'}`}>
                    {p.isActive ? 'PUBLISHED' : 'DRAFT'}
                  </span>
                </td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => openEdit(p)} className="text-seli-blue"><Edit2 className="h-3.5 w-3.5 inline" /></button>
                  <button
                    onClick={async () => {
                      if (!confirm(`Delete ${p.sku}?`)) return;
                      await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
                      load();
                    }}
                    className="text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4 overflow-y-auto">
          <div className="w-full max-w-4xl rounded-3xl bg-white p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto dark:bg-obsidian-900">
            <div className="flex items-center justify-between border-b pb-3 dark:border-obsidian-800">
              <h2 className="text-lg font-black">{editing ? 'Edit Spare Part' : 'Add New Spare Part'}</h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-bold block mb-1">1. Product Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">2. Manufacturer *</label>
                <select value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700">
                  <option value="SUZUKI" className="text-obsidian-950">Suzuki</option>
                  <option value="BYD" className="text-obsidian-950">BYD</option>
                  <option value="BOTH" className="text-obsidian-950">Suzuki &amp; BYD</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">3. Category *</label>
                <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value, subcategoryId: '' })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700">
                  {categories.map((c) => <option key={c.id} value={c.id} className="text-obsidian-950">{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">4. Subcategory</label>
                <select value={form.subcategoryId} onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700">
                  <option value="" className="text-obsidian-950">None / General</option>
                  {(activeCategory?.children ?? []).map((s) => <option key={s.id} value={s.id} className="text-obsidian-950">{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">5. Brand</label>
                <select value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700">
                  <option value="" className="text-obsidian-950">Select Brand</option>
                  {brands.map((b) => <option key={b.id} value={b.id} className="text-obsidian-950">{b.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">6. SKU *</label>
                <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full rounded-lg border px-3 py-2 font-mono uppercase bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">7. OEM Number</label>
                <input value={form.oemNumber} onChange={(e) => setForm({ ...form, oemNumber: e.target.value })} className="w-full rounded-lg border px-3 py-2 font-mono bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">8. Part Number</label>
                <input value={form.partNumber} onChange={(e) => setForm({ ...form, partNumber: e.target.value })} className="w-full rounded-lg border px-3 py-2 font-mono bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">9. Condition</label>
                <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700">
                  <option value="NEW" className="text-obsidian-950">New</option>
                  <option value="USED" className="text-obsidian-950">Used</option>
                  <option value="REFURBISHED" className="text-obsidian-950">Refurbished</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">10. Product Type</label>
                <select value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700">
                  <option value="GENUINE" className="text-obsidian-950">Genuine</option>
                  <option value="OEM" className="text-obsidian-950">OEM</option>
                  <option value="AFTERMARKET" className="text-obsidian-950">Aftermarket</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">11. Availability</label>
                <select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700">
                  <option value="IN_STOCK" className="text-obsidian-950">In Stock</option>
                  <option value="LOW_STOCK" className="text-obsidian-950">Low Stock</option>
                  <option value="OUT_OF_STOCK" className="text-obsidian-950">Out of Stock</option>
                  <option value="PRE_ORDER" className="text-obsidian-950">Pre-Order</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">12. Selling Price (USD) *</label>
                <input type="number" step="0.01" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">13. Original Price (USD)</label>
                <input type="number" step="0.01" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">14. Stock Quantity *</label>
                <input type="number" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">15. Year From</label>
                <input type="number" value={form.yearFrom} onChange={(e) => setForm({ ...form, yearFrom: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">16. Year To</label>
                <input type="number" value={form.yearTo} onChange={(e) => setForm({ ...form, yearTo: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
              <div>
                <label className="font-bold block mb-1">17. Warranty</label>
                <input value={form.warrantyInfo} onChange={(e) => setForm({ ...form, warrantyInfo: e.target.value })} className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              </div>
            </div>

            <textarea rows={3} placeholder="18. Product Description *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-xs bg-transparent dark:border-obsidian-700" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input placeholder="19. Installation Info / Notes" value={form.installationNotes} onChange={(e) => setForm({ ...form, installationNotes: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              <input placeholder="20. Additional Notes" value={form.additionalNotes} onChange={(e) => setForm({ ...form, additionalNotes: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              <input placeholder="21. Video URL (Optional)" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
              <label className="inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-seli-blue py-2 cursor-pointer font-bold text-seli-blue">
                <FileText className="h-3.5 w-3.5" /> {form.documentUrl ? 'PDF Attached ✓' : '22. Upload PDF Technical Spec'}
                <input type="file" accept="application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0], 'pdf')} />
              </label>
            </div>

            {/* Multiple Photos */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold">Product Images ({form.images.length})</span>
                <label className="inline-flex items-center gap-1 rounded-lg bg-seli-blue/10 px-3 py-1.5 font-bold text-seli-blue cursor-pointer">
                  <Upload className="h-3.5 w-3.5" /> Add Photo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0], 'image')} />
                </label>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {form.images.map((url, idx) => (
                  <div key={idx} className="relative h-16 w-20 shrink-0 rounded-lg overflow-hidden border">
                    <img src={url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, i) => i !== idx) }))}
                      className="absolute top-0.5 right-0.5 rounded-full bg-black/70 text-white p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Compatible Vehicles */}
            <div className="space-y-2 text-xs">
              <div className="font-bold">Compatible Suzuki &amp; BYD Vehicle Models ({form.fitmentVehicleIds.length} selected)</div>
              <div className="max-h-36 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 rounded-xl border p-2.5 dark:border-obsidian-700">
                {vehicles.map((v) => (
                  <label key={v.id} className="flex items-center gap-1.5 cursor-pointer truncate">
                    <input
                      type="checkbox"
                      checked={form.fitmentVehicleIds.includes(v.id)}
                      onChange={() => toggleVehicle(v.id)}
                      className="accent-seli-blue"
                    />
                    <span>{v.vehicle.make} {v.model} {v.year}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t dark:border-obsidian-800">
              <div className="flex gap-4 text-xs font-bold">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isUniversalFit} onChange={(e) => setForm({ ...form, isUniversalFit: e.target.checked })} /> Universal Fit</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured</label>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => saveProduct('DRAFT')} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold dark:border-obsidian-700">
                  Save as Draft
                </button>
                <button type="button" onClick={() => saveProduct('PUBLISHED')} className="rounded-xl bg-seli-blue px-5 py-2 text-xs font-bold text-white">
                  Publish Product
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
