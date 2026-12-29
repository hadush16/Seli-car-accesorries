import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { emitStoreEvent } from '@/lib/services/events';
import { getStoreSetting } from '@/lib/services/settings';

const reviewSchema = z.object({
  authorName: z.string().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().min(5).max(1500),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const product = await db.product.findUnique({ where: { slug } });
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  const parsed = reviewSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid review' }, { status: 400 });
  }

  const user = await getSessionUser();
  const review = await db.review.create({
    data: {
      productId: product.id,
      userId: user?.id ?? null,
      authorName: user?.name ?? parsed.data.authorName,
      rating: parsed.data.rating,
      title: parsed.data.title ?? null,
      comment: parsed.data.comment,
      isVerified: Boolean(user),
      isApproved: true,
    },
  });

  const agg = await db.review.aggregate({
    where: { productId: product.id, isApproved: true },
    _avg: { rating: true },
    _count: { id: true },
  });
  await db.product.update({
    where: { id: product.id },
    data: {
      averageRating: Math.round((agg._avg.rating ?? 0) * 10) / 10,
      reviewCount: agg._count.id,
    },
  });

  const notifyReviews = (await getStoreSetting('telegram_notify_reviews', 'true')) === 'true';
  if (notifyReviews) {
    await emitStoreEvent({
      type: 'NEW_REVIEW',
      title: `New ${parsed.data.rating}★ Review`,
      body: `Product: ${product.name}\nBy: ${review.authorName}\n"${review.comment.slice(0, 120)}"`,
      dedupeKey: `review:${review.id}`,
    });
  }

  return NextResponse.json({ review });
}
