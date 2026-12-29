import { NextResponse } from 'next/server';
import { getVehicleCatalog } from '@/lib/services/vehicles';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const yearParam = searchParams.get('year');
  const vehicles = await getVehicleCatalog({
    make: searchParams.get('make') ?? undefined,
    powertrain: searchParams.get('powertrain') ?? undefined,
    year: yearParam ? Number(yearParam) : undefined,
    q: searchParams.get('q') ?? undefined,
  });
  return NextResponse.json({ vehicles });
}
