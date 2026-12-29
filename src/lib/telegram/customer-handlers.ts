import { db } from '@/lib/db';
import { sendTelegramMessage, type InlineButton } from './api';
import { createSupportTicket } from '@/lib/services/support';
import { createQuotation } from '@/lib/services/quotations';

export function getCustomerMenuKeyboard(): InlineButton[][] {
  return [
    [
      { text: '🔴 Browse Suzuki Parts', callback_data: 'cus:browse:SUZUKI' },
      { text: '🔵 Browse BYD Parts', callback_data: 'cus:browse:BYD' },
    ],
    [
      { text: '🔍 Find My Spare Part', callback_data: 'cus:search' },
      { text: '🚗 Check Compatibility', callback_data: 'cus:compat' },
    ],
    [
      { text: '🧾 Request a Price', callback_data: 'cus:quote' },
      { text: '📦 Track My Order', callback_data: 'cus:track' },
    ],
    [
      { text: '💬 Contact Support', callback_data: 'cus:support' },
      { text: 'ℹ️ About the Company', callback_data: 'cus:about' },
    ],
  ];
}

export async function sendCustomerWelcome(chatId: string) {
  await sendTelegramMessage(
    chatId,
    `🚘 *Welcome to SELI SUZUKI & BYD SPARE PARTS!*\n\nYour official digital specialist for Genuine, OEM, and Aftermarket Suzuki & BYD electric/hybrid spare parts.\n\nChoose an option below:`,
    getCustomerMenuKeyboard()
  );
}

async function setCustomerConv(telegramUserId: string, flow: string | null, step: string | null, state: Record<string, unknown> = {}) {
  await db.telegramConversation.upsert({
    where: { telegramUserId },
    update: { mode: 'CUSTOMER', flow, step, stateJson: JSON.stringify(state) },
    create: { telegramUserId, mode: 'CUSTOMER', flow, step, stateJson: JSON.stringify(state) },
  });
}

