import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser, getClientIp } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { createOrder } from '@/lib/services/orders';

const checkoutSchema = z.object({
  customerName: z.string().min(2).max(100),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(5).max(30),
  addressLine1: z.string().min(4).max(200),
  addressLine2: z.string().optional(),
  city: z.string().min(2).max(80),
  state: z.string().optional(),
  country: z.string().min(2).max(80),
  postalCode: z.string().optional(),
  shippingMethodId: z.string().optional(),
  paymentMethod: z.string().min(2),
  couponCode: z.string().optional(),
  currency: z.string().default('USD'),
  notes: z.string().max(1000).optional(),
  selectedVehicleSnapshot: z.record(z.unknown()).nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(100),
        fitmentNote: z.string().optional(),
      })
    )
    .min(1),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`checkout:${ip}`, 20, 60_000).allowed) {
    return NextResponse.json({ error: 'Too many checkout attempts. Please wait a moment.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid checkout details' },
        { status: 400 }
      );
    }

    const user = await getSessionUser();
    const order = await createOrder({
      ...parsed.data,
      userId: user?.id ?? null,
      source: 'WEB',
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Checkout failed.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
