import crypto from 'crypto';
import { db } from '@/lib/db';
import { updateOrderStatus } from './orders';

export interface ProviderVerificationResult {
  verified: boolean;
  status: 'PAID' | 'PENDING' | 'FAILED';
  message: string;
  externalId?: string;
  mode: 'LIVE' | 'MANUAL_VERIFICATION' | 'MISSING_CREDENTIALS';
}

/**
 * Server-side payment verification.
 * NEVER trusts a frontend payment-success redirect or client boolean.
 */
export async function verifyPaymentServerSide(params: {
  orderNumber: string;
  provider?: string;
  transactionRef?: string;
  externalId?: string;
}): Promise<ProviderVerificationResult> {
  const order = await db.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: { payments: true },
  });
  if (!order) {
    return {
      verified: false,
      status: 'FAILED',
      message: 'Order not found.',
      mode: 'MANUAL_VERIFICATION',
    };
  }

  const payment = order.payments[0];
  if (!payment) {
    return {
      verified: false,
      status: 'FAILED',
      message: 'Payment record not found.',
      mode: 'MANUAL_VERIFICATION',
    };
  }

  if (payment.status === 'PAID' || order.paymentStatus === 'PAID') {
    return {
      verified: true,
      status: 'PAID',
      message: 'Payment already verified and confirmed.',
      externalId: payment.externalId ?? payment.transactionRef,
      mode: 'LIVE',
    };
  }

  const provider = (params.provider ?? payment.provider).toUpperCase();

  if (provider === 'BANK_TRANSFER' || provider === 'COD') {
    if (params.transactionRef) {
      await db.payment.update({
        where: { id: payment.id },
        data: {
          externalId: params.transactionRef,
          rawPayloadJson: JSON.stringify({
            submittedRef: params.transactionRef,
            submittedAt: new Date().toISOString(),
          }),
        },
      });
    }
    return {
      verified: false,
      status: 'PENDING',
      message:
        provider === 'BANK_TRANSFER'
          ? 'Transfer reference recorded. Payment will be confirmed once an administrator verifies receipt.'
          : 'Cash on Delivery confirmed. Payment will be collected upon delivery.',
      mode: 'MANUAL_VERIFICATION',
    };
  }

  if (provider === 'STRIPE') {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      return {
        verified: false,
        status: 'PENDING',
        message: 'STRIPE_SECRET_KEY is not configured. Admin must verify or configure Stripe credentials.',
        mode: 'MISSING_CREDENTIALS',
      };
    }
    if (params.externalId) {
      const res = await fetch(
        `https://api.stripe.com/v1/payment_intents/${encodeURIComponent(params.externalId)}`,
        { headers: { Authorization: `Bearer ${key}` } }
      );
      if (res.ok) {
        const intent = (await res.json()) as { status?: string; id?: string };
        if (intent.status === 'succeeded') {
          await updateOrderStatus({
            orderId: order.id,
            status: 'PAID',
            paymentStatus: 'PAID',
            actorType: 'SYSTEM',
            actorName: 'Stripe Server Verification',
            note: `Verified Stripe PaymentIntent ${intent.id}`,
          });
          return {
            verified: true,
            status: 'PAID',
            message: 'Stripe payment verified.',
            externalId: intent.id,
            mode: 'LIVE',
          };
        }
      }
    }
    return {
      verified: false,
      status: 'PENDING',
      message: 'Waiting for Stripe server confirmation webhook.',
      mode: 'LIVE',
    };
  }

  if (provider === 'CHAPA') {
    const key = process.env.CHAPA_SECRET_KEY;
    if (!key) {
      return {
        verified: false,
        status: 'PENDING',
        message: 'CHAPA_SECRET_KEY is not configured yet.',
        mode: 'MISSING_CREDENTIALS',
      };
    }
    const txRef = params.transactionRef ?? payment.transactionRef;
    const res = await fetch(`https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (res.ok) {
      const body = (await res.json()) as { status?: string; data?: { status?: string } };
      if (body.status === 'success' && body.data?.status === 'success') {
        await updateOrderStatus({
          orderId: order.id,
          status: 'PAID',
          paymentStatus: 'PAID',
          actorType: 'SYSTEM',
          actorName: 'Chapa Server Verification',
          note: `Verified Chapa ref ${txRef}`,
        });
        return {
          verified: true,
          status: 'PAID',
          message: 'Chapa payment verified.',
          externalId: txRef,
          mode: 'LIVE',
        };
      }
    }
    return {
      verified: false,
      status: 'PENDING',
      message: 'Chapa transaction is still pending verification.',
      mode: 'LIVE',
    };
  }

  // PayPal / Telebirr / CBE Birr credential check
  const envMap: Record<string, string | undefined> = {
    PAYPAL: process.env.PAYPAL_CLIENT_ID,
    TELEBIRR: process.env.TELEBIRR_APP_ID,
    CBE_BIRR: process.env.CBE_BIRR_API_KEY,
  };
  if (!envMap[provider]) {
    return {
      verified: false,
      status: 'PENDING',
      message: `${provider} API credentials are not configured yet. Configure them in .env for automated verification.`,
      mode: 'MISSING_CREDENTIALS',
    };
  }

  return {
    verified: false,
    status: 'PENDING',
    message: `Awaiting verified ${provider} webhook callback.`,
    mode: 'LIVE',
  };
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string | undefined
): boolean {
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(
      Buffer.from(signatureHeader.replace(/^sha256=/, '')),
      Buffer.from(expected)
    );
  } catch {
    return false;
  }
}

export async function processRefundDecision(params: {
  refundId: string;
  decision: 'APPROVED' | 'PROCESSED' | 'REJECTED';
  adminNote?: string;
  actorName: string;
}) {
  const refund = await db.refund.findUnique({
    where: { id: params.refundId },
    include: { order: true },
  });
  if (!refund) throw new Error('Refund request not found');

  const updated = await db.refund.update({
    where: { id: refund.id },
    data: {
      status: params.decision,
      adminNote: params.adminNote,
      processedAt: params.decision === 'PROCESSED' ? new Date() : refund.processedAt,
    },
  });

  if (params.decision === 'PROCESSED') {
    await updateOrderStatus({
      orderId: refund.orderId,
      status: 'REFUNDED',
      paymentStatus: 'REFUNDED',
      actorType: 'ADMIN_WEB',
      actorName: params.actorName,
      note: `Refund processed: ${refund.currency} ${refund.amount.toFixed(2)}`,
    });
  }

  return updated;
}
