import { db } from '@/lib/db';

export async function getStoreSettings(): Promise<Record<string, string>> {
  const rows = await db.storeSetting.findMany();
  const map: Record<string, string> = {};
  for (const row of rows) map[row.key] = row.value;
  return map;
}

export async function getStoreSetting(key: string, fallback = ''): Promise<string> {
  const row = await db.storeSetting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function setStoreSetting(key: string, value: string, group = 'GENERAL') {
  return db.storeSetting.upsert({
    where: { key },
    update: { value, group },
    create: { key, value, group },
  });
}

export async function getEnabledPaymentMethods(): Promise<string[]> {
  const raw = await getStoreSetting(
    'enabled_payment_methods_json',
    '["STRIPE","PAYPAL","CHAPA","TELEBIRR","CBE_BIRR","BANK_TRANSFER","COD"]'
  );
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return ['BANK_TRANSFER', 'COD'];
  }
}
