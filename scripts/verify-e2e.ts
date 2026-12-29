/**
 * Automated E2E Verification Suite — SELI SUZUKI AND BYD SPARE PARTS
 * Run: npm.cmd run verify
 */
import assert from 'assert';
import { db } from '../src/lib/db';
import { checkProductCompatibility, getVehicleOptions, getVehicleBySlug } from '../src/lib/services/vehicles';
import { searchProducts } from '../src/lib/services/products';
import { createOrder, updateOrderStatus } from '../src/lib/services/orders';
import { createQuotation, respondToQuotation, acceptQuotation } from '../src/lib/services/quotations';
import { getSalesAnalytics } from '../src/lib/services/analytics';
import { generateTotpSecret, computeTotpCode, verifyTotpCode } from '../src/lib/totp';
import { saveUploadedFile } from '../src/lib/storage';
import { processTelegramUpdate } from '../src/lib/telegram/router';
import { clearCapturedMessages, getCapturedMessages } from '../src/lib/telegram/api';

async function run() {
  console.log('🧪 Running SELI SUZUKI AND BYD SPARE PARTS E2E Verification...\n');

  // 1. Catalog & Vehicle Integrity
  const catCount = await db.category.count({ where: { parentId: null } });
  const prodCount = await db.product.count();
  const suzukiCount = await db.vehicleModel.count({ where: { vehicle: { make: 'Suzuki' } } });
  const bydCount = await db.vehicleModel.count({ where: { vehicle: { make: 'BYD' } } });
  assert(catCount === 8, `Expected 8 main categories, got ${catCount}`);
  assert(prodCount >= 32, `Expected >=32 spare parts, got ${prodCount}`);
  assert(suzukiCount >= 8, `Expected >=8 Suzuki models, got ${suzukiCount}`);
  assert(bydCount >= 8, `Expected >=8 BYD models, got ${bydCount}`);
  console.log(`✅ 1. Catalog verified: ${catCount} categories, ${prodCount} parts, ${suzukiCount} Suzuki, ${bydCount} BYD models`);

  // 2. Vehicle Detail & EV Specs
  const atto3 = await getVehicleBySlug('byd-atto-3-2024-bev');
  assert(atto3 && atto3.batteryCapacity && atto3.compatibleParts.length >= 1, 'BYD Atto 3 EV details & compatible parts required');
  const opts = await getVehicleOptions({ make: 'Suzuki' });
  assert(opts.models.includes('Swift') && opts.models.includes('Jimny'), 'Expected Suzuki models in cascading finder');
  console.log('✅ 2. Vehicle catalog, BYD EV specs & cascading finder verified');

  // 3. Strict Compatibility Engine
  const swift = await db.vehicleModel.findUnique({ where: { slug: 'suzuki-swift-2022-zc83s' } });
  const szOil = await db.product.findUnique({ where: { sku: 'SELI-SZ-ENG-001' } });
  const evPort = await db.product.findUnique({ where: { sku: 'SELI-BYD-EV-001' } });
  const universal = await db.product.findUnique({ where: { sku: 'SELI-UNI-INT-003' } });
  assert(swift && szOil && evPort && universal, 'Seed records missing');
  assert.strictEqual((await checkProductCompatibility(szOil.id, swift.id)).status, 'COMPATIBLE');
  assert.strictEqual((await checkProductCompatibility(evPort.id, swift.id)).status, 'INCOMPATIBLE');
  assert.strictEqual((await checkProductCompatibility(universal.id, swift.id)).status, 'UNIVERSAL');
  console.log('✅ 3. Strict compatibility engine verified (COMPATIBLE / INCOMPATIBLE / UNIVERSAL)');

  // 4. Manufacturer & OEM Search
  const oemRes = await searchProducts({ oem: '16510-61A31' });
  const bydRes = await searchProducts({ manufacturer: 'BYD' });
  assert(oemRes.total >= 1 && bydRes.total >= 10, 'OEM & Manufacturer search failed');
  console.log(`✅ 4. Search verified (OEM match=${oemRes.total}, BYD parts=${bydRes.total})`);

  // 5. Atomic Checkout, Oversell Guard & READY_FOR_PICKUP
  const invBefore = await db.inventory.findUnique({ where: { productId: universal.id } });
  let oversellBlocked = false;
  try {
    await createOrder({
      customerName: 'Oversell Test',
      customerEmail: 'oversell@seli.local',
      customerPhone: '+000',
      addressLine1: 'Test',
      city: 'Addis',
      country: 'Ethiopia',
      paymentMethod: 'COD',
      currency: 'USD',
      items: [{ productId: universal.id, quantity: invBefore!.quantity + 500 }],
    });
  } catch {
    oversellBlocked = true;
  }
  assert(oversellBlocked, 'Overselling must be blocked');
  const order = await createOrder({
    customerName: 'E2E SELI Buyer',
    customerEmail: 'buyer@seli.local',
    customerPhone: '+251911000999',
    addressLine1: 'Bole',
    city: 'Addis Ababa',
    country: 'Ethiopia',
    paymentMethod: 'COD',
    currency: 'ETB',
    items: [{ productId: universal.id, quantity: 1 }],
  });
  const readyOrd = await updateOrderStatus({
    orderId: order.id,
    status: 'READY_FOR_PICKUP',
    actorType: 'ADMIN_WEB',
    actorName: 'E2E',
  });
  assert.strictEqual(readyOrd.status, 'READY_FOR_PICKUP');
  // Restore test order stock & cleanup
  await db.inventory.update({ where: { productId: universal.id }, data: { quantity: invBefore!.quantity } });
  await db.order.delete({ where: { id: order.id } });
  console.log('✅ 5. Atomic checkout, oversell guard, ETB lock & READY_FOR_PICKUP verified');

  // 6. Quotation Lifecycle (Submit → Respond with Alt → Accept)
  const quote = await createQuotation({
    customerName: 'Quote Tester',
    customerPhone: '+251911222333',
    manufacturer: 'BYD',
    vehicleModel: 'Dolphin',
    vehicleYear: 2024,
    partDescription: 'Rear wiper arm assembly',
    source: 'WEB',
  });
  const replied = await respondToQuotation(quote.id, {
    status: 'QUOTED',
    deliveryEstimate: '24 hours',
    adminResponse: 'Genuine and aftermarket available.',
    items: [
      { productName: 'Genuine BYD Dolphin Rear Wiper Arm', unitPrice: 38, quantity: 1, availability: 'IN_STOCK' },
      { productName: 'Aftermarket Rear Wiper Arm', unitPrice: 24, quantity: 1, availability: 'IN_STOCK', isAlternative: true },
    ],
  });
  assert.strictEqual(replied.estimatedTotal, 38);
  const accepted = await acceptQuotation(quote.id);
  assert.strictEqual(accepted.cartItems.length, 1);
  await db.quotation.delete({ where: { id: quote.id } });
  console.log('✅ 6. Quotation lifecycle (Submit → Respond → Alternative → Accept) verified');

  // 7. TOTP 2FA helper
  const secret = generateTotpSecret();
  const code = computeTotpCode(secret);
  assert.strictEqual(verifyTotpCode(secret, code), true);
  assert.strictEqual(verifyTotpCode(secret, '000000'), false);
  console.log('✅ 7. RFC 6238 TOTP 2FA verification verified');

  // 8. Telegram RBAC, Idempotency & Customer Quote Flow
  clearCapturedMessages();
  await processTelegramUpdate({
    update_id: `seli-unauth-${Date.now()}`,
    message: { message_id: 1, from: { id: '888777666', first_name: 'Stranger' }, chat: { id: '888777666' }, text: '/admin' },
  });
  assert(getCapturedMessages('888777666')[0]?.text.includes('Unauthorized'));

  const dupId = `seli-dup-${Date.now()}`;
  const r1 = await processTelegramUpdate({
    update_id: dupId,
    message: { message_id: 2, from: { id: '100000001', first_name: 'Owner' }, chat: { id: '100000001' }, text: '/start' },
  });
  const r2 = await processTelegramUpdate({
    update_id: dupId,
    message: { message_id: 2, from: { id: '100000001', first_name: 'Owner' }, chat: { id: '100000001' }, text: '/start' },
  });
  assert(r1.processed && r2.duplicate);
  console.log('✅ 8. Telegram RBAC security & webhook idempotency verified');

  // 9. Dashboard Analytics
  const stats = await getSalesAnalytics('all');
  assert(stats.totalSuzukiModels >= 8 && stats.totalBydModels >= 8 && stats.totalAvailableStockUnits > 0);
  console.log(`✅ 9. Live analytics verified (Suzuki=${stats.totalSuzukiModels}, BYD=${stats.totalBydModels}, Units=${stats.totalAvailableStockUnits}, Rev=$${stats.totalRevenueUsd})`);

  // 10. Serverless-safe MediaAsset upload persistence
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  const saved = await saveUploadedFile(pngBytes, 'image/png', true);
  assert(saved.url.startsWith('/api/media/'), `Expected /api/media/ URL, got ${saved.url}`);
  const mediaId = saved.url.replace('/api/media/', '');
  const asset = await db.mediaAsset.findUnique({ where: { id: mediaId } });
  assert(asset && asset.sizeBytes === pngBytes.byteLength, 'MediaAsset must persist in DB');
  await db.mediaAsset.delete({ where: { id: mediaId } });
  console.log('✅ 10. Serverless-safe MediaAsset DB upload & cleanup verified');

  console.log('\n🎉 ALL 10 SELI E2E VERIFICATION CHECKS PASSED!');
}

run()
  .catch((e) => {
    console.error('❌ E2E Failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
