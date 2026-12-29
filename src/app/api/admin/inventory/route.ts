import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { adjustStock } from '@/lib/services/inventory';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('inventory.manage');
  if (errorResponse) return errorResponse;

  const [items, transactions] = await Promise.all([
    db.inventory.findMany({
      include: { product: { include: { category: true, brand: true } } },
      orderBy: { quantity: 'asc' },
    }),
    db.inventoryTransaction.findMany({
      take: 40,
      orderBy: { createdAt: 'desc' },
      include: { inventory: { include: { product: { select: { sku: true, name: true } } } } },
    }),
  ]);
  return NextResponse.json({ items, transactions });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAdmin('inventory.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    productId: string;
    quantityDelta: number;
    type?: 'RESTOCK' | 'ADJUSTMENT' | 'RETURN_RESTORE';
    note?: string;
    minStockLevel?: number;
  };

  if (body.minStockLevel !== undefined) {
    await db.inventory.update({
      where: { productId: body.productId },
      data: { minStockLevel: Math.max(0, Number(body.minStockLevel)) },
    });
  }

  try {
    const updated = await adjustStock({
      productId: body.productId,
      quantityDelta: Number(body.quantityDelta),
      type: body.type ?? 'ADJUSTMENT',
      note: body.note ?? 'Adjusted via Admin Inventory panel',
      actorId: user!.id,
      referenceType: 'ADMIN',
    });
    return NextResponse.json({ inventory: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Stock adjustment failed' },
      { status: 400 }
    );
  }
}
