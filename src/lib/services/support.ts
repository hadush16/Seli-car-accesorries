import { db } from '@/lib/db';
import { generateTicketNumber } from '@/lib/utils';
import { emitStoreEvent } from './events';
import { sendTelegramMessage } from '@/lib/telegram/api';

export async function createSupportTicket(input: {
  userId?: string | null;
  telegramUserId?: string | null;
  orderNumber?: string | null;
  customerName: string;
  customerEmail?: string | null;
  customerPhone?: string | null;
  subject: string;
  category?: string;
  message: string;
  attachmentUrl?: string | null;
  attachmentType?: 'IMAGE' | 'DOCUMENT' | null;
  source?: 'WEB' | 'TELEGRAM';
}) {
  let orderId: string | null = null;
  if (input.orderNumber) {
    const order = await db.order.findUnique({ where: { orderNumber: input.orderNumber } });
    if (order) orderId = order.id;
  }

  const ticketNumber = generateTicketNumber();

  const ticket = await db.supportTicket.create({
    data: {
      ticketNumber,
      userId: input.userId ?? null,
      telegramUserId: input.telegramUserId ?? null,
      orderId,
      customerName: input.customerName,
      customerEmail: input.customerEmail ?? null,
      customerPhone: input.customerPhone ?? null,
      subject: input.subject,
      category: input.category ?? 'GENERAL',
      status: 'OPEN',
      source: input.source ?? 'WEB',
      messages: {
        create: {
          senderType: 'CUSTOMER',
          senderId: input.userId ?? null,
          senderName: input.customerName,
          message: input.message,
          attachmentUrl: input.attachmentUrl ?? null,
          attachmentType: input.attachmentType ?? null,
          isInternal: false,
        },
      },
    },
    include: { messages: true },
  });

  await emitStoreEvent({
    type: 'NEW_SUPPORT',
    title: `Support Ticket ${ticketNumber}`,
    body: `From: ${input.customerName} (${input.source ?? 'WEB'})\nSubject: ${input.subject}\n${input.message}`,
    dedupeKey: `support_ticket:${ticket.id}`,
    data: { ticketId: ticket.id, ticketNumber, source: ticket.source },
  });

  return ticket;
}

export async function addSupportReply(params: {
  ticketId: string;
  senderType: 'CUSTOMER' | 'ADMIN' | 'BOT';
  senderId?: string | null;
  senderName: string;
  message: string;
  isInternal?: boolean;
  attachmentUrl?: string | null;
  attachmentType?: 'IMAGE' | 'DOCUMENT' | null;
  newStatus?: string;
}) {
  const ticket = await db.supportTicket.findUnique({
    where: { id: params.ticketId },
    include: { telegramUser: true },
  });
  if (!ticket) throw new Error('Support ticket not found');

  const msg = await db.supportMessage.create({
    data: {
      ticketId: ticket.id,
      senderType: params.senderType,
      senderId: params.senderId ?? null,
      senderName: params.senderName,
      message: params.message,
      isInternal: Boolean(params.isInternal),
      attachmentUrl: params.attachmentUrl ?? null,
      attachmentType: params.attachmentType ?? null,
    },
  });

  await db.supportTicket.update({
    where: { id: ticket.id },
    data: {
      status:
        params.newStatus ??
        (params.senderType === 'ADMIN' && !params.isInternal
          ? 'WAITING_CUSTOMER'
          : params.senderType === 'CUSTOMER'
            ? 'OPEN'
            : ticket.status),
    },
  });

  // Automatically deliver PUBLIC admin replies back to the customer on Telegram.
  // NEVER leak internal notes (isInternal = true).
  if (
    params.senderType === 'ADMIN' &&
    !params.isInternal &&
    ticket.telegramUser?.telegramId
  ) {
    await sendTelegramMessage(
      ticket.telegramUser.telegramId,
      `💬 *Support Reply (${ticket.ticketNumber})*\n\n${params.message}\n\n— _${params.senderName}, ApexDrive Support_`
    );
  }

  return msg;
}
