import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const num = (searchParams.get('orderNumber') ?? '').trim().replace(/^#/, '').toUpperCase();
  if (!num) {
    return NextResponse.json({ error: 'Order number required' }, { status: 400 });
  }

  const order = await db.order.findUnique({
    where: { orderNumber: num },
    include: {
      items: true,
      shipments: true,
      shippingMethod: true,
      payments: {
        select: { id: true, provider: true, transactionRef: true, status: true, amount: true, currency: true, verifiedAt: true },
      },
      statusHistory: { orderBy: { createdAt: 'desc' } },
      refunds: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!order) {
    return NextResponse.json({ error: `Order #${num} not found.` }, { status: 404 });
  }

  return NextResponse.json({ order });
}
