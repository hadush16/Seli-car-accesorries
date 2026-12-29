import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { hashPassword, setSessionCookie, getClientIp } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { emitStoreEvent } from '@/lib/services/events';
import { getStoreSetting } from '@/lib/services/settings';

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`reg:${ip}`, 15, 60_000).allowed) {
    return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await db.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        passwordHash,
        phone: parsed.data.phone?.trim() || null,
      },
    });

    const notifyNewUser = (await getStoreSetting('telegram_notify_new_user', 'false')) === 'true';
    if (notifyNewUser) {
      await emitStoreEvent({
        type: 'NEW_USER',
        title: 'New Customer Registered',
        body: `Name: ${user.name}\nEmail: ${user.email}`,
        dedupeKey: `new_user:${user.id}`,
      });
    }

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isAdmin: false,
      },
    });
    await setSessionCookie(res, {
      userId: user.id,
      email: user.email,
      name: user.name,
      isAdmin: false,
    });
    return res;
  } catch (err) {
    console.error('[register]', err);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
