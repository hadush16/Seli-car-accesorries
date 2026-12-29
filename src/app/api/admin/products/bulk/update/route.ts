import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { logAudit } from '@/lib/audit';

export async function PATCH(req: Request) {
  const { user, errorResponse } = await requireAdmin('products.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    productIds: string[];
    action: 'PRICE_PERCENT' | 'PRICE_FIXED_DELTA' | 'SET_STATUS' | 'SET_STOCK';
    value: number | string;
  };

  if (!Array.isArray(body.productIds) || body.productIds.length === 0) {
    return NextResponse.json({ error: 'Select at least one product.' }, { status: 400 });
  }

  let updatedCount = 0;

  for (const id of body.productIds) {
    const p = await db.product.findUnique({ where: { id }, include: { inventory: true } });
    if (!p) continue;

    if (body.action === 'PRICE_PERCENT') {
      const pct = Number(body.value);
      const nextPrice = Math.max(1, Math.round(p.sellingPrice * (1 + pct / 100) * 100) / 100);
      await db.product.update({ where: { id }, data: { sellingPrice: nextPrice } });
      updatedCount += 1;
    } else if (body.action === 'PRICE_FIXED_DELTA') {
      const delta = Number(body.value);
      const nextPrice = Math.max(1, Math.round((p.sellingPrice + delta) * 100) / 100);
      await db.product.update({ where: { id }, data: { sellingPrice: nextPrice } });
      updatedCount += 1;
    } else if (body.action === 'SET_STATUS') {
      const isPub = String(body.value).toUpperCase() === 'PUBLISHED';
      await db.product.update({
        where: { id },
        data: { status: isPub ? 'PUBLISHED' : 'DRAFT', isActive: isPub },
      });
      updatedCount += 1;
    } else if (body.action === 'SET_STOCK') {
      const qty = Math.max(0, Math.floor(Number(body.value) || 0));
      await db.inventory.upsert({
        where: { productId: id },
        update: { quantity: qty },
        create: { productId: id, quantity: qty, minStockLevel: 5 },
      });
      await db.product.update({
        where: { id },
        data: { availability: qty === 0 ? 'OUT_OF_STOCK' : qty <= 5 ? 'LOW_STOCK' : 'IN_STOCK' },
      });
      updatedCount += 1;
    }
  }

  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: `BULK_${body.action}`,
    entityType: 'Product',
    meta: { count: updatedCount, value: body.value },
  });

  return NextResponse.json({ updatedCount });
}
