import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyWebhookSignature } from '@/lib/services/payments';
import { updateOrderStatus } from '@/lib/services/orders';

export async function POST(
  req: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const rawBody = await req.text();
  const upper = provider.toUpperCase();

  const secretMap: Record<string, string | undefined> = {
    STRIPE: process.env.STRIPE_WEBHOOK_SECRET,
    CHAPA: process.env.CHAPA_WEBHOOK_SECRET,
    PAYPAL: process.env.PAYPAL_CLIENT_SECRET,
    TELEBIRR: process.env.TELEBIRR_PUBLIC_KEY,
    CBE_BIRR: process.env.CBE_BIRR_API_KEY,
  };

  const secret = secretMap[upper];
  const sig =
    req.headers.get('stripe-signature') ??
    req.headers.get('x-chapa-signature') ??
    req.headers.get('x-webhook-signature');

  if (!verifyWebhookSignature(rawBody, sig, secret)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      orderNumber?: string;
      tx_ref?: string;
      status?: string;
    };
    const txRef = payload.tx_ref;
    if (txRef && payload.status === 'success') {
      const payment = await db.payment.findUnique({ where: { transactionRef: txRef } });
      if (payment) {
        await updateOrderStatus({
          orderId: payment.orderId,
          status: 'PAID',
          paymentStatus: 'PAID',
          actorType: 'SYSTEM',
          actorName: `${upper} Webhook`,
          note: `Verified webhook payment ${txRef}`,
        });
      }
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: 'Malformed webhook payload' }, { status: 400 });
  }
}
