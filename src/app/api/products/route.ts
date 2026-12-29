import { NextResponse } from 'next/server';
import { searchProducts } from '@/lib/services/products';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const data = await searchProducts({
    q: searchParams.get('q') ?? undefined,
    manufacturer: searchParams.get('manufacturer') ?? undefined,
    productType: searchParams.get('productType') ?? undefined,
    oem: searchParams.get('oem') ?? undefined,
    year: searchParams.get('year') ? Number(searchParams.get('year')) : undefined,
    category: searchParams.get('category') ?? undefined,
    subcategory: searchParams.get('subcategory') ?? undefined,
    brand: searchParams.get('brand') ?? undefined,
    vehicleId: searchParams.get('vehicleId') ?? undefined,
    onlyCompatible: searchParams.get('onlyCompatible') === 'true',
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    inStock: searchParams.get('inStock') === 'true',
    minRating: searchParams.get('minRating') ? Number(searchParams.get('minRating')) : undefined,
    condition: searchParams.get('condition') ?? undefined,
    onSale: searchParams.get('onSale') === 'true',
    color: searchParams.get('color') ?? undefined,
    material: searchParams.get('material') ?? undefined,
    installationType: searchParams.get('installationType') ?? undefined,
    featured: searchParams.get('featured') === 'true',
    bestSeller: searchParams.get('bestSeller') === 'true',
    newArrival: searchParams.get('newArrival') === 'true',
    sort: searchParams.get('sort') ?? undefined,
    page: searchParams.get('page') ? Number(searchParams.get('page')) : 1,
    limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : 12,
  });
  return NextResponse.json(data);
}
