import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('customers.manage');
  if (errorResponse) return errorResponse;

  const customers = await db.user.findMany({
    where: { adminUser: null },
    include: {
      orders: { orderBy: { createdAt: 'desc' }, take: 5 },
      savedVehicles: { include: { vehicleModel: { include: { vehicle: true } } } },
      _count: { select: { orders: true, supportTickets: true, reviews: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ customers });
}

export async function PATCH(req: Request) {
  const { errorResponse } = await requireAdmin('customers.manage');
  if (errorResponse) return errorResponse;
  const { id, isActive } = (await req.json()) as { id: string; isActive: boolean };
  const updated = await db.user.update({ where: { id }, data: { isActive } });
  return NextResponse.json({ customer: updated });
}
