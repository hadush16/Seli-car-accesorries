import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { verifyPassword, setSessionCookie, getClientIp } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { verifyTotpCode } from '@/lib/totp';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`login:${ip}`, 20, 60_000).allowed) {
    return NextResponse.json({ error: 'Too many login attempts. Please wait a minute.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please provide a valid email and password.' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const user = await db.user.findUnique({
      where: { email },
      include: { adminUser: { include: { role: true } } },
    });

    if (!user || !user.passwordHash || !user.isActive) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    // Two-Factor Authentication check
    if (user.twoFactorEnabled && user.twoFactorSecret) {
      if (!parsed.data.totpCode) {
        return NextResponse.json({ requires2FA: true, message: 'Enter your 6-digit authenticator code.' });
      }
      const ok = verifyTotpCode(user.twoFactorSecret, parsed.data.totpCode);
      if (!ok) {
        return NextResponse.json({ error: 'Invalid two-factor authentication code.' }, { status: 401 });
      }
    }

    const isAdmin = Boolean(user.adminUser && user.adminUser.isActive);
    const roleName = isAdmin ? user.adminUser!.role.name : undefined;

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        preferredCurrency: user.preferredCurrency,
        preferredLanguage: user.preferredLanguage,
        twoFactorEnabled: user.twoFactorEnabled,
        isAdmin,
        roleName,
      },
    });
    await setSessionCookie(res, {
      userId: user.id,
      email: user.email,
      name: user.name,
      isAdmin,
      roleName,
    });
    return res;
  } catch (err) {
    console.error('[login]', err);
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 });
  }
}
