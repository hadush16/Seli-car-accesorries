import { NextResponse } from 'next/server';
import { getVehicleBySlug } from '@/lib/services/vehicles';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const vehicle = await getVehicleBySlug(slug);
  if (!vehicle) {
    return NextResponse.json({ error: 'Vehicle model not found' }, { status: 404 });
  }
  return NextResponse.json({ vehicle });
}
