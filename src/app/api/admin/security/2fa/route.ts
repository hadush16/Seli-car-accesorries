import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { generateTotpSecret, getTotpUri, verifyTotpCode } from '@/lib/totp';
import { logAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const rec = await db.user.findUnique({
    where: { id: user!.id },
    select: { twoFactorEnabled: true },
  });
  return NextResponse.json({ twoFactorEnabled: Boolean(rec?.twoFactorEnabled) });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as {
    action: 'generate' | 'enable' | 'disable';
    secret?: string;
    code?: string;
  };

  if (body.action === 'generate') {
    const secret = generateTotpSecret();
    const otpauthUri = getTotpUri(secret, user!.email);
    await db.user.update({
      where: { id: user!.id },
      data: { twoFactorSecret: secret },
    });
    return NextResponse.json({ secret, otpauthUri });
  }

  if (body.action === 'enable') {
    const rec = await db.user.findUnique({ where: { id: user!.id } });
    const secret = body.secret || rec?.twoFactorSecret;
    if (!secret || !body.code) {
      return NextResponse.json({ error: 'Secret and 6-digit code are required.' }, { status: 400 });
    }
    if (!verifyTotpCode(secret, body.code)) {
      return NextResponse.json({ error: 'Invalid verification code. Try again.' }, { status: 400 });
    }
    await db.user.update({
      where: { id: user!.id },
      data: { twoFactorEnabled: true, twoFactorSecret: secret },
    });
    await logAudit({
      actorId: user!.id,
      actorName: user!.name,
      source: 'ADMIN_WEB',
      action: 'ENABLE_2FA',
      entityType: 'User',
      entityId: user!.id,
    });
    return NextResponse.json({ ok: true, twoFactorEnabled: true });
  }

  if (body.action === 'disable') {
    await db.user.update({
      where: { id: user!.id },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });
    await logAudit({
      actorId: user!.id,
      actorName: user!.name,
      source: 'ADMIN_WEB',
      action: 'DISABLE_2FA',
      entityType: 'User',
      entityId: user!.id,
    });
    return NextResponse.json({ ok: true, twoFactorEnabled: false });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
