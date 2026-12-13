import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import { ensureDefaultAppFeatures } from '@/lib/app-features';
import { resolveDashboardRouteForRole } from '@/lib/dashboard-route';
import { getOrderedNavFeaturesForRole } from '@/lib/role-nav';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

async function resolveRoleKey(request: NextRequest): Promise<string | null> {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;

  const { payload } = await jwtVerify(token, JWT_SECRET);

  if (payload.isLecturerTable) return 'Lecturer';
  if (payload.isStudentTable) return 'Student';

  const user = await prisma.user.findUnique({
    where: { id: payload.userId as string },
    select: { role: true },
  });

  return user?.role || null;
}

export async function GET(request: NextRequest) {
  try {
    const roleKey = await resolveRoleKey(request);
    if (!roleKey) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    await ensureDefaultAppFeatures();
    const nav = await getOrderedNavFeaturesForRole(roleKey);
    if (!nav) {
      return NextResponse.json({
        success: true,
        role: roleKey,
        dashboardRoute: resolveDashboardRouteForRole(roleKey),
        features: [],
        message: 'Role not found',
      });
    }

    return NextResponse.json({
      success: true,
      ...nav,
    });
  } catch (error) {
    console.error('Error fetching role nav:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch navigation' },
      { status: 500 }
    );
  }
}
