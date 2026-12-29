import { EventEmitter } from 'events';
import { db } from '@/lib/db';
import { sendTelegramMessage } from '@/lib/telegram/api';
import { getAdminChatIds } from '@/lib/telegram/auth';

export type StoreEventType =
  | 'NEW_USER'
  | 'NEW_ORDER'
  | 'PAYMENT_CONFIRMED'
  | 'LOW_STOCK'
  | 'OUT_OF_STOCK'
  | 'NEW_SUPPORT'
  | 'NEW_REVIEW'
  | 'ORDER_SHIPPED'
  | 'ORDER_DELIVERED'
  | 'REFUND_REQUESTED';

const globalForEmitter = globalThis as unknown as {
  apexEventBus?: EventEmitter;
};

export const storeEventBus = globalForEmitter.apexEventBus ?? new EventEmitter();
if (!globalForEmitter.apexEventBus) {
  storeEventBus.setMaxListeners(100);
  globalForEmitter.apexEventBus = storeEventBus;
}

export async function emitStoreEvent(params: {
  type: StoreEventType;
  title: string;
  body: string;
  dedupeKey?: string;
  data?: Record<string, unknown>;
}) {
  try {
    if (params.dedupeKey) {
      const exists = await db.notification.findUnique({
        where: { dedupeKey: params.dedupeKey },
      });
      if (exists) return exists;
    }

    const notification = await db.notification.create({
      data: {
        type: params.type,
        title: params.title,
        body: params.body,
        dataJson: params.data ? JSON.stringify(params.data) : null,
        dedupeKey: params.dedupeKey ?? null,
        channel: 'ALL',
      },
    });

    // Broadcast to connected admin SSE streams
    storeEventBus.emit('store-event', notification);

    // Dispatch to authorized Telegram admins
    const adminChatIds = await getAdminChatIds(params.type);
    if (adminChatIds.length > 0) {
      const iconMap: Record<StoreEventType, string> = {
        NEW_USER: '👤',
        NEW_ORDER: '🛒',
        PAYMENT_CONFIRMED: '💳',
        LOW_STOCK: '⚠️',
        OUT_OF_STOCK: '🚨',
        NEW_SUPPORT: '💬',
        NEW_REVIEW: '⭐',
        ORDER_SHIPPED: '🚚',
        ORDER_DELIVERED: '✅',
        REFUND_REQUESTED: '↩️',
      };

      const text = `${iconMap[params.type]} *${params.title}*\n\n${params.body}`;
      let inlineKeyboard: Array<Array<{ text: string; callback_data: string }>> | undefined;

      if (params.type === 'NEW_ORDER' && params.data?.orderId) {
        const oid = String(params.data.orderId);
        inlineKeyboard = [
          [
            { text: '👁 View Full Order', callback_data: `adm:ord:v:${oid}` },
            { text: '✅ Confirm Order', callback_data: `adm:ord:s:${oid}:CONFIRMED` },
          ],
          [
            { text: '💳 Confirm Payment', callback_data: `adm:ord:s:${oid}:PAID` },
            { text: '❌ Reject Order', callback_data: `adm:ord:s:${oid}:CANCELLED` },
          ],
          [
            { text: '⚙️ Processing', callback_data: `adm:ord:s:${oid}:PROCESSING` },
            { text: '🚚 Shipped', callback_data: `adm:ord:s:${oid}:SHIPPED` },
          ],
          [
            { text: '🏁 Delivered', callback_data: `adm:ord:s:${oid}:DELIVERED` },
            { text: '📞 Contact Customer', callback_data: `adm:ord:c:${oid}` },
          ],
        ];
      } else if (params.type === 'NEW_SUPPORT' && params.data?.ticketId) {
        const tid = String(params.data.ticketId);
        inlineKeyboard = [
          [{ text: '💬 Reply to Ticket', callback_data: `adm:tkt:r:${tid}` }],
        ];
      }

      for (const chatId of adminChatIds) {
        await sendTelegramMessage(chatId, text, inlineKeyboard);
      }

      await db.notification.update({
        where: { id: notification.id },
        data: { sentAt: new Date() },
      });
    }

    return notification;
  } catch (err) {
    console.error('[StoreEvent] Failed emitting event:', err);
    return null;
  }
}
