import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  let products: Array<{ slug: string; updatedAt: Date }> = [];
  let categories: Array<{ slug: string; updatedAt: Date }> = [];
  let articles: Array<{ slug: string; updatedAt: Date }> = [];
  let vehicles: Array<{ slug: string; updatedAt: Date }> = [];

  try {
    [products, categories, articles, vehicles] = await Promise.all([
      db.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      db.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      db.article.findMany({ where: { status: 'PUBLISHED' }, select: { slug: true, updatedAt: true } }),
      db.vehicleModel.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true } }),
    ]);
  } catch {
    // initial build without DB
  }

  return [
    { url: `${baseUrl}/`, lastModified: new Date() },
    { url: `${baseUrl}/suzuki`, lastModified: new Date() },
    { url: `${baseUrl}/byd`, lastModified: new Date() },
    { url: `${baseUrl}/vehicles`, lastModified: new Date() },
    { url: `${baseUrl}/products`, lastModified: new Date() },
    { url: `${baseUrl}/quotations`, lastModified: new Date() },
    { url: `${baseUrl}/guides`, lastModified: new Date() },
    { url: `${baseUrl}/about`, lastModified: new Date() },
    { url: `${baseUrl}/contact`, lastModified: new Date() },
    { url: `${baseUrl}/support`, lastModified: new Date() },
    { url: `${baseUrl}/orders/track`, lastModified: new Date() },
    ...vehicles.map((v) => ({ url: `${baseUrl}/vehicles/${v.slug}`, lastModified: v.updatedAt })),
    ...categories.map((c) => ({ url: `${baseUrl}/categories/${c.slug}`, lastModified: c.updatedAt })),
    ...products.map((p) => ({ url: `${baseUrl}/products/${p.slug}`, lastModified: p.updatedAt })),
    ...articles.map((a) => ({ url: `${baseUrl}/guides/${a.slug}`, lastModified: a.updatedAt })),
  ];
}
