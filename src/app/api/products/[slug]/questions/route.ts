import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { emitStoreEvent } from '@/lib/services/events';

const qSchema = z.object({
  authorName: z.string().min(2).max(80),
  question: z.string().min(5).max(1000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const product = await db.product.findUnique({ where: { slug } });
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

  const parsed = qSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid question' }, { status: 400 });
  }

  const user = await getSessionUser();
  const question = await db.productQuestion.create({
    data: {
      productId: product.id,
      userId: user?.id ?? null,
      authorName: user?.name ?? parsed.data.authorName,
      question: parsed.data.question,
    },
  });

  await emitStoreEvent({
    type: 'NEW_SUPPORT',
    title: `Product Question: ${product.sku}`,
    body: `Product: ${product.name}\nFrom: ${question.authorName}\nQ: ${question.question}`,
    dedupeKey: `question:${question.id}`,
  });

  return NextResponse.json({ question });
}
