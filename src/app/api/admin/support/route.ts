import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { addSupportReply } from '@/lib/services/support';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('support.manage');
  if (errorResponse) return errorResponse;

  const tickets = await db.supportTicket.findMany({
    include: {
      messages: { orderBy: { createdAt: 'asc' } },
      order: { select: { orderNumber: true, status: true } },
      telegramUser: { select: { telegramId: true, username: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });
  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAdmin('support.manage');
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    ticketId: string;
    message: string;
    isInternal?: boolean;
    newStatus?: string;
  };
  const msg = await addSupportReply({
    ticketId: body.ticketId,
    senderType: 'ADMIN',
    senderId: user!.id,
    senderName: user!.name,
    message: body.message,
    isInternal: Boolean(body.isInternal),
    newStatus: body.newStatus,
  });
  return NextResponse.json({ message: msg });
}
