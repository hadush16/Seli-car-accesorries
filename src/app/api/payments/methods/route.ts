import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getEnabledPaymentMethods, getStoreSetting } from '@/lib/services/settings';
import { PAYMENT_PROVIDERS } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export async function GET() {
  const enabledCodes = await getEnabledPaymentMethods();
  const bankInstructions = await getStoreSetting('bank_transfer_instructions', '');

  const providers = PAYMENT_PROVIDERS.filter((p) => enabledCodes.includes(p.code)).map((p) => ({
    ...p,
    configured:
      p.requiresEnv.length === 0 ||
      p.requiresEnv.every((envName) => Boolean(process.env[envName])),
  }));

  return NextResponse.json({ providers, bankInstructions });
}
