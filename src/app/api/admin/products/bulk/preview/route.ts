import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

const TARGET_FIELDS = [
  'name',
  'sku',
  'manufacturer',
  'category',
  'partNumber',
  'oemNumber',
  'productType',
  'condition',
  'yearFrom',
  'yearTo',
  'originalPrice',
  'sellingPrice',
  'stockQuantity',
  'warrantyInfo',
  'description',
  'imageUrl',
  'status',
];

export async function POST(req: Request) {
  const { errorResponse } = await requireAdmin('products.manage');
  if (errorResponse) return errorResponse;

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const customMappingRaw = formData.get('mapping');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Please upload a CSV or Excel (.xlsx/.xls) file.' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const wb = XLSX.read(buf, { type: 'buffer' });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) {
      return NextResponse.json({ error: 'File contains no sheets.' }, { status: 400 });
    }
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet], { defval: '' });
    if (rawRows.length === 0) {
      return NextResponse.json({ error: 'No product rows found in uploaded file.' }, { status: 400 });
    }

    const headers = Object.keys(rawRows[0]);
    const suggestedMapping: Record<string, string> = {};
    for (const tf of TARGET_FIELDS) {
      const match = headers.find((h) => h.toLowerCase().replace(/[^a-z0-9]/g, '') === tf.toLowerCase());
      if (match) suggestedMapping[tf] = match;
    }

    const mapping: Record<string, string> = customMappingRaw
      ? (JSON.parse(String(customMappingRaw)) as Record<string, string>)
      : suggestedMapping;

    const [existingProducts, categories] = await Promise.all([
      db.product.findMany({ select: { sku: true } }),
      db.category.findMany({ select: { id: true, name: true, slug: true } }),
    ]);
    const existingSkuSet = new Set(existingProducts.map((p) => p.sku.toUpperCase()));
    const seenInFile = new Set<string>();
    const duplicateSkus: string[] = [];

    const rows = rawRows.slice(0, 1000).map((raw, idx) => {
      const getVal = (field: string) => {
        const col = mapping[field];
        return col ? String(raw[col] ?? '').trim() : '';
      };

      const name = getVal('name');
      const sku = getVal('sku').toUpperCase();
      const manufacturer = (getVal('manufacturer') || 'SUZUKI').toUpperCase();
      const categoryLabel = getVal('category');
      const sellingPrice = Number(getVal('sellingPrice'));
      const originalPrice = Number(getVal('originalPrice')) || sellingPrice;
      const stockQuantity = Number(getVal('stockQuantity') || 0);

      const errors: string[] = [];
      if (!name) errors.push('Missing product name');
      if (!sku) errors.push('Missing SKU');
      if (sku && existingSkuSet.has(sku)) {
        errors.push(`Duplicate SKU (already exists in DB): ${sku}`);
        duplicateSkus.push(sku);
      } else if (sku && seenInFile.has(sku)) {
        errors.push(`Duplicate SKU inside file: ${sku}`);
        duplicateSkus.push(sku);
      }
      if (sku) seenInFile.add(sku);

      if (!['SUZUKI', 'BYD', 'BOTH'].includes(manufacturer)) {
        errors.push('Manufacturer must be SUZUKI, BYD, or BOTH');
      }
      if (Number.isNaN(sellingPrice) || sellingPrice <= 0) {
        errors.push('Selling price must be a positive number');
      }

      const matchedCat = categories.find(
        (c) =>
          c.name.toLowerCase() === categoryLabel.toLowerCase() ||
          c.slug.toLowerCase() === categoryLabel.toLowerCase()
      );
      if (!matchedCat) {
        errors.push(`Unknown category "${categoryLabel}"`);
      }

      return {
        rowNumber: idx + 2,
        valid: errors.length === 0,
        errors,
        data: {
          name,
          sku,
          manufacturer,
          categoryId: matchedCat?.id ?? '',
          categoryName: matchedCat?.name ?? categoryLabel,
          partNumber: getVal('partNumber'),
          oemNumber: getVal('oemNumber'),
          productType: (getVal('productType') || 'GENUINE').toUpperCase(),
          condition: (getVal('condition') || 'NEW').toUpperCase(),
          yearFrom: getVal('yearFrom') ? Number(getVal('yearFrom')) : null,
          yearTo: getVal('yearTo') ? Number(getVal('yearTo')) : null,
          originalPrice: Number.isNaN(originalPrice) ? 0 : originalPrice,
          sellingPrice: Number.isNaN(sellingPrice) ? 0 : sellingPrice,
          stockQuantity: Number.isNaN(stockQuantity) ? 0 : Math.max(0, Math.floor(stockQuantity)),
          warrantyInfo: getVal('warrantyInfo') || '1-Year Standard Warranty',
          description: getVal('description') || `${name} (${sku})`,
          imageUrl: getVal('imageUrl') || '/images/cat-maintenance.png',
          status: (getVal('status') || 'PUBLISHED').toUpperCase() === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
        },
      };
    });

    const validCount = rows.filter((r) => r.valid).length;
    const errorCount = rows.length - validCount;

    return NextResponse.json({
      headers,
      targetFields: TARGET_FIELDS,
      suggestedMapping,
      mapping,
      totalRows: rows.length,
      validCount,
      errorCount,
      duplicateSkus: Array.from(new Set(duplicateSkus)),
      rows,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to parse uploaded file.' },
      { status: 400 }
    );
  }
}
