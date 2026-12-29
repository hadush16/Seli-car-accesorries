import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/utils';
import { logAudit } from '@/lib/audit';

interface ImportRow {
  name: string;
  sku: string;
  manufacturer: string;
  categoryId: string;
  partNumber?: string;
  oemNumber?: string;
  productType?: string;
  condition?: string;
  yearFrom?: number | null;
  yearTo?: number | null;
  originalPrice: number;
  sellingPrice: number;
  stockQuantity: number;
  warrantyInfo?: string;
  description?: string;
  imageUrl?: string;
  status?: 'PUBLISHED' | 'DRAFT';
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAdmin('products.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as { rows: ImportRow[] };
  if (!Array.isArray(body.rows) || body.rows.length === 0) {
    return NextResponse.json({ error: 'No validated rows provided.' }, { status: 400 });
  }

  let imported = 0;
  const skipped: Array<{ sku: string; reason: string }> = [];

  for (const r of body.rows) {
    const sku = (r.sku || '').trim().toUpperCase();
    if (!sku || !r.name || !r.categoryId || r.sellingPrice <= 0) {
      skipped.push({ sku: sku || 'UNKNOWN', reason: 'Missing required fields' });
      continue;
    }

    const exists = await db.product.findUnique({ where: { sku }, select: { id: true } });
    if (exists) {
      skipped.push({ sku, reason: 'Duplicate SKU already exists' });
      continue;
    }

    const isPublished = r.status !== 'DRAFT';
    const qty = Math.max(0, Number(r.stockQuantity) || 0);

    try {
      await db.product.create({
        data: {
          name: r.name.trim(),
          slug: slugify(`${r.name}-${sku}`),
          sku,
          manufacturer: (r.manufacturer || 'SUZUKI').toUpperCase(),
          categoryId: r.categoryId,
          partNumber: r.partNumber || null,
          oemNumber: r.oemNumber || null,
          productType: (r.productType || 'GENUINE').toUpperCase(),
          condition: (r.condition || 'NEW').toUpperCase(),
          yearFrom: r.yearFrom ? Number(r.yearFrom) : null,
          yearTo: r.yearTo ? Number(r.yearTo) : null,
          originalPrice: Number(r.originalPrice) || Number(r.sellingPrice),
          sellingPrice: Number(r.sellingPrice),
          warrantyInfo: r.warrantyInfo || '1-Year Standard Warranty',
          shortDescription: (r.description || r.name).slice(0, 140),
          description: r.description || r.name,
          status: isPublished ? 'PUBLISHED' : 'DRAFT',
          availability: qty === 0 ? 'OUT_OF_STOCK' : qty <= 5 ? 'LOW_STOCK' : 'IN_STOCK',
          isActive: isPublished,
          images: {
            create: [{ url: r.imageUrl || '/images/cat-maintenance.png', altText: r.name, isPrimary: true }],
          },
          inventory: {
            create: { quantity: qty, minStockLevel: 5 },
          },
        },
      });
      imported += 1;
    } catch (err) {
      skipped.push({ sku, reason: err instanceof Error ? err.message : 'Insert error' });
    }
  }

  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: 'BULK_IMPORT_PRODUCTS',
    entityType: 'Product',
    meta: { imported, skippedCount: skipped.length },
  });

  return NextResponse.json({ imported, skipped });
}
