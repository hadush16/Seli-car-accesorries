import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { addSupportReply } from '@/lib/services/support';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getSessionUser();
  const ticket = await db.supportTicket.findUnique({ where: { id } });
  if (!ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });

  if (ticket.userId && (!user || (ticket.userId !== user.id && !user.isAdmin))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { message, attachmentUrl, attachmentType } = (await req.json()) as {
    message: string;
    attachmentUrl?: string;
    attachmentType?: 'IMAGE' | 'DOCUMENT';
  };
  if (!message || message.trim().length < 1) {
    return NextResponse.json({ error: 'Message required' }, { status: 400 });
  }

  const msg = await addSupportReply({
    ticketId: ticket.id,
    senderType: 'CUSTOMER',
    senderId: user?.id ?? null,
    senderName: user?.name ?? ticket.customerName,
    message: message.trim(),
    attachmentUrl,
    attachmentType,
  });

  return NextResponse.json({ message: msg });
}
