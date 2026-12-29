import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword, requireAdmin } from '@/lib/auth';
import { logAudit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('users.manage');
  if (errorResponse) return errorResponse;

  const [admins, roles, auditLogs] = await Promise.all([
    db.adminUser.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, twoFactorEnabled: true, createdAt: true } },
        role: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
    db.role.findMany({ orderBy: { name: 'asc' } }),
    db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 40 }),
  ]);

  return NextResponse.json({ admins, roles, auditLogs });
}

export async function POST(req: Request) {
  const { user: actor, errorResponse } = await requireAdmin('users.manage');
  if (errorResponse) return errorResponse;

  try {
    const body = (await req.json()) as {
      name: string;
      email: string;
      password: string;
      roleId: string;
    };

    const email = body.email.trim().toLowerCase();
    const passwordHash = await hashPassword(body.password);

    const newUser = await db.user.upsert({
      where: { email },
      update: { name: body.name.trim(), passwordHash },
      create: {
        email,
        name: body.name.trim(),
        passwordHash,
        emailVerified: true,
      },
    });

    const admin = await db.adminUser.upsert({
      where: { userId: newUser.id },
      update: { roleId: body.roleId, isActive: true },
      create: { userId: newUser.id, roleId: body.roleId, isActive: true },
      include: { user: { select: { id: true, name: true, email: true } }, role: true },
    });

    await logAudit({
      actorId: actor!.id,
      actorName: actor!.name,
      source: 'ADMIN_WEB',
      action: 'CREATE_ADMIN_USER',
      entityType: 'AdminUser',
      entityId: admin.id,
      meta: { email, role: admin.role.name },
    });

    return NextResponse.json({ admin }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to add admin user' },
      { status: 400 }
    );
  }
}

export async function PATCH(req: Request) {
  const { user: actor, errorResponse } = await requireAdmin('users.manage');
  if (errorResponse) return errorResponse;

  const body = (await req.json()) as { id: string; roleId?: string; isActive?: boolean };
  const updated = await db.adminUser.update({
    where: { id: body.id },
    data: {
      roleId: body.roleId ?? undefined,
      isActive: body.isActive ?? undefined,
    },
    include: { user: { select: { id: true, name: true, email: true } }, role: true },
  });

  await logAudit({
    actorId: actor!.id,
    actorName: actor!.name,
    source: 'ADMIN_WEB',
    action: 'UPDATE_ADMIN_USER',
    entityType: 'AdminUser',
    entityId: updated.id,
  });

  return NextResponse.json({ admin: updated });
}
