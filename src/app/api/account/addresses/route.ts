import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    label?: string;
    fullName: string;
    phone: string;
    line1: string;
    city: string;
    country: string;
    postalCode?: string;
  };
  const addr = await db.address.create({
    data: {
      userId: user!.id,
      label: body.label ?? 'Home',
      fullName: body.fullName,
      phone: body.phone,
      line1: body.line1,
      city: body.city,
      country: body.country,
      postalCode: body.postalCode ?? null,
    },
  });
  return NextResponse.json({ address: addr }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { user, errorResponse } = await requireAuth();
  if (errorResponse) return errorResponse;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
  await db.address.deleteMany({ where: { id, userId: user!.id } });
  return NextResponse.json({ ok: true });
}
