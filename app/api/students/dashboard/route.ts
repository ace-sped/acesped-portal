import { NextRequest, NextResponse } from 'next/server';
import type { FeeType } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getAuthenticatedStudentId } from '@/lib/student-auth';
import { computeGpa, formatGpa } from '@/lib/academic-gpa';
import {
  normalizeFeeProgramChoice,
  normalizeFeeProgramType,
  programTypesMatch,
} from '@/lib/program-fee-type';

function preferSessionFees<T extends { session: string }>(fees: T[], session: string | null) {
  if (!session) return fees;
  const exact = fees.filter((fee) => fee.session === session);
  if (exact.length > 0) return exact;
  return fees.filter((fee) => fee.session === 'ALL');
}

function preferProgramTypeFees<T extends { programType: string }>(
  fees: T[],
  programType: string | null
) {
  const studentType = normalizeFeeProgramType(programType);
  if (studentType !== 'ALL') {
    const exact = fees.filter((fee) => programTypesMatch(fee.programType, studentType));
    if (exact.length > 0) return exact;
  }
  return fees.filter((fee) => normalizeFeeProgramType(fee.programType) === 'ALL');
}

function preferProgramChoiceFees<
  T extends { programChoice?: string | null; programId?: string | null },
>(fees: T[], programChoice: string | null, programId: string | null) {
  const choice = normalizeFeeProgramChoice(programChoice);
  if (choice !== 'ALL') {
    const exactChoice = fees.filter(
      (fee) => normalizeFeeProgramChoice(fee.programChoice) === choice
    );
    if (exactChoice.length > 0) return exactChoice;
  }
  if (programId) {
    const exactProgram = fees.filter((fee) => fee.programId === programId);
    if (exactProgram.length > 0) return exactProgram;
  }
  return fees.filter((fee) => normalizeFeeProgramChoice(fee.programChoice) === 'ALL');
}

function formatMoney(amount: number, currency = 'NGN') {
  const formatted = amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'NGN' ? `₦${formatted}` : `${currency} ${formatted}`;
}

