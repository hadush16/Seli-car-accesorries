import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { errorResponse } = await requireAdmin('orders.manage');
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') ?? undefined;

  const orders = await db.order.findMany({
    where: status && status !== 'ALL' ? { status } : undefined,
    include: {
      items: true,
      payments: true,
      shipments: true,
      shippingMethod: true,
      statusHistory: { orderBy: { createdAt: 'desc' } },
      refunds: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return NextResponse.json({ orders });
}
