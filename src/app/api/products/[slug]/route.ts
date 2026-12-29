import { NextResponse } from 'next/server';
import { getProductBySlug } from '@/lib/services/products';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const vehicleId = searchParams.get('vehicleId') ?? undefined;
  const product = await getProductBySlug(slug, vehicleId);
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }
  return NextResponse.json({ product });
}
