import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getSalesAnalytics, type DateRangePreset } from '@/lib/services/analytics';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { errorResponse } = await requireAdmin('dashboard.view');
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const preset = (searchParams.get('range') ?? 'all') as DateRangePreset;
  const data = await getSalesAnalytics(preset);
  return NextResponse.json(data);
}
