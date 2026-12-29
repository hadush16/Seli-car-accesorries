'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface CatRow {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parent: { name: string } | null;
  _count: { products: number; subProducts: number; children: number };
}

interface BrandRow {
  id: string;
  name: string;
  country: string | null;
  _count: { products: number };
}

export default function AdminCategoriesPage() {
  const { notify } = useStore();
  const [tab, setTab] = useState<'categories' | 'brands'>('categories');
  const [cats, setCats] = useState<CatRow[]>([]);
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [brandName, setBrandName] = useState('');
  const [brandCountry, setBrandCountry] = useState('');

  const load = () => {
    fetch('/api/admin/categories', { cache: 'no-store' }).then((r) => r.json()).then((d) => setCats(d.categories ?? []));
    fetch('/api/admin/brands', { cache: 'no-store' }).then((r) => r.json()).then((d) => setBrands(d.brands ?? []));
  };
  useEffect(() => { load(); }, []);

  const createCat = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, parentId: parentId || null }),
    });
    if (res.ok) { notify('Category created!'); setName(''); load(); }
  };

  const createBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/brands', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: brandName, country: brandCountry }),
    });
    if (res.ok) { notify('Brand added!'); setBrandName(''); setBrandCountry(''); load(); }
  };

  const mains = cats.filter((c) => !c.parentId);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">Categories &amp; Brands</h1>
      <div className="flex gap-2">
        <button onClick={() => setTab('categories')} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === 'categories' ? 'bg-seli-blue text-white' : 'bg-slate-100 dark:bg-obsidian-800'}`}>Categories ({cats.length})</button>
        <button onClick={() => setTab('brands')} className={`rounded-xl px-4 py-2 text-xs font-bold ${tab === 'brands' ? 'bg-seli-blue text-white' : 'bg-slate-100 dark:bg-obsidian-800'}`}>Brands ({brands.length})</button>
      </div>

      {tab === 'categories' ? (
        <>
          <form onSubmit={createCat} className="rounded-2xl border bg-white p-4 flex flex-wrap gap-3 dark:border-obsidian-800 dark:bg-obsidian-900">
            <input required placeholder="New Category Name" value={name} onChange={(e) => setName(e.target.value)} className="flex-1 min-w-[200px] rounded-xl border bg-transparent px-3 py-2 text-sm dark:border-obsidian-700" />
            <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="rounded-xl border bg-white px-3 py-2 text-sm dark:border-obsidian-700 dark:bg-obsidian-900">
              <option value="">Main Category (Top-Level)</option>
              {mains.map((m) => <option key={m.id} value={m.id}>Sub of: {m.name}</option>)}
            </select>
            <button className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-5 py-2 text-xs font-bold text-white"><Plus className="h-4 w-4" /> Add</button>
          </form>
          <div className="rounded-2xl border bg-white overflow-x-auto dark:border-obsidian-800 dark:bg-obsidian-900">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500"><tr><th className="p-3">Name</th><th className="p-3">Parent</th><th className="p-3">Products</th><th className="p-3 text-right">Action</th></tr></thead>
              <tbody className="divide-y dark:divide-obsidian-800">
                {cats.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3 font-bold">{c.name}</td>
                    <td className="p-3 text-slate-500">{c.parent?.name ?? 'Main'}</td>
                    <td className="p-3">{c._count.products + c._count.subProducts}</td>
                    <td className="p-3 text-right"><button onClick={async () => { if (!confirm('Delete category?')) return; await fetch(`/api/admin/categories?id=${c.id}`, { method: 'DELETE' }); load(); }} className="text-rose-500"><Trash2 className="h-3.5 w-3.5 inline" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <form onSubmit={createBrand} className="rounded-2xl border bg-white p-4 flex flex-wrap gap-3 dark:border-obsidian-800 dark:bg-obsidian-900">
            <input required placeholder="Brand Name (e.g. KYB, Denso)" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="flex-1 rounded-xl border bg-transparent px-3 py-2 text-sm dark:border-obsidian-700" />
            <input placeholder="Country (e.g. Japan)" value={brandCountry} onChange={(e) => setBrandCountry(e.target.value)} className="w-44 rounded-xl border bg-transparent px-3 py-2 text-sm dark:border-obsidian-700" />
            <button className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-5 py-2 text-xs font-bold text-white"><Plus className="h-4 w-4" /> Add Brand</button>
          </form>
          <div className="rounded-2xl border bg-white overflow-x-auto dark:border-obsidian-800 dark:bg-obsidian-900">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500"><tr><th className="p-3">Brand</th><th className="p-3">Country</th><th className="p-3">Parts</th><th className="p-3 text-right">Action</th></tr></thead>
              <tbody className="divide-y dark:divide-obsidian-800">
                {brands.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3 font-bold">{b.name}</td>
                    <td className="p-3 text-slate-500">{b.country || '—'}</td>
                    <td className="p-3">{b._count.products}</td>
                    <td className="p-3 text-right"><button onClick={async () => { await fetch(`/api/admin/brands?id=${b.id}`, { method: 'DELETE' }); load(); }} className="text-rose-500"><Trash2 className="h-3.5 w-3.5 inline" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
