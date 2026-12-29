import React from 'react';
import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { ProductDetailClient } from '@/components/ProductDetailClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await db.product.findUnique({ where: { slug } });
  if (!p) return { title: 'Product Not Found | ApexDrive' };
  return {
    title: p.metaTitle || `${p.name} | ApexDrive Automotive`,
    description: p.metaDescription || p.shortDescription || p.description.slice(0, 155),
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = await db.product.findUnique({
    where: { slug },
    include: { brand: true, images: { take: 1 }, inventory: true },
  });

  const jsonLd = p
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.name,
        sku: p.sku,
        description: p.description,
        image: p.images[0]?.url,
        brand: { '@type': 'Brand', name: p.brand?.name ?? 'ApexDrive' },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'USD',
          price: p.sellingPrice,
          availability:
            (p.inventory?.quantity ?? 0) > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: p.averageRating || 4.8,
          reviewCount: Math.max(1, p.reviewCount),
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetailClient slug={slug} />
    </>
  );
}
