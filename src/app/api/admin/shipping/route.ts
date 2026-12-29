import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('shipping.manage');
  if (errorResponse) return errorResponse;
  const methods = await db.shippingMethod.findMany({ orderBy: { sortOrder: 'asc' } });
  return NextResponse.json({ methods });
}

export async function POST(req: Request) {
  const { errorResponse } = await requireAdmin('shipping.manage');
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    name: string;
    code: string;
    zone: string;
    description?: string;
    baseFee: number;
    perKgFee: number;
    freeShippingMin?: number | null;
    estimatedDays: string;
  };
  const method = await db.shippingMethod.create({
    data: {
      name: body.name,
      code: body.code.toUpperCase(),
      zone: body.zone,
      description: body.description ?? null,
      baseFee: Number(body.baseFee) || 0,
      perKgFee: Number(body.perKgFee) || 0,
      freeShippingMin: body.freeShippingMin != null ? Number(body.freeShippingMin) : null,
      estimatedDays: body.estimatedDays,
    },
  });
  return NextResponse.json({ method }, { status: 201 });
}

export async function PATCH(req: Request) {
  const { errorResponse } = await requireAdmin('shipping.manage');
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as { id: string; isActive?: boolean; baseFee?: number; perKgFee?: number };
  const method = await db.shippingMethod.update({
    where: { id: body.id },
    data: {
      isActive: body.isActive ?? undefined,
      baseFee: body.baseFee !== undefined ? Number(body.baseFee) : undefined,
      perKgFee: body.perKgFee !== undefined ? Number(body.perKgFee) : undefined,
    },
  });
  return NextResponse.json({ method });
}
