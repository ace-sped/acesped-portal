import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ensureHeadlineStats } from '@/lib/headline-stats';
import { apiErrorPayload } from '@/lib/friendly-error';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get('all') === 'true';
    const stats = await ensureHeadlineStats();

    return NextResponse.json({
      success: true,
      stats: includeInactive ? stats : stats.filter((stat) => stat.isActive),
    });
  } catch (error: unknown) {
    console.error('Error fetching headline stats:', error);
    return NextResponse.json(
      apiErrorPayload(
        error,
        "We couldn't load headline stats right now. Please try again shortly."
      ),
      { status: 503 }
    );
  }
}

function slugifyKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const label = String(body?.label || '').trim();
    const value = String(body?.value || '').trim();
    const keyInput = String(body?.key || '').trim();
    const key = slugifyKey(keyInput || label);

    if (!label || !value || !key) {
      return NextResponse.json(
        { success: false, message: 'Label, value, and key are required' },
        { status: 400 }
      );
    }

    await ensureHeadlineStats();

    const existing = await prisma.headlineStat.findUnique({ where: { key } });
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'A statistic with this key already exists' },
        { status: 400 }
      );
    }

    const maxOrder = await prisma.headlineStat.aggregate({
      _max: { displayOrder: true },
    });

    const created = await prisma.headlineStat.create({
      data: {
        key,
        label,
        value,
        displayOrder: (maxOrder._max.displayOrder ?? -1) + 1,
        isActive: body?.isActive === undefined ? true : Boolean(body.isActive),
      },
    });

    const stats = await prisma.headlineStat.findMany({
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return NextResponse.json({ success: true, stat: created, stats });
  } catch (error) {
    console.error('Error creating headline stat:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to create headline stat',
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const updates = Array.isArray(body?.stats) ? body.stats : null;

    if (!updates?.length) {
      return NextResponse.json(
        { success: false, message: 'Stats payload is required' },
        { status: 400 }
      );
    }

    await ensureHeadlineStats();

    await prisma.$transaction(
      updates.map(
        (item: {
          id?: string;
          key?: string;
          label?: string;
          value?: string;
          displayOrder?: number;
          isActive?: boolean;
        }) => {
          const data = {
            ...(item.label !== undefined && { label: String(item.label).trim() }),
            ...(item.value !== undefined && { value: String(item.value).trim() }),
            ...(item.displayOrder !== undefined && {
              displayOrder: Number(item.displayOrder) || 0,
            }),
            ...(item.isActive !== undefined && { isActive: Boolean(item.isActive) }),
          };

          if (item.id) {
            return prisma.headlineStat.update({
              where: { id: item.id },
              data,
            });
          }

          if (item.key) {
            return prisma.headlineStat.update({
              where: { key: item.key },
              data,
            });
          }

          throw new Error('Each stat update requires an id or key');
        }
      )
    );

    const stats = await prisma.headlineStat.findMany({
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return NextResponse.json({ success: true, stats });
  } catch (error) {
    console.error('Error updating headline stats:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update headline stats',
      },
      { status: 500 }
    );
  }
}
