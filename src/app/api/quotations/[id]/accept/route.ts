import { NextResponse } from 'next/server';
import { acceptQuotation } from '@/lib/services/quotations';

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await acceptQuotation(id);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not accept quotation.' },
      { status: 400 }
    );
  }
}
