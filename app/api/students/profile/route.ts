import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

export async function GET(request: NextRequest) {
  try {
    // Get token from cookie
    const token = request.cookies.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Verify token
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const studentId = payload.studentId as string;

    if (!payload.isStudentTable || !studentId) {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    // Fetch student data with all related information
    const student = await prisma.student.findFirst({
      where: { id: studentId },
      include: {
        personalInfo: true,
        application: true,
        nextOfKin: true,
        sponsors: true,
        programmes: {
          include: {
            program: {
              select: {
                title: true,
                level: true,
                slug: true,
              }
            }
          }
        },
        education: true,
        employment: true,
        medical: true,
      }
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'Student profile not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: student,
    });
  } catch (error: any) {
    console.error('Profile fetch error:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'An error occurred while fetching profile',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}

async function getStudentId(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;
  const { payload } = await jwtVerify(token, JWT_SECRET);
  const studentId = payload.studentId as string;
  if (!payload.isStudentTable || !studentId) return null;
  return studentId;
}

export async function PUT(request: NextRequest) {
  try {
    const studentId = await getStudentId(request);
    if (!studentId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const avatar =
      body?.avatar !== undefined && body.avatar !== null
        ? String(body.avatar).trim()
        : null;

    if (!avatar) {
      return NextResponse.json(
        { success: false, message: 'Avatar URL is required' },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        applicationId: true,
        personalInfo: { select: { id: true } },
      },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'Student profile not found' },
        { status: 404 }
      );
    }

    if (student.personalInfo) {
      await prisma.studentPersonalInfo.update({
        where: { studentId },
        data: { avatar },
      });
    } else if (student.applicationId) {
      await prisma.application.update({
        where: { id: student.applicationId },
        data: { avatar },
      });
    } else {
      return NextResponse.json(
        { success: false, message: 'No profile record to update' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Profile photo updated',
      avatar,
    });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to update profile',
      },
      { status: 500 }
    );
  }
}





