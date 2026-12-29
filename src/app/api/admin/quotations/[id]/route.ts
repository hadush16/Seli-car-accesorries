import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { respondToQuotation, type QuotationResponseItem } from '@/lib/services/quotations';
import { logAudit } from '@/lib/audit';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAdmin('quotations.manage');
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      status?: string;
      adminResponse?: string;
      deliveryEstimate?: string;
      responsePhotos?: string[];
      items?: QuotationResponseItem[];
    };

    const updated = await respondToQuotation(id, body);

    await logAudit({
      actorId: user!.id,
      actorName: user!.name,
      source: 'ADMIN_WEB',
      action: 'RESPOND_QUOTATION',
      entityType: 'Quotation',
      entityId: id,
      meta: { status: updated.status, quoteNumber: updated.quoteNumber, total: updated.estimatedTotal },
    });

    return NextResponse.json({ quotation: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update quotation' },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAdmin('quotations.manage');
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  await db.quotation.delete({ where: { id } });
  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: 'DELETE_QUOTATION',
    entityType: 'Quotation',
    entityId: id,
  });
  return NextResponse.json({ ok: true });
}
