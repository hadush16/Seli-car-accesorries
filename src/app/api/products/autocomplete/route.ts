import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') ?? '').trim();

  if (!q) {
    const popular = await db.product.findMany({
      where: { isActive: true, isBestSeller: true },
      take: 5,
      select: { id: true, name: true, slug: true, sku: true, sellingPrice: true },
    });
    return NextResponse.json({ suggestions: popular, categories: [], relatedQueries: ['Land Cruiser LED', '3D Floor Mats', '4K Dash Cam', 'Jump Starter'] });
  }

  const [products, categories] = await Promise.all([
    db.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q } },
          { sku: { contains: q } },
          { partNumber: { contains: q } },
          { oemNumber: { contains: q } },
          { brand: { name: { contains: q } } },
        ],
      },
      take: 6,
      include: { images: { take: 1, orderBy: { isPrimary: 'desc' } }, brand: true },
    }),
    db.category.findMany({
      where: { isActive: true, name: { contains: q } },
      take: 4,
      select: { id: true, name: true, slug: true },
    }),
  ]);

  return NextResponse.json({
    suggestions: products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      brand: p.brand?.name,
      sellingPrice: p.sellingPrice,
      image: p.images[0]?.url ?? '/images/cat-exterior.png',
    })),
    categories,
    relatedQueries: [`${q} Land Cruiser`, `${q} LED`, `${q} OEM`, `${q} Kit`].slice(0, 4),
  });
}
