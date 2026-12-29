import { db } from '@/lib/db';
import { saveTelegramFileById } from '@/lib/storage';
import { answerCallbackQuery, sendTelegramMessage } from './api';
import { isTelegramAdminId } from './auth';
import { handleAdminCallback, handleAdminTextOrMedia, sendAdminMainMenu } from './admin-handlers';
import {
  handleCustomerCallback,
  handleCustomerTextOrMedia,
  sendCustomerWelcome,
} from './customer-handlers';

export interface TelegramUpdate {
  update_id: number | string;
  message?: {
    message_id: number;
    from: { id: number | string; username?: string; first_name?: string; last_name?: string };
    chat: { id: number | string };
    text?: string;
    caption?: string;
    photo?: Array<{ file_id: string }>;
    document?: { file_id: string; mime_type?: string };
  };
  callback_query?: {
    id: string;
    from: { id: number | string; username?: string; first_name?: string; last_name?: string };
    message?: { chat: { id: number | string } };
    data?: string;
  };
}

export async function processTelegramUpdate(update: TelegramUpdate): Promise<{
  processed: boolean;
  duplicate?: boolean;
  role?: 'ADMIN' | 'CUSTOMER';
}> {
  const updateIdStr = String(update.update_id);

  // Idempotency protection: ignore duplicate webhook deliveries
  const already = await db.telegramProcessedUpdate.findUnique({
    where: { updateId: updateIdStr },
  });
  if (already) {
    return { processed: false, duplicate: true };
  }
  await db.telegramProcessedUpdate.create({
    data: { updateId: updateIdStr },
  });

  const from = update.message?.from ?? update.callback_query?.from;
  if (!from) return { processed: false };

  const telegramId = String(from.id);
  const chatId = String(
    update.message?.chat.id ?? update.callback_query?.message?.chat.id ?? from.id
  );
  const displayName = [from.first_name, from.last_name].filter(Boolean).join(' ') || from.username || 'Telegram User';

  const tgUser = await db.telegramUser.upsert({
    where: { telegramId },
    update: {
      username: from.username ?? undefined,
      firstName: from.first_name ?? undefined,
      lastName: from.last_name ?? undefined,
      lastActiveAt: new Date(),
    },
    create: {
      telegramId,
      username: from.username ?? null,
      firstName: from.first_name ?? null,
      lastName: from.last_name ?? null,
    },
  });

  const isAdmin = await isTelegramAdminId(telegramId);

  // Callback query handling
  if (update.callback_query?.data) {
    const data = update.callback_query.data;
    await answerCallbackQuery(update.callback_query.id);

    if (data.startsWith('adm:')) {
      if (!isAdmin) {
        await sendTelegramMessage(
          chatId,
          '⛔ *Access Denied.* Administrator privileges are restricted to verified numeric Telegram IDs.'
        );
        return { processed: true, role: 'CUSTOMER' };
      }
      await handleAdminCallback(chatId, tgUser.id, data, `${displayName} (TG:${telegramId})`);
      return { processed: true, role: 'ADMIN' };
    }

    await handleCustomerCallback(chatId, tgUser.id, data);
    return { processed: true, role: isAdmin ? 'ADMIN' : 'CUSTOMER' };
  }

  // Message handling
  if (update.message) {
    const text = (update.message.text ?? update.message.caption ?? '').trim();
    let attachmentUrl: string | undefined;
    let attachmentType: 'IMAGE' | 'DOCUMENT' | undefined;

    if (update.message.photo && update.message.photo.length > 0) {
      const largest = update.message.photo[update.message.photo.length - 1];
      const saved = await saveTelegramFileById(largest.file_id);
      if (saved) {
        attachmentUrl = saved.url;
        attachmentType = 'IMAGE';
      }
    } else if (update.message.document) {
      const saved = await saveTelegramFileById(update.message.document.file_id);
      if (saved) {
        attachmentUrl = saved.url;
        attachmentType = saved.type;
      }
    }

    if (text === '/admin') {
      if (!isAdmin) {
        await sendTelegramMessage(
          chatId,
          '⛔ *Unauthorized.* Your numeric Telegram ID (`' +
            telegramId +
            '`) is not listed as an administrator.'
        );
        return { processed: true, role: 'CUSTOMER' };
      }
      await sendAdminMainMenu(chatId);
      return { processed: true, role: 'ADMIN' };
    }

    if (text === '/shop' || text === '/customer') {
      await sendCustomerWelcome(chatId);
      return { processed: true, role: isAdmin ? 'ADMIN' : 'CUSTOMER' };
    }

    if (text === '/start') {
      if (isAdmin) {
        await sendAdminMainMenu(chatId);
        return { processed: true, role: 'ADMIN' };
      }
      await sendCustomerWelcome(chatId);
      return { processed: true, role: 'CUSTOMER' };
    }

    if (text === '/addproduct' && isAdmin) {
      await handleAdminCallback(chatId, tgUser.id, 'adm:prd:add', `${displayName} (TG:${telegramId})`);
      return { processed: true, role: 'ADMIN' };
    }

    if (isAdmin) {
      await handleAdminTextOrMedia({
        chatId,
        telegramUserDbId: tgUser.id,
        text,
        imageUrl: attachmentType === 'IMAGE' ? attachmentUrl : undefined,
        adminLabel: `${displayName} (TG:${telegramId})`,
      });
      return { processed: true, role: 'ADMIN' };
    }

    await handleCustomerTextOrMedia({
      chatId,
      telegramUserDbId: tgUser.id,
      customerName: displayName,
      text,
      attachmentUrl,
      attachmentType,
    });
    return { processed: true, role: 'CUSTOMER' };
  }

  return { processed: false };
}
