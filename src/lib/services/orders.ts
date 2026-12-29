import { db } from '@/lib/db';
import { getCurrencyRate, convertUsd } from '@/lib/currency';
import { generateOrderNumber } from '@/lib/utils';
import { deductStockInTransaction } from './inventory';
import { getStoreSetting, getEnabledPaymentMethods } from './settings';
import { emitStoreEvent } from './events';

export interface CheckoutInput {
  userId?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  country: string;
  postalCode?: string;
  shippingMethodId?: string;
  paymentMethod: string;
  couponCode?: string;
  currency?: string;
  notes?: string;
  selectedVehicleSnapshot?: Record<string, unknown> | null;
  items: Array<{
    productId: string;
    quantity: number;
    fitmentNote?: string;
  }>;
  source?: 'WEB' | 'TELEGRAM';
  cartId?: string;
}

export async function createOrder(input: CheckoutInput) {
  if (!input.items || input.items.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const enabledMethods = await getEnabledPaymentMethods();
  if (!enabledMethods.includes(input.paymentMethod)) {
    throw new Error(`Payment method "${input.paymentMethod}" is currently disabled.`);
  }

  const currencyInfo = await getCurrencyRate(input.currency ?? 'USD');
  const taxRatePercent = Number(await getStoreSetting('tax_rate_percent', '0')) || 0;

  const orderNumber = generateOrderNumber();

  const { order, stockAlerts } = await db.$transaction(async (tx) => {
    const productIds = input.items.map((i) => i.productId);
    const dbProducts = await tx.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: {
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        inventory: true,
      },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let subtotalUsd = 0;
    let totalWeightKg = 0;
    const orderItemsData: Array<{
      productId: string;
      productName: string;
      productSku: string;
      productImageUrl: string;
      unitPrice: number;
      quantity: number;
      totalPrice: number;
      fitmentNote?: string;
    }> = [];

    const stockItems: Array<{
      productId: string;
      quantity: number;
      productName: string;
      sku: string;
    }> = [];

    for (const reqItem of input.items) {
      if (reqItem.quantity < 1 || !Number.isInteger(reqItem.quantity)) {
        throw new Error('Invalid item quantity.');
      }
      const p = productMap.get(reqItem.productId);
      if (!p) {
        throw new Error('One or more items in your cart are no longer available.');
      }

      const unitPriceLocked = convertUsd(p.sellingPrice, currencyInfo.rateToUsd);
      const lineTotalUsd = p.sellingPrice * reqItem.quantity;
      subtotalUsd += lineTotalUsd;
      totalWeightKg += (p.weightKg ?? 1.2) * reqItem.quantity;

      orderItemsData.push({
        productId: p.id,
        productName: p.name,
        productSku: p.sku,
        productImageUrl: p.images[0]?.url ?? '/images/cat-exterior.png',
        unitPrice: unitPriceLocked,
        quantity: reqItem.quantity,
        totalPrice: convertUsd(lineTotalUsd, currencyInfo.rateToUsd),
        fitmentNote: reqItem.fitmentNote,
      });

      stockItems.push({
        productId: p.id,
        quantity: reqItem.quantity,
        productName: p.name,
        sku: p.sku,
      });
    }

    // Coupon calculation
    let discountUsd = 0;
    let freeShippingFromCoupon = false;
    let appliedCouponCode: string | null = null;
    if (input.couponCode && input.couponCode.trim()) {
      const code = input.couponCode.trim().toUpperCase();
      const coupon = await tx.coupon.findUnique({ where: { code } });
      if (!coupon || !coupon.isActive) {
        throw new Error(`Coupon "${code}" is invalid or inactive.`);
      }
      const now = new Date();
      if (coupon.startsAt && coupon.startsAt > now) {
        throw new Error(`Coupon "${code}" is not active yet.`);
      }
      if (coupon.expiresAt && coupon.expiresAt < now) {
        throw new Error(`Coupon "${code}" has expired.`);
      }
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        throw new Error(`Coupon "${code}" has reached its usage limit.`);
      }
      if (subtotalUsd < coupon.minOrderAmount) {
        throw new Error(
          `Coupon "${code}" requires a minimum order of $${coupon.minOrderAmount.toFixed(2)}.`
        );
      }

      if (coupon.discountType === 'PERCENTAGE') {
        discountUsd = (subtotalUsd * coupon.discountValue) / 100;
        if (coupon.maxDiscount) discountUsd = Math.min(discountUsd, coupon.maxDiscount);
      } else if (coupon.discountType === 'FIXED') {
        discountUsd = Math.min(subtotalUsd, coupon.discountValue);
      } else if (coupon.discountType === 'FREE_SHIPPING') {
        freeShippingFromCoupon = true;
      }

      appliedCouponCode = coupon.code;
      await tx.coupon.update({
        where: { id: coupon.id },
        data: { usedCount: { increment: 1 } },
      });
    }

    // Shipping calculation
    let shippingFeeUsd = 0;
    let resolvedShippingMethodId: string | null = null;
    if (input.shippingMethodId) {
      const sm = await tx.shippingMethod.findUnique({
        where: { id: input.shippingMethodId },
      });
      if (sm && sm.isActive) {
        resolvedShippingMethodId = sm.id;
        if (
          freeShippingFromCoupon ||
          (sm.freeShippingMin !== null && subtotalUsd - discountUsd >= sm.freeShippingMin)
        ) {
          shippingFeeUsd = 0;
        } else {
          shippingFeeUsd = sm.baseFee + sm.perKgFee * totalWeightKg;
        }
      }
    } else if (!freeShippingFromCoupon && subtotalUsd - discountUsd < 150) {
      shippingFeeUsd = 15;
    }

    const taxableUsd = Math.max(0, subtotalUsd - discountUsd);
    const taxUsd = (taxableUsd * taxRatePercent) / 100;
    const totalUsd = taxableUsd + shippingFeeUsd + taxUsd;

    // Atomic inventory deduction — prevents overselling!
    const alerts = await deductStockInTransaction(tx, stockItems, orderNumber);

    const lockedSubtotal = convertUsd(subtotalUsd, currencyInfo.rateToUsd);
    const lockedDiscount = convertUsd(discountUsd, currencyInfo.rateToUsd);
    const lockedShipping = convertUsd(shippingFeeUsd, currencyInfo.rateToUsd);
    const lockedTax = convertUsd(taxUsd, currencyInfo.rateToUsd);
    const lockedTotal = convertUsd(totalUsd, currencyInfo.rateToUsd);

    const initialStatus = input.paymentMethod === 'COD' ? 'CONFIRMED' : 'PAYMENT_PENDING';

    const createdOrder = await tx.order.create({
      data: {
        orderNumber,
        userId: input.userId ?? null,
        guestEmail: input.customerEmail,
        guestName: input.customerName,
        guestPhone: input.customerPhone,
        status: initialStatus,
        paymentStatus: 'PENDING',
        paymentMethod: input.paymentMethod,
        shippingMethodId: resolvedShippingMethodId,
        shippingAddressJson: JSON.stringify({
          fullName: input.customerName,
          phone: input.customerPhone,
          line1: input.addressLine1,
          line2: input.addressLine2 ?? '',
          city: input.city,
          state: input.state ?? '',
          country: input.country,
          postalCode: input.postalCode ?? '',
        }),
        vehicleSnapshotJson: input.selectedVehicleSnapshot
          ? JSON.stringify(input.selectedVehicleSnapshot)
          : null,
        couponCode: appliedCouponCode,
        currency: currencyInfo.code,
        exchangeRate: currencyInfo.rateToUsd,
        subtotal: lockedSubtotal,
        discountAmount: lockedDiscount,
        shippingFee: lockedShipping,
        taxAmount: lockedTax,
        totalAmount: lockedTotal,
        notes: input.notes ?? null,
        source: input.source ?? 'WEB',
        items: { create: orderItemsData },
        statusHistory: {
          create: {
            status: initialStatus,
            note: `Order created via ${input.source ?? 'WEB'} (${input.paymentMethod})`,
            actorType: 'CUSTOMER',
            actorName: input.customerName,
          },
        },
        payments: {
          create: {
            provider: input.paymentMethod,
            transactionRef: `TXN-${orderNumber}-${Date.now().toString().slice(-4)}`,
            amount: lockedTotal,
            currency: currencyInfo.code,
            status: 'PENDING',
          },
        },
      },
      include: {
        items: true,
        payments: true,
        shippingMethod: true,
        statusHistory: true,
      },
    });

    if (input.cartId) {
      await tx.cartItem.deleteMany({ where: { cartId: input.cartId } });
      await tx.cart.update({ where: { id: input.cartId }, data: { couponId: null } });
    }

    return { order: createdOrder, stockAlerts: alerts };
  });

  // Real-time event synchronization to Admin Web + Telegram Bot
  await emitStoreEvent({
    type: 'NEW_ORDER',
    title: `NEW ORDER #${order.orderNumber}`,
    body: [
      `Customer: ${input.customerName}`,
      `Phone: ${input.customerPhone}`,
      `Products: ${order.items.reduce((s, i) => s + i.quantity, 0)} item(s)`,
      `Subtotal: ${order.currency} ${order.subtotal.toFixed(2)}`,
      `Shipping: ${order.currency} ${order.shippingFee.toFixed(2)}`,
      `Total: ${order.currency} ${order.totalAmount.toFixed(2)}`,
      `Payment: ${order.paymentMethod} (${order.paymentStatus})`,
      `Delivery: ${input.city}, ${input.country}`,
    ].join('\n'),
    dedupeKey: `new_order:${order.id}`,
    data: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      currency: order.currency,
      customerName: input.customerName,
      city: input.city,
    },
  });

  for (const alert of stockAlerts) {
    await emitStoreEvent({
      type: alert.newQty === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
      title: `${alert.newQty === 0 ? 'OUT OF STOCK' : 'LOW STOCK'}: ${alert.name}`,
      body: `SKU ${alert.sku} now has ${alert.newQty} unit(s) (min: ${alert.minStockLevel}).`,
      dedupeKey: `stock_order:${order.orderNumber}:${alert.productId}`,
      data: alert,
    });
  }

  return order;
}

