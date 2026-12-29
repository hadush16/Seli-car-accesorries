import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { updateOrderStatus } from '@/lib/services/orders';
import { logAudit } from '@/lib/audit';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAdmin('orders.manage');
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = (await req.json()) as {
    status: string;
    paymentStatus?: string;
    note?: string;
    trackingNumber?: string;
    carrier?: string;
  };

  try {
    const order = await updateOrderStatus({
      orderId: id,
      status: body.status,
      paymentStatus: body.paymentStatus,
      note: body.note,
      trackingNumber: body.trackingNumber,
      carrier: body.carrier,
      actorType: 'ADMIN_WEB',
      actorName: user!.name,
    });

    await logAudit({
      actorId: user!.id,
      actorName: user!.name,
      source: 'ADMIN_WEB',
      action: 'UPDATE_ORDER_STATUS',
      entityType: 'Order',
      entityId: id,
      meta: { orderNumber: order.orderNumber, status: body.status },
    });

    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update order' },
      { status: 400 }
    );
  }
}
