import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { logAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user, errorResponse } = await requireAdmin('settings.manage');
  if (errorResponse) return errorResponse;

  if (user!.roleName !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Only SUPER_ADMIN may export database backups.' }, { status: 403 });
  }

  const [
    vehicles,
    vehicleModels,
    categories,
    brands,
    products,
    inventory,
    orders,
    quotations,
    storeSettings,
    articles,
    faqs,
    testimonials,
  ] = await Promise.all([
    db.vehicle.findMany(),
    db.vehicleModel.findMany(),
    db.category.findMany(),
    db.brand.findMany(),
    db.product.findMany({ include: { images: true, attributes: true, fitments: true } }),
    db.inventory.findMany(),
    db.order.findMany({ include: { items: true, statusHistory: true } }),
    db.quotation.findMany({ include: { items: true } }),
    db.storeSetting.findMany(),
    db.article.findMany(),
    db.faq.findMany(),
    db.testimonial.findMany(),
  ]);

  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: 'DATABASE_BACKUP_EXPORT',
    entityType: 'System',
  });

  const payload = {
    exportedAt: new Date().toISOString(),
    store: 'SELI SUZUKI AND BYD SPARE PARTS',
    counts: {
      vehicles: vehicles.length,
      vehicleModels: vehicleModels.length,
      categories: categories.length,
      brands: brands.length,
      products: products.length,
      orders: orders.length,
      quotations: quotations.length,
    },
    data: {
      vehicles,
      vehicleModels,
      categories,
      brands,
      products,
      inventory,
      orders,
      quotations,
      storeSettings,
      articles,
      faqs,
      testimonials,
    },
  };

  const fileName = `seli-backup-${new Date().toISOString().slice(0, 10)}.json`;
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="${fileName}"`,
    },
  });
}
