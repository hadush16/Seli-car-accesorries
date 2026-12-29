import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { clearCapturedMessages, getCapturedMessages } from '@/lib/telegram/api';
import { processTelegramUpdate } from '@/lib/telegram/router';

/**
 * Interactive Telegram Bot Simulator endpoint.
 * Runs the EXACT same router, DB services, RBAC checks, and inline keyboards as the live webhook.
 */
export async function POST(req: Request) {
  const { errorResponse } = await requireAdmin('telegram.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    asRole: 'ADMIN' | 'CUSTOMER';
    text?: string;
    callbackData?: string;
    customTelegramId?: string;
  };

  const telegramId =
    body.customTelegramId ?? (body.asRole === 'ADMIN' ? '100000001' : '900000099');
  const firstName = body.asRole === 'ADMIN' ? 'Store Owner' : 'Demo Shopper';

  clearCapturedMessages();

  const updateId = `sim-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  if (body.callbackData) {
    await processTelegramUpdate({
      update_id: updateId,
      callback_query: {
        id: `cb-${updateId}`,
        from: { id: telegramId, first_name: firstName },
        message: { chat: { id: telegramId } },
        data: body.callbackData,
      },
    });
  } else {
    await processTelegramUpdate({
      update_id: updateId,
      message: {
        message_id: Date.now(),
        from: { id: telegramId, first_name: firstName },
        chat: { id: telegramId },
        text: body.text || '/start',
      },
    });
  }

  const messages = getCapturedMessages(telegramId);
  return NextResponse.json({ messages });
}
