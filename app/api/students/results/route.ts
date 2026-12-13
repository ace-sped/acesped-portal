import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedStudentId } from '@/lib/student-auth';
import { computeGpa, formatGpa } from '@/lib/academic-gpa';

export async function GET(request: NextRequest) {
  try {
    const studentId = await getAuthenticatedStudentId(request);
    if (!studentId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        personalInfo: {
          select: { firstname: true, surname: true },
        },
        programmes: {
          include: {
            program: { select: { title: true, level: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        registrations: {
          include: {
            course: {
              select: {
                title: true,
                courseCode: true,
                creditHours: true,
              },
            },
          },
          orderBy: [{ session: 'desc' }, { semester: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'Student not found' },
        { status: 404 }
      );
    }

    const rows = student.registrations.map((reg) => ({
      id: reg.id,
      session: reg.session,
      semester: reg.semester,
      courseCode: reg.course.courseCode || 'N/A',
      courseTitle: reg.course.title,
      units: reg.course.creditHours || 0,
      grade: reg.grade,
      score: reg.score,
      status: reg.grade ? 'Released' : 'Pending',
    }));

    const summariesMap = new Map<
      string,
      { session: string; semester: string; courses: typeof rows }
    >();

    for (const row of rows) {
      const key = `${row.session}::${row.semester}`;
      const existing = summariesMap.get(key);
      if (existing) {
        existing.courses.push(row);
      } else {
        summariesMap.set(key, {
          session: row.session,
          semester: row.semester,
          courses: [row],
        });
      }
    }

    const summaries = Array.from(summariesMap.values()).map((group) => {
      const { gpa } = computeGpa(
        group.courses.map((course) => ({ grade: course.grade, units: course.units }))
      );
      const released = group.courses.filter((course) => course.grade).length;
      return {
        session: group.session,
        semester: group.semester,
        gpa: formatGpa(gpa),
        courseCount: group.courses.length,
        releasedCount: released,
        status: released === 0 ? 'Pending' : released < group.courses.length ? 'Partial' : 'Released',
        courses: group.courses,
      };
    });

    const { gpa: cgpa } = computeGpa(
      rows.map((row) => ({ grade: row.grade, units: row.units }))
    );

    return NextResponse.json({
      success: true,
      student: {
        name: [student.personalInfo?.firstname, student.personalInfo?.surname]
          .filter(Boolean)
          .join(' '),
        matricNumber: student.matricNumber || student.registrationNumber,
        programme: student.programmes[0]?.program.title || null,
      },
      cgpa: formatGpa(cgpa),
      summaries,
    });
  } catch (error) {
    console.error('Student results fetch error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load results' },
      { status: 500 }
    );
  }
}
