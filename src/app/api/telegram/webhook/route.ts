import { NextResponse } from 'next/server';
import { processTelegramUpdate, type TelegramUpdate } from '@/lib/telegram/router';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/auth';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`tg_wh:${ip}`, 180, 60_000).allowed) {
    return NextResponse.json({ error: 'Rate limited' }, { status: 429 });
  }

  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const provided = req.headers.get('x-telegram-bot-api-secret-token');
    if (provided !== expectedSecret) {
      return NextResponse.json({ error: 'Invalid Telegram webhook secret token' }, { status: 401 });
    }
  }

  try {
    const update = (await req.json()) as TelegramUpdate;
    const result = await processTelegramUpdate(update);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error('[TelegramWebhook] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed processing update' }, { status: 500 });
  }
}
