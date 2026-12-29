import { db } from '@/lib/db';
import { formatVehicleLabel } from '@/lib/utils';

export type CompatibilityStatus = 'COMPATIBLE' | 'UNIVERSAL' | 'INCOMPATIBLE' | 'UNKNOWN';

export interface CompatibilityResult {
  status: CompatibilityStatus;
  label: string;
  note?: string | null;
  position?: string | null;
  verified?: boolean;
  vehicleLabel?: string;
}

/**
 * Vehicle Finder cascading options:
 * Manufacturer (Make) → Model → Year → Generation → Engine / Trim
 */
export async function getVehicleOptions(filters: {
  make?: string;
  model?: string;
  year?: number;
  generation?: string;
  trim?: string;
  engine?: string;
  transmission?: string;
}) {
  const all = await db.vehicleModel.findMany({
    where: { isPublished: true },
    include: { vehicle: true },
    orderBy: [{ year: 'desc' }, { model: 'asc' }],
  });

  const makes = Array.from(new Set(all.map((v) => v.vehicle.make))).sort();

  let filtered = all;
  if (filters.make) {
    filtered = filtered.filter(
      (v) => v.vehicle.make.toLowerCase() === filters.make!.toLowerCase()
    );
  }
  const models = Array.from(new Set(filtered.map((v) => v.model))).sort();

  if (filters.model) {
    filtered = filtered.filter(
      (v) => v.model.toLowerCase() === filters.model!.toLowerCase()
    );
  }
  const years = Array.from(new Set(filtered.map((v) => v.year))).sort((a, b) => b - a);

  if (filters.year) {
    filtered = filtered.filter(
      (v) => v.year === filters.year || (v.yearTo && filters.year! >= v.year && filters.year! <= v.yearTo)
    );
  }
  const generations = Array.from(
    new Set(filtered.map((v) => v.generation).filter((x): x is string => Boolean(x)))
  ).sort();

  if (filters.generation) {
    filtered = filtered.filter(
      (v) => (v.generation ?? '').toLowerCase() === filters.generation!.toLowerCase()
    );
  }
  const trims = Array.from(
    new Set(filtered.map((v) => v.trim).filter((x): x is string => Boolean(x)))
  ).sort();

  if (filters.trim) {
    filtered = filtered.filter(
      (v) => (v.trim ?? '').toLowerCase() === filters.trim!.toLowerCase()
    );
  }
  const engines = Array.from(
    new Set(filtered.map((v) => v.engine).filter((x): x is string => Boolean(x)))
  ).sort();

  if (filters.engine) {
    filtered = filtered.filter(
      (v) => (v.engine ?? '').toLowerCase() === filters.engine!.toLowerCase()
    );
  }
  const transmissions = Array.from(
    new Set(filtered.map((v) => v.transmission).filter((x): x is string => Boolean(x)))
  ).sort();

  const matches = filtered.map((v) => ({
    id: v.id,
    slug: v.slug,
    year: v.year,
    yearTo: v.yearTo,
    make: v.vehicle.make,
    model: v.model,
    generation: v.generation,
    trim: v.trim,
    engine: v.engine,
    powertrainType: v.powertrainType,
    transmission: v.transmission,
    bodyType: v.bodyType,
    chassisCode: v.chassisCode,
    vinPrefix: v.vinPrefix,
    primaryImageUrl: v.primaryImageUrl,
    label: v.vehicleName || formatVehicleLabel(v),
  }));

  return { makes, models, years, generations, trims, engines, transmissions, matches };
}

