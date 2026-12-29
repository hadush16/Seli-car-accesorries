import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getStoreSettings } from '@/lib/services/settings';
import { getEnabledCurrencies } from '@/lib/currency';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [
    settings,
    currencies,
    banners,
    categories,
    brands,
    bestSellers,
    newArrivals,
    specialOffersRaw,
    reviews,
    testimonials,
    articles,
    faqs,
    suzukiVehicles,
    bydVehicles,
    totalProducts,
  ] = await Promise.all([
    getStoreSettings(),
    getEnabledCurrencies(),
    db.promotionBanner.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    db.category.findMany({
      where: { parentId: null, isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
        _count: { select: { products: true } },
      },
    }),
    db.brand.findMany({ where: { isActive: true, isFeatured: true }, orderBy: { name: 'asc' } }),
    db.product.findMany({
      where: { isActive: true, isBestSeller: true },
      take: 8,
      orderBy: { soldCount: 'desc' },
      include: {
        brand: true,
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        inventory: true,
      },
    }),
    db.product.findMany({
      where: { isActive: true, isNewArrival: true },
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        brand: true,
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        inventory: true,
      },
    }),
    db.product.findMany({
      where: { isActive: true },
      take: 24,
      include: {
        brand: true,
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        inventory: true,
      },
    }),
    db.review.findMany({
      where: { isApproved: true },
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: { product: { select: { name: true, slug: true } } },
    }),
    db.testimonial.findMany({
      where: { isActive: true },
      take: 6,
      orderBy: { createdAt: 'desc' },
    }),
    db.article.findMany({
      where: { status: 'PUBLISHED' },
      take: 3,
      orderBy: { publishedAt: 'desc' },
    }),
    db.faq.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      take: 8,
    }),
    db.vehicleModel.findMany({
      where: { isPublished: true, vehicle: { make: 'Suzuki' } },
      include: { vehicle: true, _count: { select: { fitments: true } } },
      orderBy: { year: 'desc' },
      take: 8,
    }),
    db.vehicleModel.findMany({
      where: { isPublished: true, vehicle: { make: 'BYD' } },
      include: { vehicle: true, _count: { select: { fitments: true } } },
      orderBy: { year: 'desc' },
      take: 8,
    }),
    db.product.count({ where: { isActive: true } }),
  ]);

  const shapeProduct = (p: (typeof bestSellers)[number]) => ({
    ...p,
    primaryImage: p.images[0]?.url ?? '/images/cat-exterior.png',
    stockQuantity: p.inventory?.quantity ?? 0,
    discountPercent:
      p.originalPrice > p.sellingPrice
        ? Math.round(((p.originalPrice - p.sellingPrice) / p.originalPrice) * 100)
        : 0,
  });

  const specialOffers = specialOffersRaw
    .map(shapeProduct)
    .filter((p) => p.discountPercent > 0)
    .sort((a, b) => b.discountPercent - a.discountPercent)
    .slice(0, 8);

  return NextResponse.json({
    settings,
    currencies,
    banners,
    categories,
    brands,
    bestSellers: bestSellers.map(shapeProduct),
    newArrivals: newArrivals.map(shapeProduct),
    specialOffers,
    reviews,
    testimonials,
    articles,
    faqs,
    suzukiVehicles,
    bydVehicles,
    counts: {
      totalProducts,
      suzukiModels: suzukiVehicles.length,
      bydModels: bydVehicles.length,
    },
  });
}
