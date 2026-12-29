import { NextResponse } from 'next/server';
import { verifyPaymentServerSide } from '@/lib/services/payments';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      orderNumber: string;
      provider?: string;
      transactionRef?: string;
      externalId?: string;
    };
    if (!body.orderNumber) {
      return NextResponse.json({ error: 'orderNumber required' }, { status: 400 });
    }
    const result = await verifyPaymentServerSide(body);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification failed' },
      { status: 500 }
    );
  }
}
