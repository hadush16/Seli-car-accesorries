import { db } from './db';

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  rateToUsd: number;
  isDefault: boolean;
  isEnabled: boolean;
}

const FALLBACK_RATES: Record<string, CurrencyInfo> = {
  USD: { code: 'USD', name: 'US Dollar', symbol: '$', rateToUsd: 1, isDefault: true, isEnabled: true },
  ETB: { code: 'ETB', name: 'Ethiopian Birr', symbol: 'Br ', rateToUsd: 128, isDefault: false, isEnabled: true },
  AED: { code: 'AED', name: 'UAE Dirham', symbol: 'AED ', rateToUsd: 3.67, isDefault: false, isEnabled: true },
  GBP: { code: 'GBP', name: 'British Pound', symbol: '£', rateToUsd: 0.79, isDefault: false, isEnabled: true },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', rateToUsd: 0.92, isDefault: false, isEnabled: true },
};

export async function getEnabledCurrencies(): Promise<CurrencyInfo[]> {
  try {
    const rows = await db.currencyRate.findMany({
      where: { isEnabled: true },
      orderBy: [{ isDefault: 'desc' }, { code: 'asc' }],
    });
    if (rows.length > 0) return rows;
  } catch {
    // ignore during initial seed
  }
  return Object.values(FALLBACK_RATES);
}

export async function getCurrencyRate(code: string): Promise<CurrencyInfo> {
  const upper = (code || 'USD').toUpperCase();
  try {
    const row = await db.currencyRate.findUnique({ where: { code: upper } });
    if (row) return row;
  } catch {
    // fallback
  }
  return FALLBACK_RATES[upper] ?? FALLBACK_RATES.USD;
}

export function convertUsd(amountUsd: number, rateToUsd: number): number {
  return Math.round(amountUsd * rateToUsd * 100) / 100;
}

export function formatMoney(
  amountUsd: number,
  currency?: { code: string; symbol: string; rateToUsd: number } | null
): string {
  const curr = currency ?? FALLBACK_RATES.USD;
  const converted = convertUsd(amountUsd, curr.rateToUsd);
  return `${curr.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: curr.code === 'ETB' ? 0 : 2,
    maximumFractionDigits: curr.code === 'ETB' ? 0 : 2,
  })}`;
}

export function formatLockedOrderMoney(amount: number, currencyCode: string): string {
  const info = FALLBACK_RATES[currencyCode.toUpperCase()] ?? { symbol: `${currencyCode} ` };
  return `${info.symbol}${amount.toLocaleString('en-US', {
    minimumFractionDigits: currencyCode === 'ETB' ? 0 : 2,
    maximumFractionDigits: currencyCode === 'ETB' ? 0 : 2,
  })}`;
}
