import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('categories.manage');
  if (errorResponse) return errorResponse;
  const brands = await db.brand.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: 'asc' },
  });
  return NextResponse.json({ brands });
}

export async function POST(req: Request) {
  const { errorResponse } = await requireAdmin('categories.manage');
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    name: string;
    country?: string;
    description?: string;
    isFeatured?: boolean;
  };
  const brand = await db.brand.create({
    data: {
      name: body.name.trim(),
      slug: slugify(body.name),
      country: body.country || null,
      description: body.description || null,
      isFeatured: Boolean(body.isFeatured),
      isActive: true,
    },
  });
  return NextResponse.json({ brand }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { errorResponse } = await requireAdmin('categories.manage');
  if (errorResponse) return errorResponse;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  await db.brand.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
