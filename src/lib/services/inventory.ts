import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { emitStoreEvent } from './events';

export async function adjustStock(params: {
  productId: string;
  quantityDelta: number;
  type: 'RESTOCK' | 'ADJUSTMENT' | 'RETURN_RESTORE' | 'ORDER_CANCEL_RESTORE';
  note?: string;
  actorId?: string;
  referenceType?: 'ADMIN' | 'TELEGRAM' | 'ORDER';
  referenceId?: string;
}) {
  const result = await db.$transaction(async (tx) => {
    const existing = await tx.inventory.findUnique({
      where: { productId: params.productId },
      include: { product: { select: { name: true, sku: true } } },
    });

    if (!existing) {
      const created = await tx.inventory.create({
        data: {
          productId: params.productId,
          quantity: Math.max(0, params.quantityDelta),
          minStockLevel: 5,
        },
        include: { product: { select: { name: true, sku: true } } },
      });
      await tx.inventoryTransaction.create({
        data: {
          inventoryId: created.id,
          type: params.type,
          quantityDelta: created.quantity,
          previousQuantity: 0,
          newQuantity: created.quantity,
          referenceType: params.referenceType ?? 'ADMIN',
          referenceId: params.referenceId,
          note: params.note,
          actorId: params.actorId,
        },
      });
      return created;
    }

    const nextQty = existing.quantity + params.quantityDelta;
    if (nextQty < 0) {
      throw new Error(
        `Cannot reduce stock below 0 for ${existing.product.name} (available: ${existing.quantity}).`
      );
    }

    const updated = await tx.inventory.update({
      where: { id: existing.id },
      data: { quantity: nextQty },
      include: { product: { select: { name: true, sku: true } } },
    });

    await tx.inventoryTransaction.create({
      data: {
        inventoryId: updated.id,
        type: params.type,
        quantityDelta: params.quantityDelta,
        previousQuantity: existing.quantity,
        newQuantity: nextQty,
        referenceType: params.referenceType ?? 'ADMIN',
        referenceId: params.referenceId,
        note: params.note,
        actorId: params.actorId,
      },
    });

    return updated;
  });

  if (result.quantity === 0) {
    await emitStoreEvent({
      type: 'OUT_OF_STOCK',
      title: `Out of Stock: ${result.product.name}`,
      body: `SKU ${result.product.sku} is now out of stock (0 remaining).`,
      dedupeKey: `out_of_stock:${params.productId}:${new Date().toISOString().slice(0, 10)}`,
      data: { productId: params.productId, sku: result.product.sku, quantity: 0 },
    });
  } else if (result.quantity <= result.minStockLevel) {
    await emitStoreEvent({
      type: 'LOW_STOCK',
      title: `Low Stock Alert: ${result.product.name}`,
      body: `SKU ${result.product.sku} has ${result.quantity} units left (min threshold: ${result.minStockLevel}).`,
      dedupeKey: `low_stock:${params.productId}:${result.quantity}:${new Date().toISOString().slice(0, 10)}`,
      data: {
        productId: params.productId,
        sku: result.product.sku,
        quantity: result.quantity,
        minStockLevel: result.minStockLevel,
      },
    });
  }

  return result;
}

/**
 * Called inside an active Prisma transaction during atomic order checkout.
 * Prevents overselling by verifying real-time quantity and using conditional decrement.
 */
export async function deductStockInTransaction(
  tx: Prisma.TransactionClient,
  items: { productId: string; quantity: number; productName: string; sku: string }[],
  orderNumber: string
) {
  const alerts: Array<{
    productId: string;
    name: string;
    sku: string;
    newQty: number;
    minStockLevel: number;
  }> = [];

  for (const item of items) {
    const inv = await tx.inventory.findUnique({ where: { productId: item.productId } });
    if (!inv) {
      throw new Error(`Inventory record missing for "${item.productName}".`);
    }
    if (inv.quantity < item.quantity) {
      throw new Error(
        `Insufficient stock for "${item.productName}" (requested: ${item.quantity}, available: ${inv.quantity}).`
      );
    }

    const updated = await tx.inventory.updateMany({
      where: { id: inv.id, quantity: { gte: item.quantity } },
      data: { quantity: { decrement: item.quantity } },
    });

    if (updated.count === 0) {
      throw new Error(`Stock changed concurrently for "${item.productName}". Please try again.`);
    }

    const newQty = inv.quantity - item.quantity;

    await tx.inventoryTransaction.create({
      data: {
        inventoryId: inv.id,
        type: 'ORDER_SALE',
        quantityDelta: -item.quantity,
        previousQuantity: inv.quantity,
        newQuantity: newQty,
        referenceType: 'ORDER',
        referenceId: orderNumber,
        note: `Deducted for order ${orderNumber}`,
      },
    });

    await tx.product.update({
      where: { id: item.productId },
      data: { soldCount: { increment: item.quantity } },
    });

    if (newQty <= inv.minStockLevel) {
      alerts.push({
        productId: item.productId,
        name: item.productName,
        sku: item.sku,
        newQty,
        minStockLevel: inv.minStockLevel,
      });
    }
  }

  return alerts;
}
