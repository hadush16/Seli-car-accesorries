'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Upload, Download, CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface PreviewRow {
  rowNumber: number;
  valid: boolean;
  errors: string[];
  data: {
    name: string;
    sku: string;
    manufacturer: string;
    categoryId: string;
    categoryName: string;
    sellingPrice: number;
    stockQuantity: number;
    status: string;
    [k: string]: unknown;
  };
}

interface PreviewResp {
  headers: string[];
  targetFields: string[];
  mapping: Record<string, string>;
  totalRows: number;
  validCount: number;
  errorCount: number;
  duplicateSkus: string[];
  rows: PreviewRow[];
}

export default function BulkUploadPage() {
  const { notify } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResp | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ imported: number; skipped: Array<{ sku: string; reason: string }> } | null>(null);

  const runPreview = async (targetFile: File, customMap?: Record<string, string>) => {
    setLoading(true);
    setResult(null);
    const fd = new FormData();
    fd.append('file', targetFile);
    if (customMap) fd.append('mapping', JSON.stringify(customMap));
    const res = await fetch('/api/admin/products/bulk/preview', { method: 'POST', body: fd });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return notify(data.error || 'Preview failed', 'error');
    setPreview(data);
    setMapping(data.mapping);
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    const validRows = preview.rows.filter((r) => r.valid).map((r) => r.data);
    if (validRows.length === 0) return notify('No valid rows to import.', 'error');
    setLoading(true);
    const res = await fetch('/api/admin/products/bulk/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows: validRows }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return notify(data.error || 'Import failed', 'error');
    setResult(data);
    notify(`Imported ${data.imported} spare parts!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/products" className="text-xs font-bold text-seli-blue hover:underline inline-flex items-center gap-1 mb-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Spare Parts
          </Link>
          <h1 className="text-2xl font-black">Bulk Spare Parts Upload (Excel / CSV)</h1>
          <p className="text-xs text-slate-500">Column mapping, duplicate SKU detection, validation preview &amp; error reporting</p>
        </div>
        <div className="flex gap-2">
          <a href="/api/admin/products/bulk/template?format=xlsx" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
            <Download className="h-4 w-4" /> Excel Template (.xlsx)
          </a>
          <a href="/api/admin/products/bulk/template?format=csv" className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold dark:border-obsidian-700">
            <Download className="h-4 w-4" /> CSV Template
          </a>
        </div>
      </div>

      {/* Upload Box */}
      <label className="block rounded-3xl border-2 border-dashed border-seli-blue/50 bg-seli-blue/5 p-10 text-center cursor-pointer hover:bg-seli-blue/10 transition">
        <Upload className="h-8 w-8 text-seli-blue mx-auto mb-2" />
        <div className="text-sm font-extrabold">{file ? file.name : 'Click to upload CSV or Excel (.xlsx / .xls) file'}</div>
        <div className="text-xs text-slate-500 mt-1">Supports hundreds or thousands of spare parts rows</div>
        <input
          type="file"
          accept=".csv,.xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              setFile(f);
              runPreview(f);
            }
          }}
        />
      </label>

      {result && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-sm space-y-2">
          <div className="font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" /> Bulk Import Complete: {result.imported} products added!
          </div>
          {result.skipped.length > 0 && (
            <div className="text-xs text-slate-600 dark:text-slate-300">Skipped {result.skipped.length} rows: {result.skipped.map((s) => `${s.sku} (${s.reason})`).join(', ')}</div>
          )}
        </div>
      )}

      {preview && (
        <div className="space-y-5">
          {/* Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border p-4 bg-white dark:bg-obsidian-900 dark:border-obsidian-800"><div className="text-xs text-slate-500">Total Rows</div><div className="text-2xl font-black">{preview.totalRows}</div></div>
            <div className="rounded-xl border p-4 bg-emerald-500/10 border-emerald-500/30"><div className="text-xs text-emerald-700">Valid Ready</div><div className="text-2xl font-black text-emerald-700">{preview.validCount}</div></div>
            <div className="rounded-xl border p-4 bg-rose-500/10 border-rose-500/30"><div className="text-xs text-rose-700">Errors</div><div className="text-2xl font-black text-rose-700">{preview.errorCount}</div></div>
            <div className="rounded-xl border p-4 bg-amber-500/10 border-amber-500/30"><div className="text-xs text-amber-700">Duplicate SKUs</div><div className="text-2xl font-black text-amber-700">{preview.duplicateSkus.length}</div></div>
          </div>

          {/* Column Mapping */}
          <div className="rounded-2xl border bg-white p-4 space-y-3 dark:bg-obsidian-900 dark:border-obsidian-800">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase">Column Mapping</h2>
              <button onClick={() => file && runPreview(file, mapping)} className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-bold text-white dark:bg-seli-blue">Re-Validate</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {preview.targetFields.slice(0, 12).map((tf) => (
                <div key={tf}>
                  <label className="text-[10px] font-bold uppercase text-slate-400">{tf}</label>
                  <select
                    value={mapping[tf] || ''}
                    onChange={(e) => setMapping((m) => ({ ...m, [tf]: e.target.value }))}
                    className="w-full rounded border px-2 py-1 bg-transparent dark:border-obsidian-700"
                  >
                    <option value="">— unmapped —</option>
                    {preview.headers.map((h) => <option key={h} value={h} className="text-obsidian-950">{h}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Preview Table */}
          <div className="rounded-2xl border bg-white overflow-x-auto dark:bg-obsidian-900 dark:border-obsidian-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500">
                <tr><th className="p-3">Row</th><th className="p-3">SKU</th><th className="p-3">Name</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Validation</th></tr>
              </thead>
              <tbody className="divide-y dark:divide-obsidian-800">
                {preview.rows.slice(0, 50).map((r) => (
                  <tr key={r.rowNumber} className={r.valid ? '' : 'bg-rose-500/5'}>
                    <td className="p-3 font-mono">{r.rowNumber}</td>
                    <td className="p-3 font-mono font-bold">{r.data.sku}</td>
                    <td className="p-3 font-semibold">{r.data.name}</td>
                    <td className="p-3">{r.data.categoryName}</td>
                    <td className="p-3">${r.data.sellingPrice}</td>
                    <td className="p-3">
                      {r.valid ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-bold"><CheckCircle2 className="h-3.5 w-3.5" /> Valid</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-bold"><AlertTriangle className="h-3.5 w-3.5" /> {r.errors.join('; ')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            disabled={loading || preview.validCount === 0}
            onClick={handleConfirmImport}
            className="rounded-xl bg-seli-blue px-6 py-3 text-sm font-extrabold text-white shadow-glow disabled:opacity-40"
          >
            Confirm &amp; Import {preview.validCount} Valid Spare Parts
          </button>
        </div>
      )}
    </div>
  );
}
