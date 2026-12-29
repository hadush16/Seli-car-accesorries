import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { errorResponse } = await requireAdmin('content.manage');
  if (errorResponse) return errorResponse;
  const [articles, faqs, testimonials, banners] = await Promise.all([
    db.article.findMany({ orderBy: { createdAt: 'desc' } }),
    db.faq.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.testimonial.findMany({ orderBy: { createdAt: 'desc' } }),
    db.promotionBanner.findMany({ orderBy: { sortOrder: 'asc' } }),
  ]);
  return NextResponse.json({ articles, faqs, testimonials, banners });
}

export async function POST(req: Request) {
  const { user, errorResponse } = await requireAdmin('content.manage');
  if (errorResponse) return errorResponse;
  const body = (await req.json()) as {
    kind: 'article' | 'faq' | 'testimonial' | 'banner';
    title?: string;
    subtitle?: string;
    badgeText?: string;
    imageUrl?: string;
    linkUrl?: string;
    ctaText?: string;
    category?: string;
    excerpt?: string;
    content?: string;
    featuredImage?: string;
    status?: string;
    question?: string;
    answer?: string;
    customerName?: string;
    vehicleOwned?: string;
    rating?: number;
  };

  if (body.kind === 'article' && body.title) {
    const article = await db.article.create({
      data: {
        title: body.title,
        slug: slugify(body.title) + '-' + Date.now().toString().slice(-3),
        category: body.category ?? 'BUYING_GUIDE',
        excerpt: body.excerpt ?? '',
        content: body.content ?? '',
        featuredImage: body.featuredImage || '/images/hero-performance.png',
        authorId: user!.id,
        authorName: user!.name,
        status: body.status ?? 'PUBLISHED',
        publishedAt: new Date(),
      },
    });
    return NextResponse.json({ article }, { status: 201 });
  }

  if (body.kind === 'faq' && body.question) {
    const faq = await db.faq.create({
      data: {
        question: body.question,
        answer: body.answer ?? '',
        category: body.category ?? 'General',
      },
    });
    return NextResponse.json({ faq }, { status: 201 });
  }

  if (body.kind === 'testimonial' && body.customerName && body.content) {
    const testimonial = await db.testimonial.create({
      data: {
        customerName: body.customerName,
        vehicleOwned: body.vehicleOwned || null,
        rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
        content: body.content,
        isFeatured: true,
        isActive: true,
      },
    });
    return NextResponse.json({ testimonial }, { status: 201 });
  }

  if (body.kind === 'banner' && body.title) {
    const banner = await db.promotionBanner.create({
      data: {
        title: body.title,
        subtitle: body.subtitle || null,
        badgeText: body.badgeText || null,
        imageUrl: body.imageUrl || '/images/hero-performance.png',
        linkUrl: body.linkUrl || '/products',
        ctaText: body.ctaText || 'Browse Parts',
        placement: 'HERO',
        isActive: true,
      },
    });
    return NextResponse.json({ banner }, { status: 201 });
  }

  return NextResponse.json({ error: 'Invalid content payload' }, { status: 400 });
}

export async function DELETE(req: Request) {
  const { errorResponse } = await requireAdmin('content.manage');
  if (errorResponse) return errorResponse;
  const { searchParams } = new URL(req.url);
  const kind = searchParams.get('kind');
  const id = searchParams.get('id');
  if (!id || !kind) return NextResponse.json({ error: 'kind and id required' }, { status: 400 });
  if (kind === 'article') await db.article.delete({ where: { id } });
  if (kind === 'faq') await db.faq.delete({ where: { id } });
  if (kind === 'testimonial') await db.testimonial.delete({ where: { id } });
  if (kind === 'banner') await db.promotionBanner.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
