import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET() {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;
  const saved = await db.savedVehicle.findMany({
    where: { userId: user!.id },
    include: { vehicleModel: { include: { vehicle: true } } },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
  return NextResponse.json({ savedVehicles: saved });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    vehicleModelId: string;
    nickname?: string;
    vin?: string;
    isDefault?: boolean;
  };
  if (!body.vehicleModelId) {
    return NextResponse.json({ error: 'vehicleModelId required' }, { status: 400 });
  }
  if (body.isDefault) {
    await db.savedVehicle.updateMany({ where: { userId: user!.id }, data: { isDefault: false } });
  }
  const existing = await db.savedVehicle.findFirst({
    where: { userId: user!.id, vehicleModelId: body.vehicleModelId },
  });
  const saved = existing
    ? await db.savedVehicle.update({
        where: { id: existing.id },
        data: { nickname: body.nickname ?? existing.nickname, vin: body.vin ?? existing.vin, isDefault: body.isDefault ?? existing.isDefault },
        include: { vehicleModel: { include: { vehicle: true } } },
      })
    : await db.savedVehicle.create({
        data: {
          userId: user!.id,
          vehicleModelId: body.vehicleModelId,
          nickname: body.nickname ?? null,
          vin: body.vin ?? null,
          isDefault: Boolean(body.isDefault),
        },
        include: { vehicleModel: { include: { vehicle: true } } },
      });
  return NextResponse.json({ savedVehicle: saved }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  await db.savedVehicle.deleteMany({ where: { id, userId: user!.id } });
  return NextResponse.json({ ok: true });
}
