import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const prismaDir = path.join(root, 'prisma');
const targetSchema = path.join(prismaDir, 'schema.prisma');
const sqliteSchema = path.join(prismaDir, 'schema.sqlite.prisma');
const pgSchema = path.join(prismaDir, 'schema.postgresql.prisma');

const generateOnly = process.argv.includes('--generate-only');
const dbUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  '';

const isPostgres =
  dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');

// Ensure DATABASE_URL is populated for Prisma CLI when Vercel provides POSTGRES_* vars
const env = { ...process.env };
if (dbUrl && !env.DATABASE_URL) {
  env.DATABASE_URL = dbUrl;
}

if (isPostgres) {
  console.log('[prepare-prisma] Detected PostgreSQL database URL — activating schema.postgresql.prisma');
  if (fs.existsSync(pgSchema)) {
    fs.copyFileSync(pgSchema, targetSchema);
  }
} else {
  console.log('[prepare-prisma] Using SQLite schema (local development)');
  if (fs.existsSync(sqliteSchema)) {
    fs.copyFileSync(sqliteSchema, targetSchema);
  }
}

execSync('npx prisma generate', { stdio: 'inherit', env });

if (!generateOnly && isPostgres) {
  try {
    console.log('[prepare-prisma] Syncing PostgreSQL schema (prisma db push)...');
    execSync('npx prisma db push --skip-generate --accept-data-loss', {
      stdio: 'inherit',
      env,
    });

    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });
    try {
      const adminCount = await prisma.adminUser.count();
      if (adminCount === 0) {
        console.log('[prepare-prisma] Empty database detected — running initial SELI seed...');
        execSync('npx tsx prisma/seed.ts', { stdio: 'inherit', env });
      } else {
        console.log(`[prepare-prisma] Database already initialized (${adminCount} admin user(s)).`);
      }
    } finally {
      await prisma.$disconnect();
    }
  } catch (err) {
    console.warn(
      '[prepare-prisma] Warning: could not push/seed PostgreSQL during build:',
      err instanceof Error ? err.message : err
    );
  }
}
