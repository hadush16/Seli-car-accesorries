import { db } from '@/lib/db';
import { slugify } from '@/lib/utils';
import { sendTelegramDocument, sendTelegramMessage, type InlineButton } from './api';
import { getSalesAnalytics, generateOrdersCsv, generateInventoryCsv } from '@/lib/services/analytics';
import { updateOrderStatus } from '@/lib/services/orders';
import { adjustStock } from '@/lib/services/inventory';
import { respondToQuotation } from '@/lib/services/quotations';
import { setStoreSetting } from '@/lib/services/settings';
import { logAudit } from '@/lib/audit';

export function getAdminMainMenuKeyboard(): InlineButton[][] {
  return [
    [
      { text: '📊 Dashboard', callback_data: 'adm:dash' },
      { text: '🚗 Add Suzuki Vehicle', callback_data: 'adm:veh:add:Suzuki' },
    ],
    [
      { text: '⚡ Add BYD Vehicle', callback_data: 'adm:veh:add:BYD' },
      { text: '➕ Add Spare Part', callback_data: 'adm:prd:add' },
    ],
    [
      { text: '📦 Manage Products', callback_data: 'adm:prd:list' },
      { text: '🏷 Manage Categories', callback_data: 'adm:cat:list' },
    ],
    [
      { text: '📥 Manage Stock', callback_data: 'adm:stk:menu' },
      { text: '💲 Manage Prices', callback_data: 'adm:prc:menu' },
    ],
    [
      { text: '📋 View Orders', callback_data: 'adm:ord:list' },
      { text: '🧾 View Quotations', callback_data: 'adm:quo:list' },
    ],
    [
      { text: '💬 Customer Messages', callback_data: 'adm:tkt:list' },
      { text: '📈 Sales Reports', callback_data: 'adm:sales:all' },
    ],
    [
      { text: '🌐 Website Content', callback_data: 'adm:web:menu' },
      { text: '⚙️ Store Settings', callback_data: 'adm:set:menu' },
    ],
  ];
}

export async function sendAdminMainMenu(chatId: string) {
  await sendTelegramMessage(
    chatId,
    `🛡 *SELI SUZUKI & BYD SPARE PARTS — Owner Control Center*\n\nSelect a module below. All updates synchronize instantaneously with your live website database.`,
    getAdminMainMenuKeyboard()
  );
}

interface WizardState {
  make?: 'Suzuki' | 'BYD';
  model?: string;
  year?: number;
  generation?: string;
  powertrainType?: string;
  engineOrBattery?: string;
  extraSpec?: string;
  // product wizard
  manufacturer?: 'SUZUKI' | 'BYD';
  name?: string;
  categoryId?: string;
  sku?: string;
  oemNumber?: string;
  productType?: string;
  sellingPrice?: number;
  originalPrice?: number;
  quantity?: number;
  imageUrl?: string;
  // quick actions
  targetId?: string;
  targetSku?: string;
}

async function setConv(telegramUserId: string, flow: string | null, step: string | null, state: WizardState = {}) {
  await db.telegramConversation.upsert({
    where: { telegramUserId },
    update: { mode: 'ADMIN', flow, step, stateJson: JSON.stringify(state) },
    create: { telegramUserId, mode: 'ADMIN', flow, step, stateJson: JSON.stringify(state) },
  });
}