export async function GET(request: NextRequest) {
  try {
    const studentId = await getAuthenticatedStudentId(request);
    if (!studentId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const [sessionRow, semesterRow, student, news] = await Promise.all([
      prisma.systemSetting.findUnique({
        where: { key: 'active_academic_session' },
        select: { value: true },
      }),
      prisma.systemSetting.findUnique({
        where: { key: 'active_semester' },
        select: { value: true },
      }),
      prisma.student.findUnique({
        where: { id: studentId },
        include: {
          personalInfo: {
            select: {
              firstname: true,
              surname: true,
              email: true,
            },
          },
          application: {
            select: {
              acceptanceFeePaid: true,
              admissionSession: true,
              programType: true,
              programChoice: true,
            },
          },
          programmes: {
            include: {
              program: {
                select: { id: true, title: true, level: true },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          registrations: {
            include: {
              course: {
                select: { creditHours: true, title: true },
              },
            },
            orderBy: [{ session: 'desc' }, { semester: 'asc' }],
          },
        },
      }),
      prisma.news.findFirst({
        where: {
          isPublished: true,
          category: { in: ['EVENT', 'ANNOUNCEMENT'] },
        },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        select: {
          title: true,
          publishedAt: true,
          category: true,
        },
      }),
    ]);

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'Student not found' },
        { status: 404 }
      );
    }

    const academicSession = sessionRow?.value ?? '2025/2026';
    const semester = semesterRow?.value ?? 'First';
    const activeProgramme = student.programmes[0] || null;
    const admissionSession =
      activeProgramme?.admissionSession || student.application?.admissionSession || null;
    const studentProgramType = normalizeFeeProgramType(
      student.application?.programType || activeProgramme?.program.level || 'ALL'
    );
    const studentProgramChoice = normalizeFeeProgramChoice(
      student.application?.programChoice || activeProgramme?.program.title || 'ALL'
    );
    const studentProgramId = activeProgramme?.programId || null;

    const fees = await prisma.programFee.findMany({
      where: {
        isActive: true,
        feeType: { in: ['ACCEPTANCE', 'SCHOOL', 'OTHER'] },
        session: {
          in: admissionSession ? [admissionSession, 'ALL'] : ['ALL'],
        },
      },
    });

    const feeTypes: FeeType[] = ['ACCEPTANCE', 'SCHOOL', 'OTHER'];
    let pendingAmount = 0;
    let pendingCount = 0;

    for (const feeType of feeTypes) {
      const ofType = fees.filter((fee) => fee.feeType === feeType);
      const typeMatched = preferProgramTypeFees(ofType, studentProgramType);
      const choiceMatched = preferProgramChoiceFees(
        typeMatched,
        studentProgramChoice,
        studentProgramId
      );
      const selected = preferSessionFees(choiceMatched, admissionSession);

      for (const fee of selected) {
        const paid =
          feeType === 'ACCEPTANCE'
            ? Boolean(student.application?.acceptanceFeePaid)
            : feeType === 'SCHOOL'
              ? Boolean(student.schoolFeePaid)
              : false;
        if (paid) continue;
        pendingAmount += fee.amount;
        pendingCount += 1;
      }
    }

    const currentRegs = student.registrations.filter(
      (reg) =>
        reg.session === academicSession &&
        (!reg.semester || reg.semester.toLowerCase() === semester.toLowerCase())
    );
    const registeredUnits = currentRegs.reduce(
      (sum, reg) => sum + Number(reg.course.creditHours || 0),
      0
    );

    const currentGpa = computeGpa(
      currentRegs.map((reg) => ({
        grade: reg.grade,
        units: reg.course.creditHours,
      }))
    );
    const cgpa = computeGpa(
      student.registrations.map((reg) => ({
        grade: reg.grade,
        units: reg.course.creditHours,
      }))
    );

    const firstName = student.personalInfo?.firstname || 'Student';
    const fullName = student.personalInfo
      ? [student.personalInfo.firstname, student.personalInfo.surname].filter(Boolean).join(' ')
      : 'Student';

    const glance: string[] = [];
    if (pendingCount === 0) {
      glance.push('No outstanding academic fees at the moment.');
    } else {
      glance.push(
        `${pendingCount} fee item${pendingCount === 1 ? '' : 's'} outstanding (${formatMoney(pendingAmount)}).`
      );
    }

    if (currentRegs.length > 0) {
      glance.push(
        `${currentRegs.length} course${currentRegs.length === 1 ? '' : 's'} registered for ${semester} semester (${registeredUnits} units).`
      );
    } else {
      glance.push(`No courses registered yet for the ${semester} semester.`);
    }

    if (currentGpa.gpa !== null) {
      glance.push(`Current GPA for this semester is ${formatGpa(currentGpa.gpa)}.`);
    } else {
      glance.push('Official results for this semester have not been published yet.');
    }

    return NextResponse.json({
      success: true,
      student: {
        firstName,
        fullName,
        email: student.personalInfo?.email || null,
        matricNumber: student.matricNumber || student.registrationNumber || null,
        status: student.status,
        programme: activeProgramme
          ? {
              title: activeProgramme.program.title,
              level: activeProgramme.program.level,
              admissionSession: activeProgramme.admissionSession,
            }
          : null,
      },
      session: {
        academicSession,
        semester,
        displayText: `${academicSession} — ${semester} Semester`,
      },
      stats: {
        outstandingFees: {
          value: formatMoney(pendingAmount),
          amount: pendingAmount,
          pendingCount,
          subtitle:
            pendingCount === 0
              ? 'All payments are up to date'
              : `${pendingCount} item${pendingCount === 1 ? '' : 's'} still outstanding`,
        },
        registeredCourses: {
          value: currentRegs.length,
          units: registeredUnits,
          subtitle:
            currentRegs.length === 0
              ? `No courses registered for ${semester} semester`
              : `${registeredUnits} unit${registeredUnits === 1 ? '' : 's'} for ${academicSession}`,
        },
        gpa: {
          value: formatGpa(currentGpa.gpa),
          cgpa: formatGpa(cgpa.gpa),
          subtitle:
            currentGpa.gpa !== null
              ? `CGPA ${formatGpa(cgpa.gpa)}`
              : cgpa.gpa !== null
                ? `CGPA ${formatGpa(cgpa.gpa)}`
                : 'Results will appear here when published',
        },
        nextActivity: {
          value: news?.title || 'Current session',
          subtitle: news
            ? news.publishedAt
              ? new Date(news.publishedAt).toLocaleDateString('en-NG', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : news.category === 'EVENT'
                ? 'Upcoming event'
                : 'Latest announcement'
            : `${academicSession} — ${semester} Semester`,
        },
      },
      glance,
    });
  } catch (error) {
    console.error('Student dashboard fetch error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load dashboard' },
      { status: 500 }
    );
  }
}
