import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dbUrl =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    '';

  const isVercel = process.env.VERCEL === '1';
  const isPostgres =
    dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');
  const dbProvider = isPostgres ? 'postgresql' : dbUrl ? 'sqlite' : 'none';

  if (isVercel && !isPostgres) {
    return NextResponse.json(
      {
        ok: false,
        dbConnected: false,
        dbProvider,
        hasOwnerAccount: false,
        productCount: 0,
        vehicleCount: 0,
        hint: 'Attach a PostgreSQL database (Neon/Supabase/Prisma Postgres) in Vercel Dashboard → Storage, then redeploy.',
      },
      { status: 503 }
    );
  }

  try {
    const [adminCount, productCount, vehicleCount] = await Promise.all([
      db.adminUser.count(),
      db.product.count(),
      db.vehicleModel.count(),
    ]);
    return NextResponse.json({
      ok: true,
      dbConnected: true,
      dbProvider,
      hasOwnerAccount: adminCount > 0,
      productCount,
      vehicleCount,
      hint: adminCount > 0 ? 'Ready.' : 'Connected, no admin account yet — sign in once to auto-bootstrap or run db:seed.',
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        dbConnected: false,
        dbProvider,
        hasOwnerAccount: false,
        productCount: 0,
        vehicleCount: 0,
        hint: err instanceof Error ? err.message : 'Database connection error',
      },
      { status: 503 }
    );
  }
}
