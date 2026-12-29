import { db } from '@/lib/db';

export type DateRangePreset = 'today' | 'week' | 'month' | 'all';

function getStartDate(preset: DateRangePreset, customFrom?: string): Date | undefined {
  if (customFrom) {
    const d = new Date(customFrom);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const now = new Date();
  if (preset === 'today') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  if (preset === 'week') {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return d;
  }
  if (preset === 'month') {
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    return d;
  }
  return undefined;
}

export async function getSalesAnalytics(
  preset: DateRangePreset = 'all',
  customFrom?: string,
  customTo?: string
) {
  const from = getStartDate(preset, customFrom);
  const to = customTo ? new Date(customTo) : undefined;

  const dateFilter =
    from || to
      ? {
          createdAt: {
            ...(from ? { gte: from } : {}),
            ...(to ? { lte: to } : {}),
          },
        }
      : {};

  const [
    orders,
    allInventories,
    totalProducts,
    totalCustomers,
    openTickets,
    totalSuzukiModels,
    totalBydModels,
    pendingQuotationsCount,
    pendingOrdersCount,
    completedOrdersCount,
  ] = await Promise.all([
    db.order.findMany({
      where: dateFilter,
      include: {
        items: {
          include: {
            product: { include: { category: { select: { name: true } } } },
          },
        },
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.inventory.findMany({
      include: { product: { select: { sellingPrice: true, name: true, sku: true } } },
    }),
    db.product.count({ where: { isActive: true } }),
    db.user.count({ where: { adminUser: null } }),
    db.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    db.vehicleModel.count({ where: { vehicle: { make: 'Suzuki' } } }),
    db.vehicleModel.count({ where: { vehicle: { make: 'BYD' } } }),
    db.quotation.count({ where: { status: 'PENDING' } }),
    db.order.count({ where: { status: { in: ['PENDING', 'CONFIRMED', 'PAYMENT_PENDING', 'PROCESSING', 'READY_FOR_PICKUP'] } } }),
    db.order.count({ where: { status: 'DELIVERED' } }),
  ]);

  let totalRevenueUsd = 0;
  let paidOrdersCount = 0;
  let pendingPaymentsCount = 0;
  let cancelledOrdersCount = 0;

  const productSales = new Map<string, { name: string; sku: string; qty: number; revenueUsd: number }>();
  const categorySales = new Map<string, { name: string; qty: number; revenueUsd: number }>();
  const customerSpend = new Map<string, { name: string; email: string; orders: number; spendUsd: number }>();
  const dailySeries = new Map<string, { date: string; revenueUsd: number; orders: number }>();

  for (const order of orders) {
    const rate = order.exchangeRate && order.exchangeRate > 0 ? order.exchangeRate : 1;
    const orderUsd = order.totalAmount / rate;

    if (order.status === 'CANCELLED') {
      cancelledOrdersCount += 1;
      continue;
    }

    if (order.paymentStatus === 'PAID') {
      paidOrdersCount += 1;
      totalRevenueUsd += orderUsd;
    } else {
      pendingPaymentsCount += 1;
      // Include non-cancelled confirmed volume for gross tracking
      totalRevenueUsd += orderUsd;
    }

    const dayKey = order.createdAt.toISOString().slice(0, 10);
    const existingDay = dailySeries.get(dayKey) ?? { date: dayKey, revenueUsd: 0, orders: 0 };
    existingDay.revenueUsd += orderUsd;
    existingDay.orders += 1;
    dailySeries.set(dayKey, existingDay);

    const custKey = order.user?.email ?? order.guestEmail ?? 'guest';
    const custEntry = customerSpend.get(custKey) ?? {
      name: order.user?.name ?? order.guestName ?? 'Guest',
      email: custKey,
      orders: 0,
      spendUsd: 0,
    };
    custEntry.orders += 1;
    custEntry.spendUsd += orderUsd;
    customerSpend.set(custKey, custEntry);

    for (const item of order.items) {
      const itemUsd = item.totalPrice / rate;
      const pEntry = productSales.get(item.productSku) ?? {
        name: item.productName,
        sku: item.productSku,
        qty: 0,
        revenueUsd: 0,
      };
      pEntry.qty += item.quantity;
      pEntry.revenueUsd += itemUsd;
      productSales.set(item.productSku, pEntry);

      const catName = item.product?.category?.name ?? 'Accessories';
      const cEntry = categorySales.get(catName) ?? { name: catName, qty: 0, revenueUsd: 0 };
      cEntry.qty += item.quantity;
      cEntry.revenueUsd += itemUsd;
      categorySales.set(catName, cEntry);
    }
  }

  const activeOrderCount = orders.length - cancelledOrdersCount;
  const averageOrderValueUsd = activeOrderCount > 0 ? totalRevenueUsd / activeOrderCount : 0;

  let inventoryValueUsd = 0;
  let totalAvailableStockUnits = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  for (const inv of allInventories) {
    totalAvailableStockUnits += Math.max(0, inv.quantity);
    inventoryValueUsd += inv.quantity * inv.product.sellingPrice;
    if (inv.quantity === 0) outOfStockCount += 1;
    else if (inv.quantity <= inv.minStockLevel) lowStockCount += 1;
  }

  const topProducts = Array.from(productSales.values())
    .sort((a, b) => b.revenueUsd - a.revenueUsd)
    .slice(0, 8);
  const topCategories = Array.from(categorySales.values())
    .sort((a, b) => b.revenueUsd - a.revenueUsd)
    .slice(0, 8);
  const topCustomers = Array.from(customerSpend.values())
    .sort((a, b) => b.spendUsd - a.spendUsd)
    .slice(0, 8);
  const chartSeries = Array.from(dailySeries.values()).sort((a, b) => a.date.localeCompare(b.date));

  return {
    preset,
    totalRevenueUsd: Math.round(totalRevenueUsd * 100) / 100,
    totalOrders: orders.length,
    totalSuzukiModels,
    totalBydModels,
    totalAvailableStockUnits,
    pendingQuotationsCount,
    pendingOrdersCount,
    completedOrdersCount,
    paidOrdersCount,
    pendingPaymentsCount,
    cancelledOrdersCount,
    averageOrderValueUsd: Math.round(averageOrderValueUsd * 100) / 100,
    inventoryValueUsd: Math.round(inventoryValueUsd * 100) / 100,
    lowStockCount,
    outOfStockCount,
    totalProducts,
    totalCustomers,
    openTickets,
    topProducts,
    topCategories,
    topCustomers,
    chartSeries,
    recentOrders: orders.slice(0, 10),
  };
}

export async function generateOrdersCsv(preset: DateRangePreset = 'all'): Promise<string> {
  const from = getStartDate(preset);
  const orders = await db.order.findMany({
    where: from ? { createdAt: { gte: from } } : undefined,
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const headers = [
    'OrderNumber',
    'Date',
    'Customer',
    'Email',
    'Phone',
    'Status',
    'PaymentStatus',
    'PaymentMethod',
    'Currency',
    'Subtotal',
    'Discount',
    'Shipping',
    'Tax',
    'Total',
    'Source',
    'Items',
  ];

  const rows = orders.map((o) =>
    [
      o.orderNumber,
      o.createdAt.toISOString(),
      o.guestName ?? '',
      o.guestEmail ?? '',
      o.guestPhone ?? '',
      o.status,
      o.paymentStatus,
      o.paymentMethod,
      o.currency,
      o.subtotal.toFixed(2),
      o.discountAmount.toFixed(2),
      o.shippingFee.toFixed(2),
      o.taxAmount.toFixed(2),
      o.totalAmount.toFixed(2),
      o.source,
      o.items.map((i) => `${i.productSku}x${i.quantity}`).join('; '),
    ]
      .map(escape)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export async function generateInventoryCsv(): Promise<string> {
  const rows = await db.inventory.findMany({
    include: {
      product: {
        include: { category: true, brand: true },
      },
    },
    orderBy: { quantity: 'asc' },
  });

  const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const headers = ['SKU', 'Product', 'Category', 'Brand', 'Quantity', 'MinStock', 'UnitPriceUSD', 'StockValueUSD'];
  const lines = rows.map((r) =>
    [
      r.product.sku,
      r.product.name,
      r.product.category.name,
      r.product.brand?.name ?? '',
      r.quantity,
      r.minStockLevel,
      r.product.sellingPrice.toFixed(2),
      (r.quantity * r.product.sellingPrice).toFixed(2),
    ]
      .map(escape)
      .join(',')
  );
  return [headers.join(','), ...lines].join('\n');
}
