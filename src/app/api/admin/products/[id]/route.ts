import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { adjustStock } from '@/lib/services/inventory';
import { logAudit } from '@/lib/audit';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAdmin('products.manage');
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = (await req.json()) as {
    name?: string;
    partNumber?: string | null;
    oemNumber?: string | null;
    manufacturer?: string;
    productType?: string;
    condition?: string;
    yearFrom?: number | null;
    yearTo?: number | null;
    status?: 'PUBLISHED' | 'DRAFT';
    availability?: string;
    description?: string;
    originalPrice?: number;
    sellingPrice?: number;
    stockQuantity?: number;
    isActive?: boolean;
    isFeatured?: boolean;
    isBestSeller?: boolean;
    isNewArrival?: boolean;
    categoryId?: string;
    subcategoryId?: string | null;
    brandId?: string | null;
    warrantyInfo?: string;
    installationType?: string | null;
    installationNotes?: string | null;
    additionalNotes?: string | null;
    videoUrl?: string | null;
    documentUrl?: string | null;
    isUniversalFit?: boolean;
    imageUrl?: string;
    images?: string[];
    fitmentVehicleIds?: string[];
    attributes?: Array<{ name: string; value: string; groupName?: string }>;
  };

  const nextStatus =
    body.status !== undefined ? body.status : body.isActive !== undefined ? (body.isActive ? 'PUBLISHED' : 'DRAFT') : undefined;
  const nextActive =
    body.isActive !== undefined ? body.isActive : body.status !== undefined ? body.status === 'PUBLISHED' : undefined;

  const updated = await db.product.update({
    where: { id },
    data: {
      name: body.name ?? undefined,
      partNumber: body.partNumber !== undefined ? body.partNumber : undefined,
      oemNumber: body.oemNumber !== undefined ? body.oemNumber : undefined,
      manufacturer: body.manufacturer !== undefined ? body.manufacturer.toUpperCase() : undefined,
      productType: body.productType !== undefined ? body.productType.toUpperCase() : undefined,
      condition: body.condition !== undefined ? body.condition.toUpperCase() : undefined,
      yearFrom: body.yearFrom !== undefined ? (body.yearFrom ? Number(body.yearFrom) : null) : undefined,
      yearTo: body.yearTo !== undefined ? (body.yearTo ? Number(body.yearTo) : null) : undefined,
      status: nextStatus,
      availability: body.availability !== undefined ? body.availability : undefined,
      description: body.description ?? undefined,
      shortDescription: body.description ? body.description.slice(0, 140) : undefined,
      originalPrice: body.originalPrice !== undefined ? Number(body.originalPrice) : undefined,
      sellingPrice: body.sellingPrice !== undefined ? Number(body.sellingPrice) : undefined,
      isActive: nextActive,
      isFeatured: body.isFeatured ?? undefined,
      isBestSeller: body.isBestSeller ?? undefined,
      isNewArrival: body.isNewArrival ?? undefined,
      categoryId: body.categoryId ?? undefined,
      subcategoryId: body.subcategoryId !== undefined ? body.subcategoryId || null : undefined,
      brandId: body.brandId !== undefined ? body.brandId || null : undefined,
      warrantyInfo: body.warrantyInfo ?? undefined,
      installationType: body.installationType !== undefined ? body.installationType : undefined,
      installationNotes: body.installationNotes !== undefined ? body.installationNotes : undefined,
      additionalNotes: body.additionalNotes !== undefined ? body.additionalNotes : undefined,
      videoUrl: body.videoUrl !== undefined ? body.videoUrl : undefined,
      documentUrl: body.documentUrl !== undefined ? body.documentUrl : undefined,
      isUniversalFit: body.isUniversalFit ?? undefined,
    },
    include: { inventory: true, category: true, brand: true, images: true },
  });

  if (body.stockQuantity !== undefined) {
    const prev = updated.inventory?.quantity ?? 0;
    const delta = Number(body.stockQuantity) - prev;
    if (delta !== 0) {
      await adjustStock({
        productId: id,
        quantityDelta: delta,
        type: 'ADJUSTMENT',
        actorId: user!.id,
        referenceType: 'ADMIN',
        note: 'Updated from Owner Dashboard',
      });
    }
  }

  if (body.images && body.images.length > 0) {
    await db.productImage.deleteMany({ where: { productId: id } });
    await db.productImage.createMany({
      data: body.images.filter(Boolean).map((url, idx) => ({
        productId: id,
        url,
        altText: updated.name,
        isPrimary: idx === 0,
        sortOrder: idx,
      })),
    });
  } else if (body.imageUrl) {
    await db.productImage.updateMany({ where: { productId: id }, data: { isPrimary: false } });
    await db.productImage.create({
      data: { productId: id, url: body.imageUrl, isPrimary: true, altText: updated.name },
    });
  }

  if (body.fitmentVehicleIds) {
    await db.vehicleFitment.deleteMany({ where: { productId: id } });
    if (body.fitmentVehicleIds.length > 0) {
      await db.vehicleFitment.createMany({
        data: body.fitmentVehicleIds.map((vid) => ({
          productId: id,
          vehicleModelId: vid,
          verified: true,
        })),
      });
    }
  }

  if (body.attributes) {
    await db.productAttribute.deleteMany({ where: { productId: id } });
    const validAttrs = body.attributes.filter((a) => a.name && a.value);
    if (validAttrs.length > 0) {
      await db.productAttribute.createMany({
        data: validAttrs.map((a) => ({
          productId: id,
          name: a.name,
          value: a.value,
          groupName: a.groupName || 'Specifications',
        })),
      });
    }
  }

  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: 'UPDATE_PRODUCT',
    entityType: 'Product',
    entityId: id,
  });

  return NextResponse.json({ product: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireAdmin('products.manage');
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const prod = await db.product.delete({ where: { id } });

  await logAudit({
    actorId: user!.id,
    actorName: user!.name,
    source: 'ADMIN_WEB',
    action: 'DELETE_PRODUCT',
    entityType: 'Product',
    entityId: id,
    meta: { sku: prod.sku, name: prod.name },
  });

  return NextResponse.json({ ok: true });
}
