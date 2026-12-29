import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import {
  isLiveTelegramConfigured,
  getTelegramBotMe,
  getTelegramWebhookInfo,
  setTelegramWebhook,
} from '@/lib/telegram/api';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('telegram.manage');
  if (errorResponse) return errorResponse;

  const [admins, notifications, usersCount] = await Promise.all([
    db.telegramAdmin.findMany({ orderBy: { createdAt: 'desc' } }),
    db.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
    db.telegramUser.count(),
  ]);

  const live = isLiveTelegramConfigured();
  const [botInfo, webhookInfo] = live
    ? await Promise.all([getTelegramBotMe(), getTelegramWebhookInfo()])
    : [null, null];

  return NextResponse.json({
    liveConfigured: live,
    botUsername: botInfo?.username ?? process.env.TELEGRAM_BOT_USERNAME ?? 'ApexDriveAutoBot',
    webhookInfo,
    envAdminIds: (process.env.TELEGRAM_ADMIN_IDS ?? '').split(',').filter(Boolean),
    admins,
    notifications,
    usersCount,
  });
}

export async function POST(req: Request) {
  const { errorResponse } = await requireAdmin('telegram.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    action: 'add_admin' | 'set_webhook' | 'delete_admin' | 'toggle_admin';
    telegramId?: string;
    label?: string;
    id?: string;
    isActive?: boolean;
    webhookUrl?: string;
  };

  if (body.action === 'add_admin') {
    const numId = (body.telegramId ?? '').trim();
    if (!/^\d+$/.test(numId)) {
      return NextResponse.json(
        { error: 'Telegram Admin ID must be numeric digits only (never username alone).' },
        { status: 400 }
      );
    }
    const admin = await db.telegramAdmin.upsert({
      where: { telegramId: numId },
      update: { label: body.label || 'Store Admin', isActive: true },
      create: { telegramId: numId, label: body.label || 'Store Admin', isActive: true },
    });
    return NextResponse.json({ admin }, { status: 201 });
  }

  if (body.action === 'delete_admin' && body.id) {
    await db.telegramAdmin.delete({ where: { id: body.id } });
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'toggle_admin' && body.id) {
    const admin = await db.telegramAdmin.update({
      where: { id: body.id },
      data: { isActive: Boolean(body.isActive) },
    });
    return NextResponse.json({ admin });
  }

  if (body.action === 'set_webhook' && body.webhookUrl) {
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET || 'apexdrive-webhook-secret';
    const result = await setTelegramWebhook(body.webhookUrl, secret);
    return NextResponse.json({ result });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
