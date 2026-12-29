import React, { Suspense } from 'react';
import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { CatalogClient } from '@/components/CatalogClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await db.category.findUnique({ where: { slug } });
  if (!cat) return { title: 'Category Not Found | ApexDrive' };
  return {
    title: cat.metaTitle || `${cat.name} | ApexDrive Automotive`,
    description: cat.metaDescription || cat.description || undefined,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = await db.category.findUnique({ where: { slug } });
  if (!cat) notFound();

  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-950" />}>
      <CatalogClient
        fixedCategorySlug={cat.slug}
        categoryTitle={cat.name}
        categoryDescription={cat.description ?? undefined}
      />
    </Suspense>
  );
}
