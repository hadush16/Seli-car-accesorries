import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getStoreSettings, setStoreSetting } from '@/lib/services/settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('settings.manage');
  if (errorResponse) return errorResponse;

  const [settings, currencies, adminUsers, auditLogs] = await Promise.all([
    getStoreSettings(),
    db.currencyRate.findMany({ orderBy: [{ isDefault: 'desc' }, { code: 'asc' }] }),
    db.adminUser.findMany({
      include: { user: { select: { name: true, email: true } }, role: true },
    }),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
  ]);

  return NextResponse.json({ settings, currencies, adminUsers, auditLogs });
}

export async function PATCH(req: Request) {
  const { errorResponse } = await requireAdmin('settings.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    settings?: Record<string, string>;
    currencies?: Array<{ code: string; rateToUsd: number; isEnabled: boolean; isDefault?: boolean }>;
  };

  if (body.settings) {
    for (const [key, value] of Object.entries(body.settings)) {
      await setStoreSetting(key, String(value));
    }
  }

  if (body.currencies) {
    for (const c of body.currencies) {
      await db.currencyRate.update({
        where: { code: c.code },
        data: {
          rateToUsd: Number(c.rateToUsd) || 1,
          isEnabled: Boolean(c.isEnabled),
          isDefault: Boolean(c.isDefault),
        },
      });
    }
  }

  return NextResponse.json({ ok: true });
}
