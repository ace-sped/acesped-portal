import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

type HeroSlide = {
  id: string;
  title: string;
  subtitle: string | null;
  description: string;
  image: string;
  ctaPrimaryText?: string | null;
  ctaPrimaryHref?: string | null;
  ctaSecondaryText?: string | null;
  ctaSecondaryHref?: string | null;
  textAlign?: string | null;
  titleFontSize?: string | null;
  titleColor?: string | null;
  titleFontWeight?: string | null;
  descriptionFontSize?: string | null;
  descriptionColor?: string | null;
  descriptionFontWeight?: string | null;
  displayOrder: number;
  isActive: boolean;
};

const ALLOWED_TEXT_ALIGNS = new Set(['left', 'center', 'right']);
const ALLOWED_FONT_SIZES = new Set([
  '12px',
  '14px',
  '16px',
  '18px',
  '20px',
  '24px',
  '28px',
  '32px',
  '36px',
  '40px',
  '48px',
]);
const ALLOWED_FONT_WEIGHTS = new Set(['300', '400', '500', '600', '700', '800', '900']);

function normalizeTextAlign(value: unknown, fallback = 'center') {
  const align = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return ALLOWED_TEXT_ALIGNS.has(align) ? align : fallback;
}

function normalizeFontSize(value: unknown, fallback: string) {
  const size = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return ALLOWED_FONT_SIZES.has(size) ? size : fallback;
}

function normalizeFontWeight(value: unknown, fallback: string) {
  const weight = typeof value === 'string' ? value.trim() : String(value ?? '');
  return ALLOWED_FONT_WEIGHTS.has(weight) ? weight : fallback;
}

function normalizeColor(value: unknown, fallback: string) {
  const color = typeof value === 'string' ? value.trim() : '';
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}

async function getSlides(): Promise<HeroSlide[]> {
  return prisma.hero.findMany({
    orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function GET() {
  try {
    const slides = await getSlides();
    return NextResponse.json({ success: true, slides });
  } catch (error) {
    console.error('Error fetching hero slides:', error);
    return NextResponse.json({ success: false, message: 'Failed to fetch hero slides' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      subtitle = '',
      description,
      image,
      ctaPrimaryText = '',
      ctaPrimaryHref = '',
      ctaSecondaryText = '',
      ctaSecondaryHref = '',
      textAlign = 'center',
      titleFontSize = '24px',
      titleColor = '#ffffff',
      titleFontWeight = '700',
      descriptionFontSize = '14px',
      descriptionColor = '#e5e7eb',
      descriptionFontWeight = '400',
      displayOrder = 0,
      isActive = true,
    } = body || {};

    if (!title || !description || !image) {
      return NextResponse.json(
        { success: false, message: 'Title, description and image are required' },
        { status: 400 }
      );
    }

    const newSlide = await prisma.hero.create({
      data: {
        title,
        subtitle,
        description,
        image,
        ctaPrimaryText,
        ctaPrimaryHref,
        ctaSecondaryText,
        ctaSecondaryHref,
        textAlign: normalizeTextAlign(textAlign),
        titleFontSize: normalizeFontSize(titleFontSize, '24px'),
        titleColor: normalizeColor(titleColor, '#ffffff'),
        titleFontWeight: normalizeFontWeight(titleFontWeight, '700'),
        descriptionFontSize: normalizeFontSize(descriptionFontSize, '14px'),
        descriptionColor: normalizeColor(descriptionColor, '#e5e7eb'),
        descriptionFontWeight: normalizeFontWeight(descriptionFontWeight, '400'),
        displayOrder: Number(displayOrder) || 0,
        isActive: Boolean(isActive),
      },
    });
    const nextSlides = await getSlides();

    return NextResponse.json({ success: true, slide: newSlide, slides: nextSlides });
  } catch (error) {
    console.error('Error creating hero slide:', error);
    return NextResponse.json({ success: false, message: 'Failed to create hero slide' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...payload } = body || {};
    if (!id) {
      return NextResponse.json({ success: false, message: 'Slide ID is required' }, { status: 400 });
    }

    const existing = await prisma.hero.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Slide not found' }, { status: 404 });
    }

    const updated = await prisma.hero.update({
      where: { id },
      data: {
        ...(payload.title !== undefined && { title: payload.title }),
        ...(payload.subtitle !== undefined && { subtitle: payload.subtitle }),
        ...(payload.description !== undefined && { description: payload.description }),
        ...(payload.image !== undefined && { image: payload.image }),
        ...(payload.ctaPrimaryText !== undefined && { ctaPrimaryText: payload.ctaPrimaryText }),
        ...(payload.ctaPrimaryHref !== undefined && { ctaPrimaryHref: payload.ctaPrimaryHref }),
        ...(payload.ctaSecondaryText !== undefined && { ctaSecondaryText: payload.ctaSecondaryText }),
        ...(payload.ctaSecondaryHref !== undefined && { ctaSecondaryHref: payload.ctaSecondaryHref }),
        ...(payload.textAlign !== undefined && {
          textAlign: normalizeTextAlign(payload.textAlign, existing.textAlign || 'center'),
        }),
        ...(payload.titleFontSize !== undefined && {
          titleFontSize: normalizeFontSize(payload.titleFontSize, existing.titleFontSize || '24px'),
        }),
        ...(payload.titleColor !== undefined && {
          titleColor: normalizeColor(payload.titleColor, existing.titleColor || '#ffffff'),
        }),
        ...(payload.titleFontWeight !== undefined && {
          titleFontWeight: normalizeFontWeight(
            payload.titleFontWeight,
            existing.titleFontWeight || '700'
          ),
        }),
        ...(payload.descriptionFontSize !== undefined && {
          descriptionFontSize: normalizeFontSize(
            payload.descriptionFontSize,
            existing.descriptionFontSize || '14px'
          ),
        }),
        ...(payload.descriptionColor !== undefined && {
          descriptionColor: normalizeColor(
            payload.descriptionColor,
            existing.descriptionColor || '#e5e7eb'
          ),
        }),
        ...(payload.descriptionFontWeight !== undefined && {
          descriptionFontWeight: normalizeFontWeight(
            payload.descriptionFontWeight,
            existing.descriptionFontWeight || '400'
          ),
        }),
        ...(payload.displayOrder !== undefined && { displayOrder: Number(payload.displayOrder) || 0 }),
        ...(payload.isActive !== undefined && { isActive: Boolean(payload.isActive) }),
      },
    });
    const nextSlides = await getSlides();

    return NextResponse.json({ success: true, slide: updated, slides: nextSlides });
  } catch (error) {
    console.error('Error updating hero slide:', error);
    return NextResponse.json({ success: false, message: 'Failed to update hero slide' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Slide ID is required' }, { status: 400 });
    }

    const existing = await prisma.hero.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Slide not found' }, { status: 404 });
    }

    await prisma.hero.delete({ where: { id } });
    const nextSlides = await getSlides();
    return NextResponse.json({ success: true, slides: nextSlides });
  } catch (error) {
    console.error('Error deleting hero slide:', error);
    return NextResponse.json({ success: false, message: 'Failed to delete hero slide' }, { status: 500 });
  }
}
