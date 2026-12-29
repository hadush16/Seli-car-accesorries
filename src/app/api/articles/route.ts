import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category') ?? undefined;
  const articles = await db.article.findMany({
    where: {
      status: 'PUBLISHED',
      ...(category ? { category } : {}),
    },
    orderBy: { publishedAt: 'desc' },
    include: {
      relatedProducts: {
        include: {
          product: {
            include: { images: { take: 1, orderBy: { isPrimary: 'desc' } }, inventory: true },
          },
        },
      },
    },
  });
  return NextResponse.json({ articles });
}
