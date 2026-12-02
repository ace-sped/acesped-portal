import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

/**
 * POST - Cancel a student migration created from an approved application.
 * Removes the student record and related data, leaving the application approved
 * so the applicant can be migrated again later.
 */
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) {
      return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
    }

    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const userRole = payload.role as string;
      if (
        userRole !== 'Deputy_Center_Leader' &&
        userRole !== 'SUPER_ADMIN' &&
        userRole !== 'Center_Leader'
      ) {
        return NextResponse.json(
          { success: false, message: 'Unauthorized. Deputy Center Leader access required.' },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const studentId = typeof body?.studentId === 'string' ? body.studentId : '';

    if (!studentId) {
      return NextResponse.json(
        { success: false, message: 'Student ID is required' },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        applicationId: true,
        matricNumber: true,
      },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'Student not found' },
        { status: 404 }
      );
    }

    if (!student.applicationId) {
      return NextResponse.json(
        {
          success: false,
          message: 'This student was not created from an application migration and cannot be cancelled this way.',
        },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.studentPersonalInfo.deleteMany({ where: { studentId } }),
      prisma.studentProgramme.deleteMany({ where: { studentId } }),
      prisma.studentNextOfKin.deleteMany({ where: { studentId } }),
      prisma.studentEducationHistory.deleteMany({ where: { studentId } }),
      prisma.studentEmploymentHistory.deleteMany({ where: { studentId } }),
      prisma.studentMedicalHistory.deleteMany({ where: { studentId } }),
      prisma.studentDocument.deleteMany({ where: { studentId } }),
      prisma.studentSponsor.deleteMany({ where: { studentId } }),
      prisma.studentCourseRegistration.deleteMany({ where: { studentId } }),
      prisma.student.delete({ where: { id: studentId } }),
    ]);

    return NextResponse.json({
      success: true,
      message: 'Migration cancelled. The applicant remains approved and can be migrated again.',
      applicationId: student.applicationId,
      matricNumber: student.matricNumber,
    });
  } catch (error) {
    console.error('Error cancelling student migration:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to cancel migration' },
      { status: 500 }
    );
  }
}
