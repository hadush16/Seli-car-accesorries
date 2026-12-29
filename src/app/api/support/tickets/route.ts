import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSessionUser, getClientIp } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { createSupportTicket } from '@/lib/services/support';

export const dynamic = 'force-dynamic';

const ticketSchema = z.object({
  customerName: z.string().min(2).max(100),
  customerEmail: z.string().email().optional(),
  customerPhone: z.string().optional(),
  orderNumber: z.string().optional(),
  subject: z.string().min(3).max(150),
  category: z.string().default('GENERAL'),
  message: z.string().min(5).max(3000),
  attachmentUrl: z.string().optional(),
  attachmentType: z.enum(['IMAGE', 'DOCUMENT']).optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ tickets: [] });

  const tickets = await db.supportTicket.findMany({
    where: { userId: user.id },
    include: { messages: { where: { isInternal: false }, orderBy: { createdAt: 'asc' } } },
    orderBy: { updatedAt: 'desc' },
  });
  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`support:${ip}`, 15, 60_000).allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded. Please wait briefly.' }, { status: 429 });
  }

  const parsed = ticketSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  }

  const user = await getSessionUser();
  const ticket = await createSupportTicket({
    ...parsed.data,
    userId: user?.id ?? null,
    customerName: user?.name ?? parsed.data.customerName,
    customerEmail: user?.email ?? parsed.data.customerEmail,
    source: 'WEB',
  });
  return NextResponse.json({ ticket }, { status: 201 });
}