export async function handleCustomerCallback(
  chatId: string,
  telegramUserDbId: string,
  data: string
) {
  if (data === 'cus:menu') return sendCustomerWelcome(chatId);

  if (data === 'cus:browse:SUZUKI' || data === 'cus:browse:BYD') {
    const mfg = data.endsWith('BYD') ? 'BYD' : 'SUZUKI';
    const products = await db.product.findMany({
      where: { isActive: true, OR: [{ manufacturer: mfg }, { manufacturer: 'BOTH' }] },
      include: { inventory: true },
      take: 8,
      orderBy: { soldCount: 'desc' },
    });
    const text = products
      .map(
        (p) =>
          `• *${p.name}*\n  $${p.sellingPrice.toFixed(2)} | ${p.productType} | OEM: \`${p.oemNumber || p.sku}\` | ${(p.inventory?.quantity ?? 0) > 0 ? '✅ In Stock' : '❌ Out'}`
      )
      .join('\n\n');
    return sendTelegramMessage(
      chatId,
      `${mfg === 'BYD' ? '🔵' : '🔴'} *Top ${mfg} Spare Parts:*\n\n${text || 'No products listed yet.'}`,
      [[{ text: '🧾 Request a Price', callback_data: 'cus:quote' }, { text: '⬅️ Menu', callback_data: 'cus:menu' }]]
    );
  }

  if (data === 'cus:search') {
    await setCustomerConv(telegramUserDbId, 'SEARCH_PARTS', 'QUERY', {});
    return sendTelegramMessage(chatId, '🔍 Send the *part name*, *OEM number*, *Part #*, *SKU*, or *model*:');
  }

  if (data === 'cus:compat') {
    const models = await db.vehicleModel.findMany({
      where: { isPublished: true },
      include: { vehicle: true },
      orderBy: [{ vehicle: { make: 'asc' } }, { year: 'desc' }],
      take: 10,
    });
    const btns = models.map((m) => [
      { text: `${m.vehicle.make} ${m.model} ${m.year}`, callback_data: `cus:veh:${m.id}` },
    ]);
    btns.push([{ text: '⬅️ Back', callback_data: 'cus:menu' }]);
    return sendTelegramMessage(chatId, '🚗 *Select your Suzuki or BYD model:*', btns);
  }

  if (data.startsWith('cus:veh:')) {
    const vmId = data.replace('cus:veh:', '');
    const vm = await db.vehicleModel.findUnique({ where: { id: vmId }, include: { vehicle: true } });
    if (!vm) return sendTelegramMessage(chatId, 'Vehicle not found.');
    const fitments = await db.vehicleFitment.findMany({
      where: { vehicleModelId: vmId, verified: true, product: { isActive: true } },
      include: { product: { include: { inventory: true } } },
      take: 8,
    });
    const lines = fitments.map(
      (f) => `✅ *${f.product.name}*\n   $${f.product.sellingPrice.toFixed(2)} | SKU: \`${f.product.sku}\``
    );
    return sendTelegramMessage(
      chatId,
      `🚗 *Compatible Parts for ${vm.vehicle.make} ${vm.model} ${vm.year}*\n\n${lines.join('\n\n') || 'Request a quote for custom sourcing.'}`,
      [[{ text: '🧾 Request a Price', callback_data: 'cus:quote' }, { text: '⬅️ Menu', callback_data: 'cus:menu' }]]
    );
  }

  if (data === 'cus:quote') {
    await setCustomerConv(telegramUserDbId, 'QUOTE_REQ', 'MFG', {});
    return sendTelegramMessage(chatId, '🧾 *Request a Spare Part Price Quote*\n\nSelect vehicle manufacturer:', [
      [
        { text: '🔴 Suzuki', callback_data: 'cus:q:mfg:SUZUKI' },
        { text: '🔵 BYD', callback_data: 'cus:q:mfg:BYD' },
      ],
      [{ text: '⬅️ Cancel', callback_data: 'cus:menu' }],
    ]);
  }

  if (data.startsWith('cus:q:mfg:')) {
    const manufacturer = data.endsWith('BYD') ? 'BYD' : 'SUZUKI';
    await setCustomerConv(telegramUserDbId, 'QUOTE_REQ', 'DETAILS', { manufacturer });
    return sendTelegramMessage(
      chatId,
      `Selected *${manufacturer}*.\n\nSend in one message (you may also attach a photo!):\n\`MODEL YEAR | PART DESCRIPTION | PHONE\`\nExample: \`Atto 3 2024 | Front right headlight | +251911223344\``
    );
  }

  if (data === 'cus:track') {
    await setCustomerConv(telegramUserDbId, 'TRACK_ORDER', 'NUMBER', {});
    return sendTelegramMessage(chatId, '📦 Send your *Order Number* (e.g. `SELI-2026-1001`):');
  }

  if (data === 'cus:support') {
    await setCustomerConv(telegramUserDbId, 'SUPPORT_TICKET', 'MSG', {});
    return sendTelegramMessage(chatId, '💬 Describe your question (photos & PDF documents supported). Our team will reply directly:');
  }

  if (data === 'cus:about') {
    return sendTelegramMessage(
      chatId,
      `ℹ️ *SELI SUZUKI AND BYD SPARE PARTS*\n\nSpecialists in Genuine, OEM, and Aftermarket spare parts for Suzuki passenger/4x4 vehicles and BYD EV & DM-i hybrid vehicles.\n\nPhone: +251 911 000 000\nLocation: Bole Sub-City, Addis Ababa`,
      [[{ text: '🧾 Request a Price', callback_data: 'cus:quote' }, { text: '⬅️ Menu', callback_data: 'cus:menu' }]]
    );
  }

  return sendCustomerWelcome(chatId);
}

