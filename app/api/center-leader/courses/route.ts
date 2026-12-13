import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function parseCreditHours(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = parseInt(String(value), 10);
  return Number.isFinite(n) ? n : null;
}

// GET all courses
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const programId = searchParams.get('programId');

    const where = programId && programId !== 'ALL' ? { programId } : {};

    const courses = await prisma.course.findMany({
      where,
      include: {
        program: {
          select: {
            id: true,
            title: true,
            slug: true,
          },
        },
      },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({
      success: true,
      courses,
    });
  } catch (error) {
    console.error('Error fetching courses:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch courses' },
      { status: 500 }
    );
  }
}

// POST create new course
export async function POST(request: NextRequest) {
  try {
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

    if (!title || !slug || !programId || !overview) {
      return NextResponse.json(
        { success: false, message: 'Title, slug, programId, and overview are required' },
        { status: 400 }
      );
    }

    const program = await prisma.program.findUnique({
      where: { id: programId },
    });

    if (!program) {
      return NextResponse.json(
        { success: false, message: 'Program not found' },
        { status: 400 }
      );
    }

    const existingCourse = await prisma.course.findFirst({
      where: { slug, programId },
    });

    if (existingCourse) {
      return NextResponse.json(
        { success: false, message: 'Course with this slug already exists in this program' },
        { status: 400 }
      );
    }

    const course = await prisma.course.create({
      data: {
        title: String(title).trim(),
        slug: String(slug).trim().toLowerCase(),
        programId,
        overview: String(overview).trim(),
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        displayOrder:
          displayOrder !== undefined
            ? typeof displayOrder === 'number'
              ? displayOrder
              : parseInt(String(displayOrder), 10) || 0
            : 0,
        courseCode: courseCode ? String(courseCode).trim() : null,
        courseType: courseType ? String(courseType).trim() : null,
        programType: programType ? String(programType).trim() : null,
        semester: semester ? String(semester).trim() : null,
        creditHours: parseCreditHours(creditHours),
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
      message: 'Course created successfully',
    });
  } catch (error: unknown) {
    console.error('Error creating course:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to create course',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
