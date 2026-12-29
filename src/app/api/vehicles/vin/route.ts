import { NextResponse } from 'next/server';
import { lookupVehicleByVin } from '@/lib/services/vehicles';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const vin = searchParams.get('vin') ?? '';
  const result = await lookupVehicleByVin(vin);
  return NextResponse.json(result);
}