export async function handleCustomerTextOrMedia(params: {
  chatId: string;
  telegramUserDbId: string;
  customerName: string;
  text: string;
  attachmentUrl?: string;
  attachmentType?: 'IMAGE' | 'DOCUMENT';
}) {
  const { chatId, telegramUserDbId, customerName, text, attachmentUrl, attachmentType } = params;
  const conv = await db.telegramConversation.findUnique({ where: { telegramUserId: telegramUserDbId } });
  if (!conv?.flow) return sendCustomerWelcome(chatId);
  const state = conv.stateJson ? (JSON.parse(conv.stateJson) as Record<string, string>) : {};

  if (conv.flow === 'SEARCH_PARTS') {
    const q = text.trim();
    const products = await db.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q } },
          { sku: { contains: q } },
          { oemNumber: { contains: q } },
          { partNumber: { contains: q } },
        ],
      },
      take: 6,
    });
    await setCustomerConv(telegramUserDbId, null, null, {});
    if (products.length === 0) {
      return sendTelegramMessage(chatId, `No exact match for "${q}". Request a custom price quote!`, [
        [{ text: '🧾 Request a Price', callback_data: 'cus:quote' }, { text: '⬅️ Menu', callback_data: 'cus:menu' }],
      ]);
    }
    return sendTelegramMessage(
      chatId,
      `🔍 *Results for "${q}":*\n\n` +
        products.map((p) => `• *${p.name}*\n  $${p.sellingPrice.toFixed(2)} | SKU: \`${p.sku}\``).join('\n\n'),
      [[{ text: '⬅️ Menu', callback_data: 'cus:menu' }]]
    );
  }

  if (conv.flow === 'QUOTE_REQ' && conv.step === 'DETAILS') {
    const [modelYearPart, descPart, phonePart] = text.split('|').map((s) => s.trim());
    const yearMatch = (modelYearPart || '').match(/\b(19|20)\d{2}\b/);
    const vehicleYear = yearMatch ? Number(yearMatch[0]) : undefined;
    const vehicleModel = (modelYearPart || 'Unknown Model').replace(/\b(19|20)\d{2}\b/, '').trim() || 'Unknown Model';

    const quote = await createQuotation({
      telegramUserId: telegramUserDbId,
      customerName,
      customerPhone: phonePart || 'Telegram User',
      manufacturer: state.manufacturer === 'BYD' ? 'BYD' : 'SUZUKI',
      vehicleModel,
      vehicleYear,
      partDescription: descPart || text || 'Photo attached',
      photoUrl: attachmentType === 'IMAGE' ? attachmentUrl : null,
      source: 'TELEGRAM',
    });

    await setCustomerConv(telegramUserDbId, null, null, {});
    return sendTelegramMessage(
      chatId,
      `✅ *Quotation Request Submitted!*\nQuote Number: \`${quote.quoteNumber}\`\nVehicle: ${quote.manufacturer} ${quote.vehicleModel}\n\nOur owner desk will reply here with price & availability.`,
      [[{ text: '⬅️ Main Menu', callback_data: 'cus:menu' }]]
    );
  }

  if (conv.flow === 'TRACK_ORDER') {
    const ord = await db.order.findUnique({ where: { orderNumber: text.trim().toUpperCase() } });
    await setCustomerConv(telegramUserDbId, null, null, {});
    if (!ord) return sendTelegramMessage(chatId, `Order \`${text}\` not found.`, [[{ text: '⬅️ Menu', callback_data: 'cus:menu' }]]);
    return sendTelegramMessage(
      chatId,
      `📦 *Order ${ord.orderNumber}*\nStatus: *${ord.status}*\nPayment: *${ord.paymentStatus}*\nTotal: *$${ord.totalAmount.toFixed(2)}*`,
      [[{ text: '⬅️ Menu', callback_data: 'cus:menu' }]]
    );
  }

  if (conv.flow === 'SUPPORT_TICKET') {
    const tkt = await createSupportTicket({
      telegramUserId: telegramUserDbId,
      customerName,
      subject: `Telegram Support — ${customerName}`,
      message: text || 'Attachment received',
      attachmentUrl,
      attachmentType,
      source: 'TELEGRAM',
    });
    await setCustomerConv(telegramUserDbId, null, null, {});
    return sendTelegramMessage(
      chatId,
      `✅ Support ticket *${tkt.ticketNumber}* opened! Our owner desk has been notified.`,
      [[{ text: '⬅️ Menu', callback_data: 'cus:menu' }]]
    );
  }

  return sendCustomerWelcome(chatId);
}
