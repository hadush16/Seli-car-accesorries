import { NextResponse } from 'next/server';
import { checkProductCompatibility } from '@/lib/services/vehicles';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('productId');
  const vehicleId = searchParams.get('vehicleId');
  if (!productId || !vehicleId) {
    return NextResponse.json({ error: 'productId and vehicleId are required' }, { status: 400 });
  }
  const result = await checkProductCompatibility(productId, vehicleId);
  return NextResponse.json(result);
}
