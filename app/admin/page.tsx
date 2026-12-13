import { prisma } from '@/lib/prisma';
import { getPortalDashboardStats } from '@/lib/portal-dashboard-stats';
import AdminDashboardClient from './components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const emptyStats = {
    totalUsers: 0,
    totalStudents: 0,
    totalLecturers: 0,
    sharedDocuments: 0,
    newSharedDocuments: 0,
    students: 0,
    lecturers: 0,
    applicants: 0,
    superAdmins: 0,
    centerLeaders: 0,
    staff: 0,
    activeUsers: 0,
    recentActivity: 0,
  };

  let stats = emptyStats;
  let recentUsers: {
    id: string;
    email: string;
    firstname: string | null;
    surname: string | null;
    avatar: string | null;
    role: string;
    createdAt: string;
  }[] = [];
  let health = {
    database: 'unhealthy',
    api: 'healthy',
    storage: 'healthy',
  };

  try {
    const [dashboardStats, users] = await Promise.all([
      getPortalDashboardStats(),
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          firstname: true,
          surname: true,
          avatar: true,
          role: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    stats = dashboardStats;
    recentUsers = users.map((user) => ({
      ...user,
      createdAt: user.createdAt.toISOString(),
    }));
    health = {
      database: 'healthy',
      api: 'healthy',
      storage: 'healthy',
    };
  } catch (error) {
    console.error('Error loading admin dashboard from database:', error);
  }

  return (
    <AdminDashboardClient
      initialStats={stats}
      initialRecentUsers={recentUsers}
      initialHealth={health}
    />
  );
}
