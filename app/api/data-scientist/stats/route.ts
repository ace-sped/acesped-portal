import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import { canonicalizeRole, roleMatches } from '@/lib/roles';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const ALLOWED_ROLES = ['Data_Scientist', 'SUPER_ADMIN', 'Center_Leader', 'Deputy_Center_Leader', 'ICT'] as const;

async function requireAccess(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) {
    return {
      error: NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 }),
    };
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userId = payload.userId as string | undefined;
    let userRole = (payload.role as string | undefined) || '';

    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      if (user?.role) userRole = user.role;
    }

    const role = canonicalizeRole(userRole) || userRole;
    if (!roleMatches(role, ALLOWED_ROLES)) {
      return {
        error: NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 }),
      };
    }
    return { role };
  } catch {
    return {
      error: NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 }),
    };
  }
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAccess(request);
    if (auth.error) return auth.error;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      students,
      activeStudents,
      applicants,
      approvedApplicants,
      programs,
      schoolFeePaid,
      acceptanceFeePaid,
      recentStudents,
      recentApplicants,
      applicationRows,
      studentProgramRows,
      headlineStats,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.student.count({ where: { status: 'ACTIVE' } }),
      prisma.application.count(),
      prisma.application.count({ where: { status: 'APPROVED' } }),
      prisma.program.count({ where: { isActive: true } }),
      prisma.student.count({ where: { schoolFeePaid: true } }),
      prisma.application.count({ where: { acceptanceFeePaid: true } }),
      prisma.student.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.application.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      prisma.application.groupBy({
        by: ['programType'],
        _count: { _all: true },
      }),
      prisma.student.findMany({
        select: {
          application: { select: { programType: true } },
          programmes: {
            take: 1,
            orderBy: { createdAt: 'desc' },
            select: { program: { select: { level: true, title: true } } },
          },
        },
      }),
      prisma.headlineStat.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
        select: { key: true, label: true, value: true },
      }),
    ]);

    const applicationsByTypeMap = new Map<string, number>();
    for (const row of applicationRows) {
      const key = (row.programType || 'Other').trim() || 'Other';
      applicationsByTypeMap.set(key, (applicationsByTypeMap.get(key) || 0) + row._count._all);
    }

    const studentsByTypeMap = new Map<string, number>();
    for (const student of studentProgramRows) {
      const key =
        (student.application?.programType ||
          student.programmes[0]?.program.level ||
          'Other'
        ).toString().trim() || 'Other';
      studentsByTypeMap.set(key, (studentsByTypeMap.get(key) || 0) + 1);
    }

    const toBars = (map: Map<string, number>) =>
      Array.from(map.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count);

    const applicationsByType = toBars(applicationsByTypeMap);
    const studentsByType = toBars(studentsByTypeMap);
    const maxApp = Math.max(1, ...applicationsByType.map((item) => item.count));
    const maxStudent = Math.max(1, ...studentsByType.map((item) => item.count));

    return NextResponse.json({
      success: true,
      stats: {
        students,
        activeStudents,
        applicants,
        approvedApplicants,
        programs,
        schoolFeePaid,
        acceptanceFeePaid,
        recentStudents,
        recentApplicants,
        schoolFeePaidRate: students > 0 ? Math.round((schoolFeePaid / students) * 100) : 0,
        acceptanceFeePaidRate:
          applicants > 0 ? Math.round((acceptanceFeePaid / applicants) * 100) : 0,
        approvalRate:
          applicants > 0 ? Math.round((approvedApplicants / applicants) * 100) : 0,
      },
      charts: {
        applicationsByType: applicationsByType.map((item) => ({
          ...item,
          percent: Math.round((item.count / maxApp) * 100),
        })),
        studentsByType: studentsByType.map((item) => ({
          ...item,
          percent: Math.round((item.count / maxStudent) * 100),
        })),
      },
      headlineStats,
    });
  } catch (error) {
    console.error('Error fetching data scientist stats:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}
