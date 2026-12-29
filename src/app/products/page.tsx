import React, { Suspense } from 'react';
import { CatalogClient } from '@/components/CatalogClient';

export const dynamic = 'force-dynamic';

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-obsidian-950" />}>
      <CatalogClient />
    </Suspense>
  );
}
