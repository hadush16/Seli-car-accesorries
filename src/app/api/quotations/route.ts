import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { createQuotation } from '@/lib/services/quotations';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await getSessionUser();
  const { searchParams } = new URL(req.url);
  const quoteNumber = searchParams.get('quoteNumber')?.trim();
  const phone = searchParams.get('phone')?.trim();

  if (quoteNumber && phone) {
    const quote = await db.quotation.findFirst({
      where: {
        quoteNumber: quoteNumber.toUpperCase(),
        customerPhone: { contains: phone.replace(/\s+/g, '') },
      },
      include: { items: true },
    });
    if (!quote) {
      return NextResponse.json({ error: 'No matching quotation found. Check Quote Number and Phone.' }, { status: 404 });
    }
    return NextResponse.json({ quotations: [quote] });
  }

  if (user) {
    const quotations = await db.quotation.findMany({
      where: { userId: user.id },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ quotations });
  }

  return NextResponse.json({ quotations: [] });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    const body = (await req.json()) as {
      customerName: string;
      customerEmail?: string;
      customerPhone: string;
      manufacturer: 'SUZUKI' | 'BYD';
      vehicleModel: string;
      vehicleYear?: number;
      partDescription: string;
      partNumber?: string;
      photoUrl?: string;
      additionalNotes?: string;
      currency?: string;
    };

    if (!body.customerName || !body.customerPhone || !body.manufacturer || !body.vehicleModel || !body.partDescription) {
      return NextResponse.json(
        { error: 'Please fill in Name, Phone, Manufacturer, Vehicle Model, and Part Description.' },
        { status: 400 }
      );
    }

    const quote = await createQuotation({
      ...body,
      userId: user?.id ?? null,
      source: 'WEB',
    });

    return NextResponse.json({ quotation: quote }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to submit quotation request.' },
      { status: 400 }
    );
  }
}
