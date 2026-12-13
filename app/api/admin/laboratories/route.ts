import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { asStringList, ensureLaboratories } from '@/lib/laboratories';

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('all') === 'true';
    const labs = await ensureLaboratories();

    return NextResponse.json({
      success: true,
      laboratories: includeInactive ? labs : labs.filter((lab) => lab.isActive),
    });
  } catch (error) {
    console.error('Error fetching laboratories:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to load laboratories',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();
    const description = String(body?.description || '').trim();
    const slug = slugify(String(body?.slug || name));

    if (!name || !description || !slug) {
      return NextResponse.json(
        { success: false, message: 'Name, description, and slug are required' },
        { status: 400 }
      );
    }

    await ensureLaboratories();

    const existing = await prisma.laboratory.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'A laboratory with this slug already exists' },
        { status: 400 }
      );
    }

    const maxOrder = await prisma.laboratory.aggregate({
      _max: { displayOrder: true },
    });

    const laboratory = await prisma.laboratory.create({
      data: {
        name,
        slug,
        description,
        icon: body?.icon ? String(body.icon) : null,
        color: body?.color ? String(body.color) : null,
        image: body?.image ? String(body.image) : '/images/lab.jpg',
        equipment: asStringList(body?.equipment),
        researchAreas: asStringList(body?.researchAreas),
        capacity: body?.capacity ? String(body.capacity) : null,
        location: body?.location ? String(body.location) : null,
        displayOrder:
          body?.displayOrder !== undefined
            ? Number(body.displayOrder) || 0
            : (maxOrder._max.displayOrder ?? -1) + 1,
        isActive: body?.isActive === undefined ? true : Boolean(body.isActive),
      },
    });

    return NextResponse.json({ success: true, laboratory });
  } catch (error) {
    console.error('Error creating laboratory:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to create laboratory',
      },
      { status: 500 }
    );
  }
}
