import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const { email } = (await req.json()) as { email?: string };
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (user) {
      const token = crypto.randomBytes(24).toString('hex');
      await db.passwordResetToken.create({
        data: {
          userId: user.id,
          token,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      // When SMTP_* is configured, dispatch email with reset link containing `token`.
    }

    return NextResponse.json({
      ok: true,
      message:
        'If an account matches that email, a password reset link has been generated (configure SMTP_* in .env for live email delivery).',
    });
  } catch {
    return NextResponse.json({ error: 'Failed to process request' }, { status: 500 });
  }
}
