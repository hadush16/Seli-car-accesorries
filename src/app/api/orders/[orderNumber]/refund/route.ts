import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { emitStoreEvent } from '@/lib/services/events';

const refundSchema = z.object({
  reason: z.string().min(5).max(800),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await context.params;
  const order = await db.order.findUnique({
    where: { orderNumber: orderNumber.toUpperCase() },
    include: { payments: true },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  const parsed = refundSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please provide a reason for your refund request.' }, { status: 400 });
  }

  const refund = await db.refund.create({
    data: {
      orderId: order.id,
      paymentId: order.payments[0]?.id ?? null,
      amount: order.totalAmount,
      currency: order.currency,
      reason: parsed.data.reason,
      status: 'REQUESTED',
    },
  });

  await emitStoreEvent({
    type: 'REFUND_REQUESTED',
    title: `Refund Requested: #${order.orderNumber}`,
    body: `Amount: ${order.currency} ${order.totalAmount.toFixed(2)}\nReason: ${parsed.data.reason}`,
    dedupeKey: `refund:${refund.id}`,
  });

  return NextResponse.json({ refund }, { status: 201 });
}