export async function handleAdminCallback(
  chatId: string,
  telegramUserDbId: string,
  data: string,
  adminLabel: string
) {
  if (data === 'adm:menu') return sendAdminMainMenu(chatId);

  if (data === 'adm:dash') {
    const stats = await getSalesAnalytics('all');
    return sendTelegramMessage(
      chatId,
      [
        `📊 *SELI Live Store Dashboard*`,
        ``,
        `Suzuki Models: *${stats.totalSuzukiModels}* | BYD Models: *${stats.totalBydModels}*`,
        `Active Spare Parts: *${stats.totalProducts}*`,
        `Available Stock Units: *${stats.totalAvailableStockUnits}*`,
        `Out of Stock: *${stats.outOfStockCount}* | Low Stock: *${stats.lowStockCount}*`,
        `Customers: *${stats.totalCustomers}*`,
        `Pending Orders: *${stats.pendingOrdersCount}* | Completed: *${stats.completedOrdersCount}*`,
        `Pending Quotations: *${stats.pendingQuotationsCount}*`,
        `Total Revenue: *$${stats.totalRevenueUsd.toFixed(2)}*`,
      ].join('\n'),
      [
        [
          { text: '🔄 Refresh', callback_data: 'adm:dash' },
          { text: '🧾 Quotations', callback_data: 'adm:quo:list' },
        ],
        [{ text: '⬅️ Main Menu', callback_data: 'adm:menu' }],
      ]
    );
  }

  // ---- ADD SUZUKI / BYD VEHICLE ----
  if (data === 'adm:veh:add:Suzuki' || data === 'adm:veh:add:BYD') {
    const make = data.endsWith('BYD') ? 'BYD' : 'Suzuki';
    await setConv(telegramUserDbId, 'ADD_VEHICLE', 'MODEL', { make });
    return sendTelegramMessage(
      chatId,
      `${make === 'BYD' ? '⚡' : '🚗'} *Add ${make} Vehicle Model*\n\nSend the *Model name* (e.g. ${make === 'BYD' ? '`Atto 3`' : '`Swift`'}):`
    );
  }

  // ---- ADD SPARE PART ----
  if (data === 'adm:prd:add') {
    await setConv(telegramUserDbId, 'ADD_PART', 'MANUFACTURER', {});
    return sendTelegramMessage(chatId, '➕ *Add New Spare Part*\n\nSelect manufacturer:', [
      [
        { text: '🔴 Suzuki', callback_data: 'adm:prd:mfg:SUZUKI' },
        { text: '🔵 BYD', callback_data: 'adm:prd:mfg:BYD' },
      ],
      [{ text: '⬅️ Cancel', callback_data: 'adm:menu' }],
    ]);
  }

  if (data.startsWith('adm:prd:mfg:')) {
    const manufacturer = data.endsWith('BYD') ? 'BYD' : 'SUZUKI';
    await setConv(telegramUserDbId, 'ADD_PART', 'NAME', { manufacturer });
    return sendTelegramMessage(chatId, `➕ Manufacturer set to *${manufacturer}*.\n\nSend the *Spare Part Name*:`);
  }

  if (data.startsWith('adm:prd:cat:')) {
    const categoryId = data.replace('adm:prd:cat:', '');
    const conv = await db.telegramConversation.findUnique({ where: { telegramUserId: telegramUserDbId } });
    const state: WizardState = conv?.stateJson ? JSON.parse(conv.stateJson) : {};
    state.categoryId = categoryId;
    await setConv(telegramUserDbId, 'ADD_PART', 'SKU', state);
    return sendTelegramMessage(chatId, 'Enter unique *SKU* (e.g. `SELI-SZ-105`):');
  }

  if (data === 'adm:prd:list') {
    const parts = await db.product.findMany({
      include: { inventory: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    const text = parts
      .map(
        (p) =>
          `• [${p.manufacturer}] *${p.name}*\n  SKU: \`${p.sku}\` | $${p.sellingPrice.toFixed(2)} | Stock: ${p.inventory?.quantity ?? 0} | ${p.isActive ? 'LIVE' : 'DRAFT'}`
      )
      .join('\n\n');
    return sendTelegramMessage(chatId, `📦 *Latest Spare Parts:*\n\n${text}`, [
      [{ text: '➕ Add Spare Part', callback_data: 'adm:prd:add' }, { text: '⬅️ Menu', callback_data: 'adm:menu' }],
    ]);
  }

  if (data === 'adm:cat:list') {
    const cats = await db.category.findMany({ where: { parentId: null }, orderBy: { sortOrder: 'asc' } });
    return sendTelegramMessage(
      chatId,
      `🏷 *Categories:*\n\n` + cats.map((c, i) => `${i + 1}. ${c.name}`).join('\n'),
      [[{ text: '⬅️ Menu', callback_data: 'adm:menu' }]]
    );
  }

  // ---- QUICK STOCK & PRICE ----
  if (data === 'adm:stk:menu') {
    await setConv(telegramUserDbId, 'SET_STOCK', 'INPUT', {});
    return sendTelegramMessage(chatId, '📥 *Manage Stock*\nSend: `SKU QUANTITY`\nExample: `SELI-SZ-ENG-001 40`');
  }
  if (data === 'adm:prc:menu') {
    await setConv(telegramUserDbId, 'SET_PRICE', 'INPUT', {});
    return sendTelegramMessage(chatId, '💲 *Manage Prices*\nSend: `SKU NEW_PRICE_USD`\nExample: `SELI-SZ-ENG-001 16.50`');
  }

  // ---- ORDERS ----
  if (data === 'adm:ord:list') {
    const orders = await db.order.findMany({ orderBy: { createdAt: 'desc' }, take: 6 });
    if (orders.length === 0) {
      return sendTelegramMessage(chatId, 'No orders found.', [[{ text: '⬅️ Menu', callback_data: 'adm:menu' }]]);
    }
    const text = orders
      .map((o) => `• *${o.orderNumber}* — $${o.totalAmount.toFixed(2)} | Status: *${o.status}*`)
      .join('\n');
    const btns: InlineButton[][] = orders.slice(0, 4).map((o) => [
      { text: `✅ Ready #${o.orderNumber.slice(-4)}`, callback_data: `adm:ord:s:${o.id}:READY_FOR_PICKUP` },
      { text: `🚚 Ship #${o.orderNumber.slice(-4)}`, callback_data: `adm:ord:s:${o.id}:SHIPPED` },
    ]);
    btns.push([{ text: '⬅️ Menu', callback_data: 'adm:menu' }]);
    return sendTelegramMessage(chatId, `📋 *Recent Orders:*\n\n${text}`, btns);
  }

  if (data.startsWith('adm:ord:s:')) {
    const [, , , orderId, nextStatus] = data.split(':');
    const updated = await updateOrderStatus({
      orderId,
      status: nextStatus,
      actorType: 'ADMIN_TELEGRAM',
      actorName: adminLabel,
      note: `Updated via Telegram Bot`,
    });
    return sendTelegramMessage(chatId, `✅ Order *${updated.orderNumber}* updated to *${updated.status}*!`, [
      [{ text: '📋 View Orders', callback_data: 'adm:ord:list' }, { text: '⬅️ Menu', callback_data: 'adm:menu' }],
    ]);
  }

  // ---- QUOTATIONS ----
  if (data === 'adm:quo:list') {
    const quotes = await db.quotation.findMany({ orderBy: { createdAt: 'desc' }, take: 6 });
    if (quotes.length === 0) {
      return sendTelegramMessage(chatId, 'No quotation requests yet.', [[{ text: '⬅️ Menu', callback_data: 'adm:menu' }]]);
    }
    const lines = quotes.map(
      (q) =>
        `• *${q.quoteNumber}* [${q.status}]\n  ${q.manufacturer} ${q.vehicleModel} ${q.vehicleYear ?? ''} — ${q.partDescription.slice(0, 50)}\n  Phone: ${q.customerPhone}`
    );
    const btns: InlineButton[][] = quotes
      .filter((q) => q.status === 'PENDING')
      .slice(0, 4)
      .map((q) => [{ text: `💬 Reply ${q.quoteNumber}`, callback_data: `adm:quo:rep:${q.id}` }]);
    btns.push([{ text: '⬅️ Menu', callback_data: 'adm:menu' }]);
    return sendTelegramMessage(chatId, `🧾 *Quotation Requests:*\n\n${lines.join('\n\n')}`, btns);
  }

  if (data.startsWith('adm:quo:rep:')) {
    const targetId = data.replace('adm:quo:rep:', '');
    await setConv(telegramUserDbId, 'REPLY_QUOTE', 'TEXT', { targetId });
    return sendTelegramMessage(
      chatId,
      '💬 *Respond to Quotation*\nSend format: `PRICE_USD | DELIVERY_ESTIMATE | NOTE`\nExample: `65 | Same-day pickup | Genuine in stock`'
    );
  }

  // ---- SUPPORT TICKETS ----
  if (data === 'adm:tkt:list') {
    const tickets = await db.supportTicket.findMany({ orderBy: { createdAt: 'desc' }, take: 6 });
    const text =
      tickets.map((t) => `• *${t.ticketNumber}* [${t.status}] — ${t.subject} (${t.customerName})`).join('\n') ||
      'No open customer messages.';
    return sendTelegramMessage(chatId, `💬 *Customer Support Messages:*\n\n${text}`, [
      [{ text: '⬅️ Menu', callback_data: 'adm:menu' }],
    ]);
  }

  // ---- SALES REPORTS ----
  if (data === 'adm:sales:all') {
    const csv = await generateOrdersCsv();
    await sendTelegramDocument(chatId, 'seli-orders-report.csv', csv, '📈 Live SELI Orders & Sales Report');
    const invCsv = await generateInventoryCsv();
    await sendTelegramDocument(chatId, 'seli-inventory-report.csv', invCsv, '📦 Live SELI Inventory Report');
    return;
  }

  // ---- WEBSITE CONTENT & SETTINGS ----
  if (data === 'adm:web:menu') {
    await setConv(telegramUserDbId, 'SET_ANNOUNCEMENT', 'TEXT', {});
    return sendTelegramMessage(chatId, '🌐 *Update Homepage Announcement Bar*\nSend the new banner text to display live on the website:');
  }

  if (data === 'adm:set:menu') {
    return sendTelegramMessage(
      chatId,
      `⚙️ *Store Settings*\nStore: *SELI SUZUKI AND BYD SPARE PARTS*\nWeb Dashboard: \`/admin/settings\`\nSecurity: Numeric Telegram ID verification active.`,
      [[{ text: '⬅️ Main Menu', callback_data: 'adm:menu' }]]
    );
  }

  return sendAdminMainMenu(chatId);
}

export async function handleAdminTextOrMedia(params: {
  chatId: string;
  telegramUserDbId: string;
  text: string;
  imageUrl?: string;
  adminLabel: string;
}) {
  const { chatId, telegramUserDbId, text, imageUrl, adminLabel } = params;
  if (text.toLowerCase() === '/cancel') {
    await setConv(telegramUserDbId, null, null, {});
    return sendTelegramMessage(chatId, 'Cancelled.', [[{ text: '⬅️ Main Menu', callback_data: 'adm:menu' }]]);
  }

  const conv = await db.telegramConversation.findUnique({ where: { telegramUserId: telegramUserDbId } });
  if (!conv?.flow) return sendAdminMainMenu(chatId);
  const state: WizardState = conv.stateJson ? JSON.parse(conv.stateJson) : {};

  // ---- ADD VEHICLE FLOW ----
  if (conv.flow === 'ADD_VEHICLE') {
    if (conv.step === 'MODEL') {
      state.model = text;
      await setConv(telegramUserDbId, 'ADD_VEHICLE', 'YEAR', state);
      return sendTelegramMessage(chatId, `Enter *manufacturing year* (e.g. \`2024\`):`);
    }
    if (conv.step === 'YEAR') {
      state.year = Number(text.replace(/[^0-9]/g, '')) || 2024;
      await setConv(telegramUserDbId, 'ADD_VEHICLE', 'SPEC', state);
      return sendTelegramMessage(
        chatId,
        state.make === 'BYD'
          ? 'Enter *Battery & Range* (e.g. `60.48 kWh Blade LFP / 420 km`):'
          : 'Enter *Engine & Chassis Code* (e.g. `K15B 1.5L / JB74W`):'
      );
    }
    if (conv.step === 'SPEC') {
      const makeName = state.make || 'Suzuki';
      const veh = await db.vehicle.upsert({
        where: { make: makeName },
        update: {},
        create: { make: makeName, slug: slugify(makeName) },
      });
      const slug = slugify(`${makeName}-${state.model}-${state.year}-${Date.now().toString().slice(-3)}`);
      const created = await db.vehicleModel.create({
        data: {
          vehicleId: veh.id,
          slug,
          vehicleName: `${makeName} ${state.model} ${state.year}`,
          model: state.model || 'Model',
          year: state.year || 2024,
          powertrainType: makeName === 'BYD' ? 'BEV' : 'ICE',
          fuelType: makeName === 'BYD' ? 'Electric' : 'Petrol',
          batteryCapacity: makeName === 'BYD' ? text : null,
          engine: makeName === 'Suzuki' ? text : null,
          primaryImageUrl: makeName === 'BYD' ? '/images/cat-safety.png' : '/images/hero-offroad.png',
          isPublished: true,
        },
      });
      await logAudit({ actorName: adminLabel, source: 'TELEGRAM', action: 'CREATE_VEHICLE', entityType: 'VehicleModel', entityId: created.id });
      await setConv(telegramUserDbId, null, null, {});
      return sendTelegramMessage(
        chatId,
        `✅ Published *${created.vehicleName}* live to the website catalog!`,
        [[{ text: '⬅️ Main Menu', callback_data: 'adm:menu' }]]
      );
    }
  }

  // ---- ADD SPARE PART FLOW ----
  if (conv.flow === 'ADD_PART') {
    if (conv.step === 'NAME') {
      state.name = text;
      const cats = await db.category.findMany({ where: { parentId: null }, orderBy: { sortOrder: 'asc' } });
      await setConv(telegramUserDbId, 'ADD_PART', 'CATEGORY', state);
      return sendTelegramMessage(
        chatId,
        'Select a *category*:',
        cats.map((c) => [{ text: c.name, callback_data: `adm:prd:cat:${c.id}` }])
      );
    }
    if (conv.step === 'SKU') {
      state.sku = text.trim().toUpperCase();
      await setConv(telegramUserDbId, 'ADD_PART', 'OEM', state);
      return sendTelegramMessage(chatId, 'Enter *OEM / Part Number* (or `skip`):');
    }
    if (conv.step === 'OEM') {
      state.oemNumber = text.toLowerCase() === 'skip' ? undefined : text;
      await setConv(telegramUserDbId, 'ADD_PART', 'PRICE', state);
      return sendTelegramMessage(chatId, 'Enter *Selling Price in USD* (e.g. `45`):');
    }
    if (conv.step === 'PRICE') {
      const price = Number(text.replace(/[^0-9.]/g, ''));
      if (Number.isNaN(price) || price <= 0) return sendTelegramMessage(chatId, 'Enter a valid positive number.');
      state.sellingPrice = price;
      state.originalPrice = price;
      await setConv(telegramUserDbId, 'ADD_PART', 'STOCK', state);
      return sendTelegramMessage(chatId, 'Enter *Stock Quantity* (e.g. `15`):');
    }
    if (conv.step === 'STOCK') {
      const qty = Math.max(0, parseInt(text, 10) || 0);
      state.quantity = qty;
      await setConv(telegramUserDbId, 'ADD_PART', 'PHOTO', state);
      return sendTelegramMessage(chatId, 'Send a *Product Photo* or type `publish`:');
    }
    if (conv.step === 'PHOTO') {
      const img = imageUrl || '/images/cat-maintenance.png';
      const sku = state.sku || `SELI-TG-${Date.now().toString().slice(-4)}`;
      const created = await db.product.create({
        data: {
          name: state.name || 'New Spare Part',
          slug: slugify(`${state.name}-${sku}`),
          sku,
          oemNumber: state.oemNumber || null,
          manufacturer: state.manufacturer || 'SUZUKI',
          productType: 'GENUINE',
          condition: 'NEW',
          categoryId: state.categoryId!,
          description: `${state.name} added via SELI Telegram Bot.`,
          shortDescription: state.name,
          originalPrice: state.originalPrice || state.sellingPrice || 50,
          sellingPrice: state.sellingPrice || 50,
          status: 'PUBLISHED',
          isActive: true,
          images: { create: [{ url: img, altText: state.name, isPrimary: true }] },
          inventory: { create: { quantity: state.quantity ?? 0, minStockLevel: 5 } },
        },
      });
      await logAudit({ actorName: adminLabel, source: 'TELEGRAM', action: 'CREATE_PRODUCT', entityType: 'Product', entityId: created.id });
      await setConv(telegramUserDbId, null, null, {});
      return sendTelegramMessage(
        chatId,
        `✅ Published *${created.name}* (\`${created.sku}\`) — $${created.sellingPrice.toFixed(2)} | Stock: ${state.quantity}!`,
        [[{ text: '⬅️ Main Menu', callback_data: 'adm:menu' }]]
      );
    }
  }

  // ---- QUICK STOCK ----
  if (conv.flow === 'SET_STOCK') {
    const [skuRaw, qtyRaw] = text.trim().split(/\s+/);
    const prod = await db.product.findUnique({ where: { sku: (skuRaw || '').toUpperCase() }, include: { inventory: true } });
    if (!prod) return sendTelegramMessage(chatId, `SKU \`${skuRaw}\` not found.`);
    const qty = Math.max(0, parseInt(qtyRaw, 10) || 0);
    await adjustStock({
      productId: prod.id,
      quantityDelta: qty - (prod.inventory?.quantity ?? 0),
      type: 'ADJUSTMENT',
      referenceType: 'TELEGRAM',
      note: `Stock set by ${adminLabel}`,
    });
    await setConv(telegramUserDbId, null, null, {});
    return sendTelegramMessage(chatId, `✅ Stock for \`${prod.sku}\` updated to *${qty}*!`, [
      [{ text: '⬅️ Main Menu', callback_data: 'adm:menu' }],
    ]);
  }

  // ---- QUICK PRICE ----
  if (conv.flow === 'SET_PRICE') {
    const [skuRaw, priceRaw] = text.trim().split(/\s+/);
    const price = Number(priceRaw);
    const prod = await db.product.findUnique({ where: { sku: (skuRaw || '').toUpperCase() } });
    if (!prod || Number.isNaN(price) || price <= 0) return sendTelegramMessage(chatId, 'Format: `SKU PRICE`');
    await db.product.update({ where: { id: prod.id }, data: { sellingPrice: price } });
    await setConv(telegramUserDbId, null, null, {});
    return sendTelegramMessage(chatId, `✅ Price for \`${prod.sku}\` updated to *$${price.toFixed(2)}*!`, [
      [{ text: '⬅️ Main Menu', callback_data: 'adm:menu' }],
    ]);
  }

  // ---- REPLY TO QUOTATION ----
  if (conv.flow === 'REPLY_QUOTE' && state.targetId) {
    const [priceStr, delivery, ...noteParts] = text.split('|').map((s) => s.trim());
    const price = Number(priceStr) || 0;
    const q = await db.quotation.findUnique({ where: { id: state.targetId } });
    if (q) {
      await respondToQuotation(q.id, {
        status: 'QUOTED',
        deliveryEstimate: delivery || 'Same-day pickup / 24h courier',
        adminResponse: noteParts.join(' | ') || 'Available in stock.',
        items: [{ productName: q.partDescription.slice(0, 60), partNumber: q.partNumber, unitPrice: price, quantity: 1, availability: 'IN_STOCK' }],
      });
      await setConv(telegramUserDbId, null, null, {});
      return sendTelegramMessage(chatId, `✅ Quotation *${q.quoteNumber}* replied with *$${price.toFixed(2)}*!`, [
        [{ text: '🧾 Quotations', callback_data: 'adm:quo:list' }, { text: '⬅️ Menu', callback_data: 'adm:menu' }],
      ]);
    }
  }

  // ---- UPDATE ANNOUNCEMENT ----
  if (conv.flow === 'SET_ANNOUNCEMENT') {
    await setStoreSetting('announcement_bar_text', text, 'HOMEPAGE');
    await setConv(telegramUserDbId, null, null, {});
    return sendTelegramMessage(chatId, `✅ Website announcement bar updated live!`, [
      [{ text: '⬅️ Main Menu', callback_data: 'adm:menu' }],
    ]);
  }

  return sendAdminMainMenu(chatId);
}
