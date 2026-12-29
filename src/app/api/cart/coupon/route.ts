import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = (searchParams.get('code') ?? '').trim().toUpperCase();
  const subtotal = Number(searchParams.get('subtotal') ?? '0');

  if (!code) return NextResponse.json({ error: 'Coupon code required' }, { status: 400 });
  const coupon = await db.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.isActive) {
    return NextResponse.json({ error: 'Invalid or inactive coupon code.' }, { status: 404 });
  }
  const now = new Date();
  if (coupon.expiresAt && coupon.expiresAt < now) {
    return NextResponse.json({ error: 'This coupon has expired.' }, { status: 400 });
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return NextResponse.json({ error: 'Coupon usage limit reached.' }, { status: 400 });
  }
  if (subtotal < coupon.minOrderAmount) {
    return NextResponse.json(
      { error: `Minimum order of $${coupon.minOrderAmount.toFixed(2)} required.` },
      { status: 400 }
    );
  }

  let discountUsd = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discountUsd = (subtotal * coupon.discountValue) / 100;
    if (coupon.maxDiscount) discountUsd = Math.min(discountUsd, coupon.maxDiscount);
  } else if (coupon.discountType === 'FIXED') {
    discountUsd = Math.min(subtotal, coupon.discountValue);
  }

  return NextResponse.json({
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountUsd: Math.round(discountUsd * 100) / 100,
    },
  });
}
