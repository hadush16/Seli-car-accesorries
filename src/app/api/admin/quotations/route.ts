import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { errorResponse } = await requireAdmin('quotations.manage');
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  const quotations = await db.quotation.findMany({
    where: status ? { status } : undefined,
    include: {
      items: { include: { product: { select: { id: true, name: true, sku: true, slug: true } } } },
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ quotations });
}
