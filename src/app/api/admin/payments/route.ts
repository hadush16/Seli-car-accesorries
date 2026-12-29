import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { getEnabledPaymentMethods, setStoreSetting } from '@/lib/services/settings';
import { processRefundDecision } from '@/lib/services/payments';
import { PAYMENT_PROVIDERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('payments.manage');
  if (errorResponse) return errorResponse;

  const [payments, refunds, enabledCodes] = await Promise.all([
    db.payment.findMany({
      include: { order: { select: { orderNumber: true, guestName: true, status: true } } },
      orderBy: { createdAt: 'desc' },
      take: 80,
    }),
    db.refund.findMany({
      include: { order: { select: { orderNumber: true, guestName: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    getEnabledPaymentMethods(),
  ]);

  const providers = PAYMENT_PROVIDERS.map((p) => ({
    ...p,
    enabled: enabledCodes.includes(p.code),
    configured:
      p.requiresEnv.length === 0 || p.requiresEnv.every((k) => Boolean(process.env[k])),
  }));

  return NextResponse.json({ payments, refunds, providers });
}

export async function PATCH(req: Request) {
  const { user, errorResponse } = await requireAdmin('payments.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    enabledMethods?: string[];
    refundId?: string;
    refundDecision?: 'APPROVED' | 'PROCESSED' | 'REJECTED';
    adminNote?: string;
  };

  if (body.enabledMethods) {
    await setStoreSetting(
      'enabled_payment_methods_json',
      JSON.stringify(body.enabledMethods),
      'PAYMENTS'
    );
    return NextResponse.json({ ok: true });
  }

  if (body.refundId && body.refundDecision) {
    const updated = await processRefundDecision({
      refundId: body.refundId,
      decision: body.refundDecision,
      adminNote: body.adminNote,
      actorName: user!.name,
    });
    return NextResponse.json({ refund: updated });
  }

  return NextResponse.json({ error: 'Invalid update payload' }, { status: 400 });
}
