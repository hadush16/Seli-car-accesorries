import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';

export interface ProductQueryOptions {
  q?: string;
  manufacturer?: string; // SUZUKI, BYD, BOTH
  productType?: string; // GENUINE, OEM, AFTERMARKET
  oem?: string;
  year?: number;
  category?: string; // slug or id
  subcategory?: string;
  brand?: string; // slug or id or comma list
  vehicleId?: string;
  onlyCompatible?: boolean;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  minRating?: number;
  condition?: string;
  onSale?: boolean;
  color?: string;
  material?: string;
  installationType?: string;
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
  includeInactive?: boolean;
}

export async function searchProducts(opts: ProductQueryOptions) {
  const page = Math.max(1, opts.page ?? 1);
  const limit = Math.min(60, Math.max(1, opts.limit ?? 12));
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {};
  if (!opts.includeInactive) where.isActive = true;

  const andClauses: Prisma.ProductWhereInput[] = [];

  if (opts.q && opts.q.trim()) {
    const q = opts.q.trim();
    andClauses.push({
      OR: [
        { name: { contains: q } },
        { sku: { contains: q } },
        { partNumber: { contains: q } },
        { oemNumber: { contains: q } },
        { description: { contains: q } },
        { shortDescription: { contains: q } },
        { brand: { name: { contains: q } } },
        { category: { name: { contains: q } } },
        {
          fitments: {
            some: {
              vehicleModel: {
                OR: [
                  { model: { contains: q } },
                  { vehicle: { make: { contains: q } } },
                ],
              },
            },
          },
        },
      ],
    });

    // If query contains a 4-digit year, include year match
    const yearMatch = q.match(/\b(19|20)\d{2}\b/);
    if (yearMatch) {
      const y = Number(yearMatch[0]);
      andClauses[andClauses.length - 1].OR?.push({
        fitments: { some: { vehicleModel: { year: y } } },
      });
    }
  }

  if (opts.category) {
    andClauses.push({
      OR: [
        { category: { slug: opts.category } },
        { categoryId: opts.category },
        { subcategory: { slug: opts.category } },
        { subcategoryId: opts.category },
      ],
    });
  }

  if (opts.subcategory) {
    andClauses.push({
      OR: [{ subcategory: { slug: opts.subcategory } }, { subcategoryId: opts.subcategory }],
    });
  }

  if (opts.brand) {
    const parts = opts.brand.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) {
      andClauses.push({
        OR: [{ brand: { slug: { in: parts } } }, { brandId: { in: parts } }],
      });
    }
  }

  if (opts.vehicleId && opts.onlyCompatible) {
    andClauses.push({
      OR: [
        { isUniversalFit: true },
        {
          fitments: {
            some: {
              vehicleModelId: opts.vehicleId,
              verified: true,
            },
          },
        },
      ],
    });
  }

  if (typeof opts.minPrice === 'number' && !Number.isNaN(opts.minPrice)) {
    andClauses.push({ sellingPrice: { gte: opts.minPrice } });
  }
  if (typeof opts.maxPrice === 'number' && !Number.isNaN(opts.maxPrice)) {
    andClauses.push({ sellingPrice: { lte: opts.maxPrice } });
  }
  if (opts.inStock) {
    andClauses.push({ inventory: { quantity: { gt: 0 } } });
  }
  if (typeof opts.minRating === 'number' && opts.minRating > 0) {
    andClauses.push({ averageRating: { gte: opts.minRating } });
  }
  if (opts.condition) {
    andClauses.push({ condition: opts.condition });
  }
  if (opts.manufacturer) {
    const m = opts.manufacturer.toUpperCase();
    if (m === 'SUZUKI' || m === 'BYD') {
      andClauses.push({ OR: [{ manufacturer: m }, { manufacturer: 'BOTH' }] });
    }
  }
  if (opts.productType) {
    andClauses.push({ productType: opts.productType.toUpperCase() });
  }
  if (opts.oem && opts.oem.trim()) {
    const oem = opts.oem.trim();
    andClauses.push({
      OR: [{ oemNumber: { contains: oem } }, { partNumber: { contains: oem } }, { sku: { contains: oem } }],
    });
  }
  if (typeof opts.year === 'number' && !Number.isNaN(opts.year)) {
    andClauses.push({
      OR: [
        { AND: [{ yearFrom: { lte: opts.year } }, { yearTo: { gte: opts.year } }] },
        { fitments: { some: { vehicleModel: { year: opts.year } } } },
      ],
    });
  }
  if (opts.color) {
    andClauses.push({ color: { contains: opts.color } });
  }
  if (opts.material) {
    andClauses.push({ material: { contains: opts.material } });
  }
  if (opts.installationType) {
    andClauses.push({ installationType: opts.installationType });
  }
  if (opts.featured) andClauses.push({ isFeatured: true });
  if (opts.bestSeller) andClauses.push({ isBestSeller: true });
  if (opts.newArrival) andClauses.push({ isNewArrival: true });

  if (andClauses.length > 0) where.AND = andClauses;

  let orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
  switch (opts.sort) {
    case 'price_asc':
      orderBy = [{ sellingPrice: 'asc' }];
      break;
    case 'price_desc':
      orderBy = [{ sellingPrice: 'desc' }];
      break;
    case 'best_selling':
      orderBy = [{ soldCount: 'desc' }, { averageRating: 'desc' }];
      break;
    case 'newest':
      orderBy = [{ createdAt: 'desc' }];
      break;
    case 'rating':
      orderBy = [{ averageRating: 'desc' }, { reviewCount: 'desc' }];
      break;
    case 'popular':
      orderBy = [{ viewCount: 'desc' }, { soldCount: 'desc' }];
      break;
    case 'discount':
      orderBy = [{ originalPrice: 'desc' }, { sellingPrice: 'asc' }];
      break;
  }

  const [items, total] = await Promise.all([
    db.product.findMany({
      where,
      orderBy,
      skip: opts.onSale ? 0 : skip,
      take: opts.onSale ? 200 : limit,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        inventory: true,
        fitments: opts.vehicleId
          ? { where: { vehicleModelId: opts.vehicleId } }
          : { select: { id: true, vehicleModelId: true, verified: true } },
      },
    }),
    db.product.count({ where }),
  ]);

  let finalItems = items.map((p) => {
    const discountPercent =
      p.originalPrice > p.sellingPrice
        ? Math.round(((p.originalPrice - p.sellingPrice) / p.originalPrice) * 100)
        : 0;

    let compatibility: 'COMPATIBLE' | 'UNIVERSAL' | 'INCOMPATIBLE' | 'UNKNOWN' | undefined;
    if (opts.vehicleId) {
      if (p.isUniversalFit) {
        compatibility = 'UNIVERSAL';
      } else {
        const match = p.fitments.find((f) => f.vehicleModelId === opts.vehicleId);
        if (match?.verified) compatibility = 'COMPATIBLE';
        else if (match) compatibility = 'UNKNOWN';
        else if (p.fitments.length === 0) {
          compatibility = 'INCOMPATIBLE';
        } else {
          compatibility = 'INCOMPATIBLE';
        }
      }
    }

    return {
      ...p,
      discountPercent,
      stockQuantity: p.inventory?.quantity ?? 0,
      minStockLevel: p.inventory?.minStockLevel ?? 5,
      primaryImage: p.images[0]?.url ?? '/images/cat-exterior.png',
      compatibility,
    };
  });

  if (opts.onSale) {
    finalItems = finalItems.filter((p) => p.discountPercent > 0);
  }
  if (opts.sort === 'discount') {
    finalItems.sort((a, b) => b.discountPercent - a.discountPercent);
  }

  const totalFinal = opts.onSale ? finalItems.length : total;
  const paged = opts.onSale ? finalItems.slice(skip, skip + limit) : finalItems;

  return {
    items: paged,
    total: totalFinal,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(totalFinal / limit)),
  };
}

