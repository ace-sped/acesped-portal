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
