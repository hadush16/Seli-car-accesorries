import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { hashPassword, verifyPassword, setSessionCookie, getClientIp } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { verifyTotpCode } from '@/lib/totp';
import { ROLE_PERMISSIONS_MAP } from '@/lib/constants';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().optional(),
});

async function bootstrapOwnerIfEmpty() {
  const userCount = await db.user.count();
  if (userCount > 0) return;

  const perms = ROLE_PERMISSIONS_MAP.SUPER_ADMIN;
  const role = await db.role.upsert({
    where: { name: 'SUPER_ADMIN' },
    update: {},
    create: { name: 'SUPER_ADMIN', description: 'Store Owner with full permissions' },
  });

  for (const code of perms) {
    const p = await db.permission.upsert({
      where: { code },
      update: {},
      create: { code, description: `Permission: ${code}` },
    });
    await db.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: role.id, permissionId: p.id } },
      update: {},
      create: { roleId: role.id, permissionId: p.id },
    });
  }

  const ownerEmail = (process.env.OWNER_EMAIL || 'owner@selispareparts.com').toLowerCase();
  const ownerPassword = process.env.OWNER_PASSWORD || 'SeliOwner@2026!';
  const passwordHash = await hashPassword(ownerPassword);

  const owner = await db.user.create({
    data: {
      email: ownerEmail,
      passwordHash,
      name: 'SELI Store Owner',
      phone: '+251911000000',
      emailVerified: true,
      preferredCurrency: 'USD',
    },
  });

  await db.adminUser.create({
    data: {
      userId: owner.id,
      roleId: role.id,
      isActive: true,
    },
  });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`login:${ip}`, 20, 60_000).allowed) {
    return NextResponse.json({ error: 'Too many login attempts. Please wait a minute.' }, { status: 429 });
  }

  const dbUrl =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    '';
  const isPostgres =
    dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');

  if (process.env.VERCEL === '1' && !isPostgres) {
    return NextResponse.json(
      {
        error:
          'Online database not connected yet. In Vercel Dashboard → Storage, create a PostgreSQL database (Neon/Supabase/Prisma Postgres) and redeploy.',
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please provide a valid email and password.' }, { status: 400 });
    }

    // Auto-create Owner account if database is connected but empty
    await bootstrapOwnerIfEmpty();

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
    return NextResponse.json(
      { error: 'Login failed because the database could not be reached. Check DATABASE_URL configuration.' },
      { status: 500 }
    );
  }
}