export async function getProductBySlug(slug: string, vehicleId?: string) {
  const product = await db.product.findUnique({
    where: { slug },
    include: {
      category: true,
      subcategory: true,
      brand: true,
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      attributes: { orderBy: { groupName: 'asc' } },
      inventory: true,
      fitments: {
        include: {
          vehicleModel: { include: { vehicle: true } },
        },
      },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: 'desc' },
      },
      questions: {
        where: { isPublic: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!product) return null;

  // Increment view count asynchronously
  db.product
    .update({ where: { id: product.id }, data: { viewCount: { increment: 1 } } })
    .catch(() => {});

  const [relatedRaw, frequentlyRaw] = await Promise.all([
    db.product.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true,
      },
      take: 4,
      orderBy: { soldCount: 'desc' },
      include: {
        brand: true,
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        inventory: true,
      },
    }),
    db.product.findMany({
      where: {
        id: { not: product.id },
        isActive: true,
        categoryId: { not: product.categoryId },
      },
      take: 3,
      orderBy: [{ isBestSeller: 'desc' }, { soldCount: 'desc' }],
      include: {
        brand: true,
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        inventory: true,
      },
    }),
  ]);

  let compatibilityStatus: 'COMPATIBLE' | 'UNIVERSAL' | 'INCOMPATIBLE' | 'UNKNOWN' | null = null;
  let compatibilityNote: string | null = null;

  if (vehicleId) {
    if (product.isUniversalFit) {
      compatibilityStatus = 'UNIVERSAL';
      compatibilityNote = 'Universal fit — verify product dimensions before installation.';
    } else {
      const m = product.fitments.find((f) => f.vehicleModelId === vehicleId);
      if (m?.verified) {
        compatibilityStatus = 'COMPATIBLE';
        compatibilityNote = m.fitmentNotes ?? 'Verified exact fitment for your selected vehicle.';
      } else if (m) {
        compatibilityStatus = 'UNKNOWN';
        compatibilityNote = 'Fitment record pending final verification. Confirm with support.';
      } else if (product.fitments.length === 0) {
        compatibilityStatus = 'UNKNOWN';
        compatibilityNote =
          'No vehicle fitment data recorded yet. Contact support with your VIN before ordering.';
      } else {
        compatibilityStatus = 'INCOMPATIBLE';
        compatibilityNote = 'Not listed as compatible with your currently selected vehicle.';
      }
    }
  }

  return {
    ...product,
    stockQuantity: product.inventory?.quantity ?? 0,
    minStockLevel: product.inventory?.minStockLevel ?? 5,
    primaryImage: product.images[0]?.url ?? '/images/cat-exterior.png',
    discountPercent:
      product.originalPrice > product.sellingPrice
        ? Math.round(((product.originalPrice - product.sellingPrice) / product.originalPrice) * 100)
        : 0,
    compatibilityStatus,
    compatibilityNote,
    relatedProducts: relatedRaw.map((r) => ({
      ...r,
      stockQuantity: r.inventory?.quantity ?? 0,
      primaryImage: r.images[0]?.url ?? '/images/cat-exterior.png',
      discountPercent:
        r.originalPrice > r.sellingPrice
          ? Math.round(((r.originalPrice - r.sellingPrice) / r.originalPrice) * 100)
          : 0,
    })),
    frequentlyBoughtTogether: frequentlyRaw.map((r) => ({
      ...r,
      stockQuantity: r.inventory?.quantity ?? 0,
      primaryImage: r.images[0]?.url ?? '/images/cat-exterior.png',
      discountPercent:
        r.originalPrice > r.sellingPrice
          ? Math.round(((r.originalPrice - r.sellingPrice) / r.originalPrice) * 100)
          : 0,
    })),
  };
}
