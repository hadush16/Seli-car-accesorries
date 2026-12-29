import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/utils';
import { logAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { errorResponse } = await requireAdmin('vehicles.manage');
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const make = searchParams.get('make');

  const vehicles = await db.vehicleModel.findMany({
    where: make ? { vehicle: { make } } : undefined,
    include: { vehicle: true, _count: { select: { fitments: true } } },
    orderBy: [{ vehicle: { make: 'asc' } }, { year: 'desc' }, { model: 'asc' }],
  });
  return NextResponse.json({ vehicles });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAdmin('vehicles.manage');
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as {
      make: string;
      vehicleName?: string;
      model: string;
      year: number;
      yearTo?: number | null;
      generation?: string;
      trim?: string;
      vehicleType?: string;
      powertrainType?: string;
      engine?: string;
      engineCapacity?: string;
      fuelType?: string;
      transmission?: string;
      bodyType?: string;
      chassisCode?: string;
      vinPrefix?: string;
      batterySpec?: string;
      motorSpec?: string;
      batteryCapacity?: string;
      rangeInfo?: string;
      chargingSpec?: string;
      primaryImageUrl?: string;
      exteriorImages?: string[];
      interiorImages?: string[];
      specs?: Array<{ group: string; label: string; value: string }>;
      notes?: string;
      isPublished?: boolean;
    };

    const makeName = body.make.trim();
    const veh = await db.vehicle.upsert({
      where: { make: makeName },
      update: {},
      create: { make: makeName, slug: slugify(makeName) },
    });

    const baseSlug = slugify(`${makeName}-${body.model}-${body.year}-${body.generation || body.trim || ''}`);
    const existingSlug = await db.vehicleModel.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const extImages = body.exteriorImages?.filter(Boolean) ?? [];
    const intImages = body.interiorImages?.filter(Boolean) ?? [];
    const primary = body.primaryImageUrl || extImages[0] || '/images/cat-exterior.png';

    const created = await db.vehicleModel.create({
      data: {
        vehicleId: veh.id,
        slug,
        vehicleName: body.vehicleName?.trim() || `${makeName} ${body.model.trim()} ${body.year}`,
        model: body.model.trim(),
        year: Number(body.year),
        yearTo: body.yearTo ? Number(body.yearTo) : null,
        generation: body.generation?.trim() || null,
        trim: body.trim?.trim() || null,
        vehicleType: body.vehicleType?.trim() || null,
        powertrainType: body.powertrainType || (makeName.toUpperCase() === 'BYD' ? 'BEV' : 'ICE'),
        engine: body.engine?.trim() || null,
        engineCapacity: body.engineCapacity?.trim() || null,
        fuelType: body.fuelType?.trim() || null,
        transmission: body.transmission?.trim() || null,
        bodyType: body.bodyType?.trim() || null,
        chassisCode: body.chassisCode?.trim().toUpperCase() || null,
        vinPrefix: body.vinPrefix?.trim().toUpperCase() || null,
        batterySpec: body.batterySpec?.trim() || null,
        motorSpec: body.motorSpec?.trim() || null,
        batteryCapacity: body.batteryCapacity?.trim() || null,
        rangeInfo: body.rangeInfo?.trim() || null,
        chargingSpec: body.chargingSpec?.trim() || null,
        primaryImageUrl: primary,
        exteriorImagesJson: extImages.length ? JSON.stringify(extImages) : JSON.stringify([primary]),
        interiorImagesJson: intImages.length ? JSON.stringify(intImages) : null,
        specsJson: body.specs?.length ? JSON.stringify(body.specs.filter((s) => s.label && s.value)) : null,
        notes: body.notes?.trim() || null,
        isPublished: body.isPublished !== false,
      },
      include: { vehicle: true, _count: { select: { fitments: true } } },
    });

    await logAudit({
      actorId: user!.id,
      actorName: user!.name,
      source: 'ADMIN_WEB',
      action: 'CREATE_VEHICLE',
      entityType: 'VehicleModel',
      entityId: created.id,
      meta: { make: makeName, model: created.model, year: created.year },
    });

    return NextResponse.json({ vehicle: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create vehicle' },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  const { user, errorResponse } = await requireAdmin('vehicles.manage');
  if (errorResponse) return errorResponse;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  const deleted = await db.vehicleModel.delete({ where: { id } });
  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: 'DELETE_VEHICLE',
    entityType: 'VehicleModel',
    entityId: id,
    meta: { model: deleted.model, year: deleted.year },
  });
  return NextResponse.json({ ok: true });
}
