import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { generateInventoryCsv, generateOrdersCsv, type DateRangePreset } from '@/lib/services/analytics';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { errorResponse } = await requireAdmin('analytics.export');
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') ?? 'orders';
  const range = (searchParams.get('range') ?? 'all') as DateRangePreset;

  const csv = type === 'inventory' ? await generateInventoryCsv() : await generateOrdersCsv(range);
  const filename = `apexdrive-${type}-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
