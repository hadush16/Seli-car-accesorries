import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const [orders, savedVehicles, addresses, wishlists, reviews, tickets] = await Promise.all([
    db.order.findMany({
      where: { userId: user!.id },
      orderBy: { createdAt: 'desc' },
      include: { items: true, shipments: true },
    }),
    db.savedVehicle.findMany({
      where: { userId: user!.id },
      include: { vehicleModel: { include: { vehicle: true } } },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    }),
    db.address.findMany({ where: { userId: user!.id }, orderBy: [{ isDefault: 'desc' }] }),
    db.wishlist.findMany({
      where: { userId: user!.id },
      include: {
        product: {
          include: {
            brand: true,
            category: true,
            images: { take: 1, orderBy: { isPrimary: 'desc' } },
            inventory: true,
          },
        },
      },
    }),
    db.review.findMany({
      where: { userId: user!.id },
      include: { product: { select: { name: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    db.supportTicket.findMany({
      where: { userId: user!.id },
      include: { messages: { where: { isInternal: false }, orderBy: { createdAt: 'asc' } } },
      orderBy: { updatedAt: 'desc' },
    }),
  ]);

  return NextResponse.json({
    profile: user,
    orders,
    savedVehicles,
    addresses,
    wishlists: wishlists.map((w) => ({
      ...w,
      product: {
        ...w.product,
        primaryImage: w.product.images[0]?.url ?? '/images/cat-exterior.png',
        stockQuantity: w.product.inventory?.quantity ?? 0,
      },
    })),
    reviews,
    tickets,
  });
}

export async function PATCH(req: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    name?: string;
    phone?: string;
    preferredCurrency?: string;
    notifyOrderUpdates?: boolean;
    notifyPromotions?: boolean;
  };

  const updated = await db.user.update({
    where: { id: user!.id },
    data: {
      name: body.name ?? undefined,
      phone: body.phone ?? undefined,
      preferredCurrency: body.preferredCurrency ?? undefined,
      notifyOrderUpdates: typeof body.notifyOrderUpdates === 'boolean' ? body.notifyOrderUpdates : undefined,
      notifyPromotions: typeof body.notifyPromotions === 'boolean' ? body.notifyPromotions : undefined,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      preferredCurrency: true,
      notifyOrderUpdates: true,
      notifyPromotions: true,
    },
  });

  return NextResponse.json({ profile: updated });
}
