import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/utils';
import { logAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { errorResponse } = await requireAdmin('products.manage');
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') ?? '').trim();
  const manufacturer = searchParams.get('manufacturer');
  const status = searchParams.get('status');

  const products = await db.product.findMany({
    where: {
      ...(manufacturer ? { manufacturer } : {}),
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q } },
              { sku: { contains: q } },
              { partNumber: { contains: q } },
              { oemNumber: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      category: true,
      subcategory: true,
      brand: true,
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      attributes: true,
      inventory: true,
      fitments: { include: { vehicleModel: { include: { vehicle: true } } } },
    },
    orderBy: { createdAt: 'desc' },
    take: 250,
  });
  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAdmin('products.manage');
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as {
      name: string;
      sku: string;
      partNumber?: string;
      oemNumber?: string;
      manufacturer?: string;
      productType?: string;
      condition?: string;
      yearFrom?: number | null;
      yearTo?: number | null;
      status?: 'PUBLISHED' | 'DRAFT';
      availability?: string;
      description: string;
      categoryId: string;
      subcategoryId?: string | null;
      brandId?: string | null;
      originalPrice: number;
      sellingPrice: number;
      stockQuantity: number;
      minStockLevel?: number;
      imageUrl?: string;
      images?: string[];
      videoUrl?: string;
      documentUrl?: string;
      color?: string;
      material?: string;
      weightKg?: number;
      dimensions?: string;
      installationType?: string;
      installationNotes?: string;
      additionalNotes?: string;
      warrantyInfo?: string;
      isUniversalFit?: boolean;
      isFeatured?: boolean;
      isBestSeller?: boolean;
      isNewArrival?: boolean;
      fitmentVehicleIds?: string[];
      attributes?: Array<{ name: string; value: string; groupName?: string }>;
    };

    const sku = body.sku.trim().toUpperCase();
    const isPublished = body.status !== 'DRAFT';
    const qty = Math.max(0, Number(body.stockQuantity) || 0);
    const availability =
      body.availability || (qty === 0 ? 'OUT_OF_STOCK' : qty <= 5 ? 'LOW_STOCK' : 'IN_STOCK');

    const imgList = (body.images?.length ? body.images : body.imageUrl ? [body.imageUrl] : []).filter(Boolean);
    if (imgList.length === 0) imgList.push('/images/cat-maintenance.png');

    const created = await db.product.create({
      data: {
        name: body.name.trim(),
        slug: slugify(`${body.name}-${sku}`),
        sku,
        partNumber: body.partNumber?.trim() || null,
        oemNumber: body.oemNumber?.trim() || null,
        manufacturer: (body.manufacturer || 'SUZUKI').toUpperCase(),
        productType: (body.productType || 'GENUINE').toUpperCase(),
        condition: (body.condition || 'NEW').toUpperCase(),
        yearFrom: body.yearFrom ? Number(body.yearFrom) : null,
        yearTo: body.yearTo ? Number(body.yearTo) : null,
        status: isPublished ? 'PUBLISHED' : 'DRAFT',
        availability,
        isActive: isPublished,
        shortDescription: body.description.slice(0, 140),
        description: body.description,
        categoryId: body.categoryId,
        subcategoryId: body.subcategoryId || null,
        brandId: body.brandId || null,
        originalPrice: Number(body.originalPrice),
        sellingPrice: Number(body.sellingPrice),
        color: body.color || null,
        material: body.material || null,
        weightKg: body.weightKg ? Number(body.weightKg) : null,
        dimensions: body.dimensions || null,
        installationType: body.installationType || null,
        installationNotes: body.installationNotes || null,
        additionalNotes: body.additionalNotes || null,
        warrantyInfo: body.warrantyInfo || '1-Year Standard Warranty',
        videoUrl: body.videoUrl || null,
        documentUrl: body.documentUrl || null,
        isUniversalFit: Boolean(body.isUniversalFit),
        isFeatured: Boolean(body.isFeatured),
        isBestSeller: Boolean(body.isBestSeller),
        isNewArrival: Boolean(body.isNewArrival),
        images: {
          create: imgList.map((url, idx) => ({
            url,
            altText: body.name,
            isPrimary: idx === 0,
            sortOrder: idx,
          })),
        },
        attributes: body.attributes?.length
          ? {
              create: body.attributes
                .filter((a) => a.name && a.value)
                .map((a) => ({
                  name: a.name,
                  value: a.value,
                  groupName: a.groupName || 'Specifications',
                })),
            }
          : undefined,
        inventory: {
          create: {
            quantity: qty,
            minStockLevel: Number(body.minStockLevel) || 5,
          },
        },
        fitments: body.fitmentVehicleIds?.length
          ? {
              create: body.fitmentVehicleIds.map((vid) => ({
                vehicleModelId: vid,
                verified: true,
              })),
            }
          : undefined,
      },
      include: { category: true, subcategory: true, brand: true, images: true, inventory: true, fitments: true, attributes: true },
    });

    await logAudit({
      actorId: user!.id,
      actorName: user!.name,
      source: 'ADMIN_WEB',
      action: 'CREATE_PRODUCT',
      entityType: 'Product',
      entityId: created.id,
      meta: { sku: created.sku, name: created.name, status: created.status },
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create product' },
      { status: 400 }
    );
  }
}
