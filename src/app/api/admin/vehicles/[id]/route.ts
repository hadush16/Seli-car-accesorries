import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { logAudit } from '@/lib/audit';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdmin('vehicles.manage');
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  const vehicle = await db.vehicleModel.findUnique({
    where: { id },
    include: {
      vehicle: true,
      fitments: { include: { product: { select: { id: true, name: true, sku: true } } } },
    },
  });
  if (!vehicle) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ vehicle });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAdmin('vehicles.manage');
  if (errorResponse) return errorResponse;
  const { id } = await context.params;

  const body = (await req.json()) as {
    vehicleName?: string;
    model?: string;
    year?: number;
    yearTo?: number | null;
    generation?: string | null;
    trim?: string | null;
    vehicleType?: string | null;
    powertrainType?: string;
    engine?: string | null;
    engineCapacity?: string | null;
    fuelType?: string | null;
    transmission?: string | null;
    bodyType?: string | null;
    chassisCode?: string | null;
    vinPrefix?: string | null;
    batterySpec?: string | null;
    motorSpec?: string | null;
    batteryCapacity?: string | null;
    rangeInfo?: string | null;
    chargingSpec?: string | null;
    primaryImageUrl?: string | null;
    exteriorImages?: string[];
    interiorImages?: string[];
    specs?: Array<{ group: string; label: string; value: string }>;
    notes?: string | null;
    isPublished?: boolean;
  };

  const updated = await db.vehicleModel.update({
    where: { id },
    data: {
      vehicleName: body.vehicleName !== undefined ? body.vehicleName : undefined,
      model: body.model !== undefined ? body.model.trim() : undefined,
      year: body.year !== undefined ? Number(body.year) : undefined,
      yearTo: body.yearTo !== undefined ? (body.yearTo ? Number(body.yearTo) : null) : undefined,
      generation: body.generation !== undefined ? body.generation : undefined,
      trim: body.trim !== undefined ? body.trim : undefined,
      vehicleType: body.vehicleType !== undefined ? body.vehicleType : undefined,
      powertrainType: body.powertrainType !== undefined ? body.powertrainType : undefined,
      engine: body.engine !== undefined ? body.engine : undefined,
      engineCapacity: body.engineCapacity !== undefined ? body.engineCapacity : undefined,
      fuelType: body.fuelType !== undefined ? body.fuelType : undefined,
      transmission: body.transmission !== undefined ? body.transmission : undefined,
      bodyType: body.bodyType !== undefined ? body.bodyType : undefined,
      chassisCode: body.chassisCode !== undefined ? body.chassisCode?.toUpperCase() || null : undefined,
      vinPrefix: body.vinPrefix !== undefined ? body.vinPrefix?.toUpperCase() || null : undefined,
      batterySpec: body.batterySpec !== undefined ? body.batterySpec : undefined,
      motorSpec: body.motorSpec !== undefined ? body.motorSpec : undefined,
      batteryCapacity: body.batteryCapacity !== undefined ? body.batteryCapacity : undefined,
      rangeInfo: body.rangeInfo !== undefined ? body.rangeInfo : undefined,
      chargingSpec: body.chargingSpec !== undefined ? body.chargingSpec : undefined,
      primaryImageUrl: body.primaryImageUrl !== undefined ? body.primaryImageUrl : undefined,
      exteriorImagesJson: body.exteriorImages ? JSON.stringify(body.exteriorImages.filter(Boolean)) : undefined,
      interiorImagesJson: body.interiorImages ? JSON.stringify(body.interiorImages.filter(Boolean)) : undefined,
      specsJson: body.specs ? JSON.stringify(body.specs.filter((s) => s.label && s.value)) : undefined,
      notes: body.notes !== undefined ? body.notes : undefined,
      isPublished: body.isPublished !== undefined ? body.isPublished : undefined,
    },
    include: { vehicle: true, _count: { select: { fitments: true } } },
  });

  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: 'UPDATE_VEHICLE',
    entityType: 'VehicleModel',
    entityId: id,
  });

  return NextResponse.json({ vehicle: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAdmin('vehicles.manage');
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  await db.vehicleModel.delete({ where: { id } });
  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: 'DELETE_VEHICLE',
    entityType: 'VehicleModel',
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
