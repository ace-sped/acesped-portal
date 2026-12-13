import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function parseCreditHours(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = parseInt(String(value), 10);
  return Number.isFinite(n) ? n : null;
}

// GET single course by ID
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        program: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json(
        { success: false, message: 'Course not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      course,
    });
  } catch (error) {
    console.error('Error fetching course:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch course' },
      { status: 500 }
    );
  }
}

// PUT update course
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      title,
      slug,
      programId,
      overview,
      isActive,
      displayOrder,
      courseCode,
      courseType,
      programType,
      semester,
      creditHours,
    } = body;

    const existingCourse = await prisma.course.findUnique({
      where: { id },
    });

    if (!existingCourse) {
      return NextResponse.json(
        { success: false, message: 'Course not found' },
        { status: 404 }
      );
    }

    const targetProgramId = programId || existingCourse.programId;
    const nextSlug = slug ? String(slug).trim().toLowerCase() : existingCourse.slug;

    if (
      nextSlug !== existingCourse.slug ||
      targetProgramId !== existingCourse.programId
    ) {
      const slugExists = await prisma.course.findFirst({
        where: {
          slug: nextSlug,
          programId: targetProgramId,
          NOT: { id },
        },
      });

      if (slugExists) {
        return NextResponse.json(
          { success: false, message: 'Course with this slug already exists in this program' },
          { status: 400 }
        );
      }
    }

    if (programId && programId !== existingCourse.programId) {
      const program = await prisma.program.findUnique({
        where: { id: programId },
      });

      if (!program) {
        return NextResponse.json(
          { success: false, message: 'Program not found' },
          { status: 400 }
        );
      }
    }

    const course = await prisma.course.update({
      where: { id },
      data: {
        ...(title !== undefined && { title: String(title).trim() }),
        ...(slug !== undefined && { slug: nextSlug }),
        ...(programId !== undefined && { programId }),
        ...(overview !== undefined && { overview: String(overview).trim() }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
        ...(displayOrder !== undefined && {
          displayOrder:
            typeof displayOrder === 'number'
              ? displayOrder
              : parseInt(String(displayOrder), 10) || 0,
        }),
        ...(courseCode !== undefined && {
          courseCode: courseCode ? String(courseCode).trim() : null,
        }),
        ...(courseType !== undefined && {
          courseType: courseType ? String(courseType).trim() : null,
        }),
        ...(programType !== undefined && {
          programType: programType ? String(programType).trim() : null,
        }),
        ...(semester !== undefined && {
          semester: semester ? String(semester).trim() : null,
        }),
        ...(creditHours !== undefined && {
          creditHours: parseCreditHours(creditHours),
        }),
      },
      include: {
        program: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      course,
      message: 'Course updated successfully',
    });
  } catch (error: unknown) {
    console.error('Error updating course:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to update course',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// DELETE course
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const course = await prisma.course.findUnique({
      where: { id },
    });

    if (!course) {
      return NextResponse.json(
        { success: false, message: 'Course not found' },
        { status: 404 }
      );
    }

    await prisma.course.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Course deleted successfully',
    });
  } catch (error: unknown) {
    console.error('Error deleting course:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to delete course',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
