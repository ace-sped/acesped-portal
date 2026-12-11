import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiErrorPayload } from '@/lib/friendly-error';

// GET all team members (public endpoint)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const isActive = searchParams.get('isActive');

    const where: any = {};
    
    // Only show active members for public endpoint
    where.isActive = true;
    
    if (role && role !== 'ALL') {
      where.role = role;
    }

    const team = await prisma.team.findMany({
      where,
      orderBy: [
        { displayOrder: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    return NextResponse.json({
      success: true,
      team: team || [],
    });
  } catch (error: unknown) {
    console.error('Error fetching team:', error);
    return NextResponse.json(
      apiErrorPayload(
        error,
        "We couldn't load the team right now. Please try again shortly."
      ),
      { status: 503 }
    );
  }
}

