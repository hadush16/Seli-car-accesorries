import { db } from '@/lib/db';

/**
 * SECURITY: Always verify Telegram administrators using their immutable NUMERIC user ID.
 * NEVER trust Telegram usernames alone for authorization.
 */
export async function isTelegramAdminId(telegramId: string | number): Promise<boolean> {
  const numericId = String(telegramId).trim();
  if (!/^\d+$/.test(numericId)) return false;

  const envIds = (process.env.TELEGRAM_ADMIN_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^\d+$/.test(s));

  if (envIds.includes(numericId)) return true;

  const dbAdmin = await db.telegramAdmin.findUnique({
    where: { telegramId: numericId },
  });
  return Boolean(dbAdmin && dbAdmin.isActive);
}

export async function getAdminChatIds(eventType?: string): Promise<string[]> {
  const envIds = (process.env.TELEGRAM_ADMIN_IDS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^\d+$/.test(s));

  const dbAdmins = await db.telegramAdmin.findMany({
    where: { isActive: true },
  });

  const ids = new Set<string>(envIds);
  for (const a of dbAdmins) {
    if (!/^\d+$/.test(a.telegramId)) continue;
    if (eventType && ['LOW_STOCK', 'OUT_OF_STOCK'].includes(eventType) && !a.notifyStock) {
      continue;
    }
    if (eventType && ['NEW_ORDER', 'PAYMENT_CONFIRMED'].includes(eventType) && !a.notifyOrders) {
      continue;
    }
    ids.add(a.telegramId);
  }
  return Array.from(ids);
}
