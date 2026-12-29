import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('promotions.manage');
  if (errorResponse) return errorResponse;
  const [coupons, banners, subscribers] = await Promise.all([
    db.coupon.findMany({ orderBy: { createdAt: 'desc' } }),
    db.promotionBanner.findMany({ orderBy: [{ placement: 'asc' }, { sortOrder: 'asc' }] }),
    db.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' }, take: 50 }),
  ]);
  return NextResponse.json({ coupons, banners, subscribers });
}

export async function POST(req: Request) {
  const { errorResponse } = await requireAdmin('promotions.manage');
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    kind: 'coupon' | 'banner';
    code?: string;
    description?: string;
    discountType?: string;
    discountValue?: number;
    minOrderAmount?: number;
    title?: string;
    subtitle?: string;
    badgeText?: string;
    imageUrl?: string;
    linkUrl?: string;
    ctaText?: string;
    placement?: string;
  };

  if (body.kind === 'coupon' && body.code) {
    const coupon = await db.coupon.create({
      data: {
        code: body.code.trim().toUpperCase(),
        description: body.description ?? '',
        discountType: body.discountType ?? 'PERCENTAGE',
        discountValue: Number(body.discountValue) || 0,
        minOrderAmount: Number(body.minOrderAmount) || 0,
      },
    });
    return NextResponse.json({ coupon }, { status: 201 });
  }

  if (body.kind === 'banner' && body.title) {
    const banner = await db.promotionBanner.create({
      data: {
        title: body.title,
        subtitle: body.subtitle ?? '',
        badgeText: body.badgeText ?? '',
        imageUrl: body.imageUrl || '/images/hero-performance.png',
        linkUrl: body.linkUrl || '/products',
        ctaText: body.ctaText || 'Shop Now',
        placement: body.placement || 'HERO',
      },
    });
    return NextResponse.json({ banner }, { status: 201 });
  }

  return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
}

export async function DELETE(req: Request) {
  const { errorResponse } = await requireAdmin('promotions.manage');
  if (errorResponse) return errorResponse;
  const { searchParams } = new URL(req.url);
  const kind = searchParams.get('kind');
  const id = searchParams.get('id');
  if (!id || !kind) return NextResponse.json({ error: 'kind and id required' }, { status: 400 });
  if (kind === 'coupon') await db.coupon.delete({ where: { id } });
  if (kind === 'banner') await db.promotionBanner.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
