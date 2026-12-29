import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { db } from './db';

export const SESSION_COOKIE_NAME = 'apx_session';

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    return new TextEncoder().encode('apexdrive-dev-fallback-secret-change-in-production-min32');
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  isAdmin: boolean;
  roleName?: string;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      name: String(payload.name),
      isAdmin: Boolean(payload.isAdmin),
      roleName: payload.roleName ? String(payload.roleName) : undefined,
    };
  } catch {
    return null;
  }
}

const isSecureCookie =
  process.env.VERCEL === '1' || (process.env.NEXT_PUBLIC_APP_URL ?? '').startsWith('https://');

export async function setSessionCookie(response: NextResponse, payload: SessionPayload) {
  const token = await signSessionToken(payload);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await db.user.findUnique({
    where: { id: payload.userId },
    include: {
      adminUser: {
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
      },
    },
  });

  if (!user || !user.isActive) return null;

  const isAdmin = Boolean(user.adminUser && user.adminUser.isActive);
  const permissions = isAdmin
    ? user.adminUser!.role.rolePermissions.map((rp) => rp.permission.code)
    : [];

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified,
    preferredCurrency: user.preferredCurrency,
    preferredLanguage: user.preferredLanguage,
    twoFactorEnabled: user.twoFactorEnabled,
    notifyOrderUpdates: user.notifyOrderUpdates,
    notifyPromotions: user.notifyPromotions,
    isAdmin,
    roleName: isAdmin ? user.adminUser!.role.name : undefined,
    permissions,
  };
}

export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }
  return { user, errorResponse: null };
}

export async function requireAdmin(requiredPermission?: string) {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }
  if (!user.isAdmin) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: 'Administrator access required' }, { status: 403 }),
    };
  }
  if (
    requiredPermission &&
    user.roleName !== 'SUPER_ADMIN' &&
    !user.permissions.includes(requiredPermission)
  ) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: `Missing permission: ${requiredPermission}` },
        { status: 403 }
      ),
    };
  }
  return { user, errorResponse: null };
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'local';
}
