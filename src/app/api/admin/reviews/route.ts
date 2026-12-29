import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('reviews.manage');
  if (errorResponse) return errorResponse;
  const [reviews, questions] = await Promise.all([
    db.review.findMany({
      include: { product: { select: { name: true, sku: true } } },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
    db.productQuestion.findMany({
      include: { product: { select: { name: true, sku: true } } },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
  ]);
  return NextResponse.json({ reviews, questions });
}

export async function PATCH(req: Request) {
  const { user, errorResponse } = await requireAdmin('reviews.manage');
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    kind: 'review' | 'question';
    id: string;
    isApproved?: boolean;
    answer?: string;
  };
  if (body.kind === 'review') {
    const rev = await db.review.update({
      where: { id: body.id },
      data: { isApproved: Boolean(body.isApproved) },
    });
    return NextResponse.json({ review: rev });
  }
  const q = await db.productQuestion.update({
    where: { id: body.id },
    data: { answer: body.answer, answeredBy: user!.name, answeredAt: new Date() },
  });
  return NextResponse.json({ question: q });
}

export async function DELETE(req: Request) {
  const { errorResponse } = await requireAdmin('reviews.manage');
  if (errorResponse) return errorResponse;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  await db.review.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
