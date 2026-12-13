import { NextRequest, NextResponse } from 'next/server';
import { getPortalDashboardStats } from '@/lib/portal-dashboard-stats';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const stats = await getPortalDashboardStats(request);

    return NextResponse.json({
      success: true,
      stats,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch statistics' },
      { status: 500 }
    );
  }
}
