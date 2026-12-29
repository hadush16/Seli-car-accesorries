import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('categories.manage');
  if (errorResponse) return errorResponse;

  const categories = await db.category.findMany({
    orderBy: [{ parentId: 'asc' }, { sortOrder: 'asc' }],
    include: {
      parent: { select: { id: true, name: true } },
      _count: { select: { products: true, subProducts: true, children: true } },
    },
  });
  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  const { errorResponse } = await requireAdmin('categories.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    name: string;
    description?: string;
    parentId?: string | null;
    imageUrl?: string;
    isFeatured?: boolean;
  };
  const created = await db.category.create({
    data: {
      name: body.name.trim(),
      slug: slugify(body.name) + '-' + Date.now().toString().slice(-3),
      description: body.description ?? null,
      parentId: body.parentId || null,
      imageUrl: body.imageUrl || '/images/cat-exterior.png',
      isFeatured: Boolean(body.isFeatured),
    },
  });
  return NextResponse.json({ category: created }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { errorResponse } = await requireAdmin('categories.manage');
  if (errorResponse) return errorResponse;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  await db.category.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
