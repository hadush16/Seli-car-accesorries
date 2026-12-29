import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';

const subSchema = z.object({ email: z.string().email() });

export async function POST(req: Request) {
  const parsed = subSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  await db.newsletterSubscriber.upsert({
    where: { email: parsed.data.email.toLowerCase() },
    update: { isActive: true },
    create: { email: parsed.data.email.toLowerCase() },
  });
  return NextResponse.json({ ok: true, message: 'Subscribed to ApexDrive offers & guides!' });
}
