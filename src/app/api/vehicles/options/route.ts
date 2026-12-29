import { NextResponse } from 'next/server';
import { getVehicleOptions } from '@/lib/services/vehicles';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const yearParam = searchParams.get('year');
  const data = await getVehicleOptions({
    make: searchParams.get('make') ?? undefined,
    model: searchParams.get('model') ?? undefined,
    year: yearParam ? Number(yearParam) : undefined,
    generation: searchParams.get('generation') ?? undefined,
    trim: searchParams.get('trim') ?? undefined,
    engine: searchParams.get('engine') ?? undefined,
    transmission: searchParams.get('transmission') ?? undefined,
  });
  return NextResponse.json(data);
}
