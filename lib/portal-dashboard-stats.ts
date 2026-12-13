import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canonicalizeRole } from '@/lib/roles';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export type PortalDashboardStats = {
  totalUsers: number;
  totalStudents: number;
  totalLecturers: number;
  sharedDocuments: number;
  newSharedDocuments: number;
  students: number;
  lecturers: number;
  applicants: number;
  superAdmins: number;
  centerLeaders: number;
  staff: number;
  activeUsers: number;
  recentActivity: number;
};

function docsSinceDate(request?: NextRequest) {
  const raw = request?.nextUrl.searchParams.get('docsSince');
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date(Date.now() - WEEK_MS);
}

function toCount(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

async function countSharedDocuments(since: Date) {
  const sharedDocument = (prisma as { sharedDocument?: { count: (args?: unknown) => Promise<number> } })
    .sharedDocument;

  if (typeof sharedDocument?.count === 'function') {
    const [total, newest] = await Promise.all([
      sharedDocument.count(),
      sharedDocument.count({
        where: { createdAt: { gt: since } },
      }),
    ]);
    return { total, newest };
  }

  try {
    const [totalRows, newestRows] = await Promise.all([
      prisma.$queryRaw<Array<{ total: number | bigint }>>`
        SELECT COUNT(*)::int AS total FROM shared_documents
      `,
      prisma.$queryRaw<Array<{ total: number | bigint }>>`
        SELECT COUNT(*)::int AS total
        FROM shared_documents
        WHERE "createdAt" > ${since}
      `,
    ]);
    return {
      total: toCount(totalRows[0]?.total),
      newest: toCount(newestRows[0]?.total),
    };
  } catch {
    return { total: 0, newest: 0 };
  }
}

export async function getPortalDashboardStats(
  request?: NextRequest
): Promise<PortalDashboardStats> {
  const since = docsSinceDate(request);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const [
    totalUsers,
    totalStudents,
    totalLecturers,
    sharedDocCounts,
    applicants,
    roleRows,
    recentActivity,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.student.count(),
    prisma.lecturer.count(),
    countSharedDocuments(since),
    prisma.application.count(),
    prisma.user.groupBy({
      by: ['role'],
      _count: { _all: true },
    }),
    prisma.user.count({
      where: { createdAt: { gte: yesterday } },
    }),
  ]);

  let superAdmins = 0;
  let centerLeaders = 0;
  let staff = 0;

  for (const row of roleRows) {
    const role = canonicalizeRole(row.role) || row.role;
    const count = row._count._all;
    if (role === 'SUPER_ADMIN') superAdmins += count;
    if (role === 'Center_Leader') centerLeaders += count;
    if (role === 'Staff') staff += count;
  }

  return {
    totalUsers,
    totalStudents,
    totalLecturers,
    sharedDocuments: sharedDocCounts.total,
    newSharedDocuments: sharedDocCounts.newest,
    students: totalStudents,
    lecturers: totalLecturers,
    applicants,
    superAdmins,
    centerLeaders,
    staff,
    activeUsers: totalUsers,
    recentActivity,
  };
}