export async function getVehicleCatalog(filters: {
  make?: string;
  powertrain?: string;
  year?: number;
  q?: string;
  includeUnpublished?: boolean;
}) {
  const all = await db.vehicleModel.findMany({
    where: {
      ...(filters.includeUnpublished ? {} : { isPublished: true }),
      ...(filters.powertrain ? { powertrainType: filters.powertrain } : {}),
    },
    include: {
      vehicle: true,
      _count: { select: { fitments: true } },
    },
    orderBy: [{ vehicle: { make: 'asc' } }, { year: 'desc' }, { model: 'asc' }],
  });

  return all.filter((v) => {
    if (filters.make && v.vehicle.make.toLowerCase() !== filters.make.toLowerCase()) return false;
    if (filters.year) {
      const end = v.yearTo ?? v.year;
      if (filters.year < v.year || filters.year > end) return false;
    }
    if (filters.q && filters.q.trim()) {
      const q = filters.q.toLowerCase();
      const hay = [
        v.vehicleName,
        v.vehicle.make,
        v.model,
        v.generation,
        v.chassisCode,
        v.engine,
        v.trim,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getVehicleBySlug(slug: string) {
  const vehicle = await db.vehicleModel.findUnique({
    where: { slug },
    include: {
      vehicle: true,
      fitments: {
        where: { verified: true, product: { isActive: true } },
        include: {
          product: {
            include: {
              category: true,
              subcategory: true,
              brand: true,
              images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
              inventory: true,
            },
          },
        },
      },
    },
  });

  if (!vehicle || !vehicle.isPublished) return null;

  const shape = (p: (typeof vehicle.fitments)[number]['product'], note?: string | null) => ({
    ...p,
    primaryImage: p.images[0]?.url ?? '/images/cat-exterior.png',
    stockQuantity: p.inventory?.quantity ?? 0,
    discountPercent:
      p.originalPrice > p.sellingPrice
        ? Math.round(((p.originalPrice - p.sellingPrice) / p.originalPrice) * 100)
        : 0,
    fitmentNotes: note,
  });

  const compatibleParts = vehicle.fitments
    .filter((f) => f.product.category.slug !== 'interior-and-accessories')
    .map((f) => shape(f.product, f.fitmentNotes));

  const compatibleAccessories = vehicle.fitments
    .filter((f) => f.product.category.slug === 'interior-and-accessories')
    .map((f) => shape(f.product, f.fitmentNotes));

  let exteriorImages: string[] = [];
  let interiorImages: string[] = [];
  let specs: Array<{ group: string; label: string; value: string }> = [];
  try {
    if (vehicle.exteriorImagesJson) exteriorImages = JSON.parse(vehicle.exteriorImagesJson);
  } catch { /* ignore */ }
  try {
    if (vehicle.interiorImagesJson) interiorImages = JSON.parse(vehicle.interiorImagesJson);
  } catch { /* ignore */ }
  try {
    if (vehicle.specsJson) specs = JSON.parse(vehicle.specsJson);
  } catch { /* ignore */ }

  if (exteriorImages.length === 0 && vehicle.primaryImageUrl) {
    exteriorImages = [vehicle.primaryImageUrl];
  }

  return {
    ...vehicle,
    exteriorImages,
    interiorImages,
    specs,
    compatibleParts,
    compatibleAccessories,
  };
}

export async function lookupVehicleByVin(vin: string) {
  const cleaned = vin.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.length < 3) {
    return { found: false, message: 'Enter at least the first 3-8 characters of your VIN or chassis code.', matches: [] };
  }

  const all = await db.vehicleModel.findMany({
    include: { vehicle: true },
    where: { isPublished: true },
  });

  const matched = all.filter((v) => {
    const vinP = (v.vinPrefix ?? '').toUpperCase();
    const chas = (v.chassisCode ?? '').toUpperCase();
    return (
      (vinP && (cleaned.startsWith(vinP) || vinP.startsWith(cleaned.slice(0, Math.min(cleaned.length, 6))))) ||
      (chas && cleaned.includes(chas))
    );
  });

  if (matched.length === 0) {
    return {
      found: false,
      message: 'VIN / chassis prefix not found. Please select Suzuki or BYD, Model, and Year manually or request a quotation.',
      matches: [],
    };
  }

  return {
    found: true,
    message: `Matched ${matched.length} vehicle configuration(s).`,
    matches: matched.map((v) => ({
      id: v.id,
      slug: v.slug,
      year: v.year,
      make: v.vehicle.make,
      model: v.model,
      generation: v.generation,
      trim: v.trim,
      engine: v.engine,
      transmission: v.transmission,
      bodyType: v.bodyType,
      powertrainType: v.powertrainType,
      label: v.vehicleName || formatVehicleLabel(v),
    })),
  };
}

/**
 * Strict compatibility engine: NEVER falsely guarantees compatibility.
 */
export async function checkProductCompatibility(
  productId: string,
  vehicleModelId: string
): Promise<CompatibilityResult> {
  const [product, vehicle] = await Promise.all([
    db.product.findUnique({
      where: { id: productId },
      include: { fitments: { where: { vehicleModelId } } },
    }),
    db.vehicleModel.findUnique({
      where: { id: vehicleModelId },
      include: { vehicle: true },
    }),
  ]);

  if (!product || !vehicle) {
    return {
      status: 'UNKNOWN',
      label: 'Compatibility Unknown',
      note: 'Required product or vehicle fitment record is unavailable. Contact support before ordering.',
    };
  }

  const vehicleLabel = vehicle.vehicleName || formatVehicleLabel(vehicle);

  if (product.isUniversalFit) {
    return {
      status: 'UNIVERSAL',
      label: 'Universal Fit',
      note: 'Designed for universal installation across compatible Suzuki & BYD vehicles. Confirm dimensions first.',
      verified: true,
      vehicleLabel,
    };
  }

  const match = product.fitments[0];
  if (match) {
    if (match.verified) {
      return {
        status: 'COMPATIBLE',
        label: `Fits your ${vehicle.year} ${vehicle.vehicle.make} ${vehicle.model}`,
        note: match.fitmentNotes,
        position: match.position,
        verified: true,
        vehicleLabel,
      };
    }
    return {
      status: 'UNKNOWN',
      label: 'Verification Pending',
      note: match.fitmentNotes ?? 'Fitment is recorded but pending final owner verification.',
      position: match.position,
      verified: false,
      vehicleLabel,
    };
  }

  const totalFitments = await db.vehicleFitment.count({ where: { productId } });
  if (totalFitments === 0) {
    return {
      status: 'UNKNOWN',
      label: 'Verify Fitment First',
      note: 'Specific vehicle compatibility data has not been confirmed for this part yet. Request a quote with your chassis/VIN.',
      verified: false,
      vehicleLabel,
    };
  }

  return {
    status: 'INCOMPATIBLE',
    label: `Does not fit your ${vehicle.year} ${vehicle.vehicle.make} ${vehicle.model}`,
    note: 'This part is mapped to other Suzuki/BYD models or years. Check compatible vehicles list before purchasing.',
    verified: false,
    vehicleLabel,
  };
}
