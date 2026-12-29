import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;
  const { productId } = (await req.json()) as { productId?: string };
  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 });

  const existing = await db.wishlist.findUnique({
    where: { userId_productId: { userId: user!.id, productId } },
  });
  if (existing) {
    await db.wishlist.delete({ where: { id: existing.id } });
    return NextResponse.json({ saved: false });
  }
  await db.wishlist.create({ data: { userId: user!.id, productId } });
  return NextResponse.json({ saved: true });
}
