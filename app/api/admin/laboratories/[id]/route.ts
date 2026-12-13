import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { asStringList } from '@/lib/laboratories';

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const laboratory = await prisma.laboratory.findUnique({ where: { id } });

    if (!laboratory) {
      return NextResponse.json(
        { success: false, message: 'Laboratory not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, laboratory });
  } catch (error) {
    console.error('Error fetching laboratory:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to fetch laboratory',
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.laboratory.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Laboratory not found' },
        { status: 404 }
      );
    }

    const name =
      body?.name !== undefined ? String(body.name).trim() : existing.name;
    const description =
      body?.description !== undefined
        ? String(body.description).trim()
        : existing.description;
    const slug =
      body?.slug !== undefined
        ? slugify(String(body.slug || name))
        : existing.slug;

    if (!name || !description || !slug) {
      return NextResponse.json(
        { success: false, message: 'Name, description, and slug are required' },
        { status: 400 }
      );
    }

    if (slug !== existing.slug) {
      const slugTaken = await prisma.laboratory.findUnique({ where: { slug } });
      if (slugTaken) {
        return NextResponse.json(
          { success: false, message: 'A laboratory with this slug already exists' },
          { status: 400 }
        );
      }
    }

    const laboratory = await prisma.laboratory.update({
      where: { id },
      data: {
        name,
        slug,
        description,
        icon:
          body?.icon !== undefined
            ? body.icon
              ? String(body.icon)
              : null
            : undefined,
        color:
          body?.color !== undefined
            ? body.color
              ? String(body.color)
              : null
            : undefined,
        image:
          body?.image !== undefined
            ? body.image
              ? String(body.image)
              : null
            : undefined,
        equipment:
          body?.equipment !== undefined
            ? asStringList(body.equipment)
            : undefined,
        researchAreas:
          body?.researchAreas !== undefined
            ? asStringList(body.researchAreas)
            : undefined,
        capacity:
          body?.capacity !== undefined
            ? body.capacity
              ? String(body.capacity)
              : null
            : undefined,
        location:
          body?.location !== undefined
            ? body.location
              ? String(body.location)
              : null
            : undefined,
        displayOrder:
          body?.displayOrder !== undefined
            ? Number(body.displayOrder) || 0
            : undefined,
        isActive:
          body?.isActive !== undefined ? Boolean(body.isActive) : undefined,
      },
    });

    return NextResponse.json({
      success: true,
      laboratory,
      message: 'Laboratory updated successfully',
    });
  } catch (error) {
    console.error('Error updating laboratory:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to update laboratory',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.laboratory.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Laboratory not found' },
        { status: 404 }
      );
    }

    await prisma.laboratory.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: 'Laboratory deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting laboratory:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to delete laboratory',
      },
      { status: 500 }
    );
  }
}