export async function updateOrderStatus(params: {
  orderId: string;
  status: string;
  paymentStatus?: string;
  note?: string;
  actorType: 'ADMIN_WEB' | 'ADMIN_TELEGRAM' | 'SYSTEM';
  actorName: string;
  trackingNumber?: string;
  carrier?: string;
}) {
  const existing = await db.order.findUnique({
    where: { id: params.orderId },
    include: { items: true, payments: true, shipments: true },
  });
  if (!existing) throw new Error('Order not found');

  const updated = await db.$transaction(async (tx) => {
    // Restore stock when transitioning into CANCELLED or RETURNED from an active order
    const wasRestorable = !['CANCELLED', 'RETURNED', 'REFUNDED'].includes(existing.status);
    const becomingRestored = ['CANCELLED', 'RETURNED'].includes(params.status);

    if (wasRestorable && becomingRestored) {
      for (const item of existing.items) {
        if (!item.productId) continue;
        const inv = await tx.inventory.findUnique({ where: { productId: item.productId } });
        if (inv) {
          await tx.inventory.update({
            where: { id: inv.id },
            data: { quantity: { increment: item.quantity } },
          });
          await tx.inventoryTransaction.create({
            data: {
              inventoryId: inv.id,
              type: params.status === 'CANCELLED' ? 'ORDER_CANCEL_RESTORE' : 'RETURN_RESTORE',
              quantityDelta: item.quantity,
              previousQuantity: inv.quantity,
              newQuantity: inv.quantity + item.quantity,
              referenceType: 'ORDER',
              referenceId: existing.orderNumber,
              note: `Restored due to order status ${params.status}`,
            },
          });
        }
      }
    }

    const nextPaymentStatus =
      params.paymentStatus ??
      (params.status === 'PAID'
        ? 'PAID'
        : params.status === 'REFUNDED'
          ? 'REFUNDED'
          : existing.paymentStatus);

    const o = await tx.order.update({
      where: { id: existing.id },
      data: {
        status: params.status,
        paymentStatus: nextPaymentStatus,
        statusHistory: {
          create: {
            status: params.status,
            note: params.note ?? `Updated to ${params.status}`,
            actorType: params.actorType,
            actorName: params.actorName,
          },
        },
      },
      include: {
        items: true,
        payments: true,
        shipments: true,
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (nextPaymentStatus === 'PAID' && existing.payments[0]) {
      await tx.payment.update({
        where: { id: existing.payments[0].id },
        data: { status: 'PAID', verifiedAt: new Date() },
      });
    }

    if (params.trackingNumber || params.status === 'SHIPPED' || params.status === 'DELIVERED') {
      const shipment = existing.shipments[0];
      if (shipment) {
        await tx.shipment.update({
          where: { id: shipment.id },
          data: {
            carrier: params.carrier ?? shipment.carrier,
            trackingNumber: params.trackingNumber ?? shipment.trackingNumber,
            status:
              params.status === 'DELIVERED'
                ? 'DELIVERED'
                : params.status === 'OUT_FOR_DELIVERY'
                  ? 'OUT_FOR_DELIVERY'
                  : 'SHIPPED',
            shippedAt: params.status === 'SHIPPED' ? new Date() : shipment.shippedAt,
            deliveredAt: params.status === 'DELIVERED' ? new Date() : shipment.deliveredAt,
          },
        });
      } else {
        await tx.shipment.create({
          data: {
            orderId: existing.id,
            shippingMethodId: existing.shippingMethodId,
            carrier: params.carrier ?? 'ApexDrive Express',
            trackingNumber: params.trackingNumber ?? `TRK-${existing.orderNumber}`,
            status: params.status === 'DELIVERED' ? 'DELIVERED' : 'SHIPPED',
            shippedAt: new Date(),
            deliveredAt: params.status === 'DELIVERED' ? new Date() : null,
          },
        });
      }
    }

    return o;
  });

  if (params.status === 'PAID' || params.paymentStatus === 'PAID') {
    await emitStoreEvent({
      type: 'PAYMENT_CONFIRMED',
      title: `Payment Confirmed: #${updated.orderNumber}`,
      body: `Order #${updated.orderNumber} (${updated.currency} ${updated.totalAmount.toFixed(2)}) marked PAID by ${params.actorName}.`,
      dedupeKey: `payment_paid:${updated.id}`,
      data: { orderId: updated.id, orderNumber: updated.orderNumber },
    });
  } else if (params.status === 'SHIPPED') {
    await emitStoreEvent({
      type: 'ORDER_SHIPPED',
      title: `Order Shipped: #${updated.orderNumber}`,
      body: `Order #${updated.orderNumber} has shipped.${params.trackingNumber ? ` Tracking: ${params.trackingNumber}` : ''}`,
      dedupeKey: `order_shipped:${updated.id}`,
      data: { orderId: updated.id, orderNumber: updated.orderNumber },
    });
  } else if (params.status === 'DELIVERED') {
    await emitStoreEvent({
      type: 'ORDER_DELIVERED',
      title: `Order Delivered: #${updated.orderNumber}`,
      body: `Order #${updated.orderNumber} has been marked DELIVERED.`,
      dedupeKey: `order_delivered:${updated.id}`,
      data: { orderId: updated.id, orderNumber: updated.orderNumber },
    });
  }

  return updated;
}
