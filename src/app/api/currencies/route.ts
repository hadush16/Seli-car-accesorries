import { NextResponse } from 'next/server';
import { getEnabledCurrencies } from '@/lib/currency';

export const dynamic = 'force-dynamic';

export async function GET() {
  const currencies = await getEnabledCurrencies();
  return NextResponse.json({ currencies });
}
