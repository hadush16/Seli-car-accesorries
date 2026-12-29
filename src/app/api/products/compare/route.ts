import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ids = (searchParams.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  if (ids.length === 0) return NextResponse.json({ products: [] });

  const products = await db.product.findMany({
    where: { id: { in: ids } },
    include: {
      brand: true,
      category: true,
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
      attributes: true,
      inventory: true,
    },
  });

  return NextResponse.json({
    products: products.map((p) => ({
      ...p,
      primaryImage: p.images[0]?.url ?? '/images/cat-exterior.png',
      stockQuantity: p.inventory?.quantity ?? 0,
    })),
  });
}
