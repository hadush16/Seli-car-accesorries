import { db } from '@/lib/db';
import { emitStoreEvent } from './events';
import { sendTelegramMessage } from '@/lib/telegram/api';

export interface CreateQuotationInput {
  userId?: string | null;
  telegramUserId?: string | null;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  manufacturer: 'SUZUKI' | 'BYD';
  vehicleModel: string;
  vehicleYear?: number | null;
  partDescription: string;
  partNumber?: string | null;
  photoUrl?: string | null;
  additionalNotes?: string | null;
  currency?: string;
  source?: 'WEB' | 'TELEGRAM';
}

export async function generateQuoteNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.quotation.count();
  const rand = Math.floor(100 + Math.random() * 899);
  return `QT-${year}-${1001 + count}${rand}`;
}

export async function createQuotation(input: CreateQuotationInput) {
  const quoteNumber = await generateQuoteNumber();

  const quote = await db.quotation.create({
    data: {
      quoteNumber,
      userId: input.userId || null,
      telegramUserId: input.telegramUserId || null,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail?.trim() || null,
      customerPhone: input.customerPhone.trim(),
      manufacturer: input.manufacturer.toUpperCase(),
      vehicleModel: input.vehicleModel.trim(),
      vehicleYear: input.vehicleYear ? Number(input.vehicleYear) : null,
      partDescription: input.partDescription.trim(),
      partNumber: input.partNumber?.trim() || null,
      photoUrl: input.photoUrl || null,
      additionalNotes: input.additionalNotes?.trim() || null,
      currency: input.currency || 'USD',
      source: input.source || 'WEB',
      status: 'PENDING',
    },
    include: { items: true },
  });

  await emitStoreEvent({
    type: 'NEW_SUPPORT',
    title: `New Quote Request #${quote.quoteNumber}`,
    body: `${quote.manufacturer} ${quote.vehicleModel} ${quote.vehicleYear ?? ''} — ${quote.partDescription.slice(0, 80)}`,
    data: { quotationId: quote.id, quoteNumber: quote.quoteNumber },
    dedupeKey: `quote-${quote.id}`,
  }).catch(() => {});

  return quote;
}

export interface QuotationResponseItem {
  productId?: string | null;
  productName: string;
  partNumber?: string | null;
  oemNumber?: string | null;
  productType?: string | null;
  availability?: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string | null;
  isAlternative?: boolean;
  notes?: string | null;
}

export async function respondToQuotation(
  quotationId: string,
  payload: {
    status?: string;
    adminResponse?: string;
    deliveryEstimate?: string;
    responsePhotos?: string[];
    items?: QuotationResponseItem[];
  }
) {
  const existing = await db.quotation.findUnique({
    where: { id: quotationId },
    include: { telegramUser: true },
  });
  if (!existing) throw new Error('Quotation not found');

  const primaryTotal = (payload.items ?? [])
    .filter((i) => !i.isAlternative)
    .reduce((sum, i) => sum + Number(i.unitPrice) * Math.max(1, Number(i.quantity) || 1), 0);

  const updated = await db.$transaction(async (tx) => {
    if (payload.items) {
      await tx.quotationItem.deleteMany({ where: { quotationId } });
      if (payload.items.length > 0) {
        await tx.quotationItem.createMany({
          data: payload.items.map((item) => ({
            quotationId,
            productId: item.productId || null,
            productName: item.productName,
            partNumber: item.partNumber || null,
            oemNumber: item.oemNumber || null,
            productType: item.productType || 'GENUINE',
            availability: item.availability || 'IN_STOCK',
            unitPrice: Number(item.unitPrice),
            quantity: Math.max(1, Number(item.quantity) || 1),
            imageUrl: item.imageUrl || null,
            isAlternative: Boolean(item.isAlternative),
            notes: item.notes || null,
          })),
        });
      }
    }

    return tx.quotation.update({
      where: { id: quotationId },
      data: {
        status: payload.status || 'QUOTED',
        adminResponse: payload.adminResponse ?? existing.adminResponse,
        deliveryEstimate: payload.deliveryEstimate ?? existing.deliveryEstimate,
        responsePhotos: payload.responsePhotos
          ? JSON.stringify(payload.responsePhotos)
          : existing.responsePhotos,
        estimatedTotal: payload.items ? primaryTotal : existing.estimatedTotal,
        respondedAt: new Date(),
      },
      include: { items: true, telegramUser: true },
    });
  });

  // Notify customer on Telegram if quote originated or linked to Telegram
  if (updated.telegramUser?.telegramId) {
    const lines = [
      `🧾 *Quotation Ready — #${updated.quoteNumber}*`,
      `Vehicle: *${updated.manufacturer} ${updated.vehicleModel} ${updated.vehicleYear ?? ''}*`,
      updated.estimatedTotal !== null ? `Estimated Total: *$${updated.estimatedTotal.toFixed(2)}*` : '',
      updated.deliveryEstimate ? `Delivery Estimate: ${updated.deliveryEstimate}` : '',
      updated.adminResponse ? `\nNote: ${updated.adminResponse}` : '',
      updated.items.length > 0
        ? '\n*Quoted Items:*\n' +
          updated.items
            .map(
              (i) =>
                `${i.isAlternative ? '↪️ Alt' : '•'} *${i.productName}* — $${i.unitPrice.toFixed(2)} x${i.quantity} (${i.availability})`
            )
            .join('\n')
        : '',
    ].filter(Boolean);

    await sendTelegramMessage(updated.telegramUser.telegramId, lines.join('\n')).catch(() => {});
  }

  return updated;
}

export async function acceptQuotation(quotationId: string) {
  const quote = await db.quotation.findUnique({
    where: { id: quotationId },
    include: { items: { include: { product: { include: { images: true, inventory: true } } } } },
  });
  if (!quote) throw new Error('Quotation not found');
  if (quote.items.length === 0) {
    throw new Error('This quotation has no priced items yet.');
  }

  const updated = await db.quotation.update({
    where: { id: quotationId },
    data: { status: 'ACCEPTED', acceptedAt: new Date() },
  });

  const cartItems = quote.items
    .filter((i) => !i.isAlternative)
    .map((i) => ({
      productId: i.productId ?? `quote-item-${i.id}`,
      slug: i.product?.slug ?? '',
      name: i.productName,
      sku: i.product?.sku ?? i.partNumber ?? quote.quoteNumber,
      image: i.imageUrl || i.product?.images?.[0]?.url || '/images/cat-maintenance.png',
      unitPriceUsd: i.unitPrice,
      quantity: i.quantity,
      stockQuantity: i.product?.inventory?.quantity ?? 10,
      fitmentNote: `Quoted for ${quote.manufacturer} ${quote.vehicleModel} ${quote.vehicleYear ?? ''}`.trim(),
    }));

  return { quotation: updated, cartItems };
}
