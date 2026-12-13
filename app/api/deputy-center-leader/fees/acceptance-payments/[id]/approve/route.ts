import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import { canonicalizeRole, roleMatches } from '@/lib/roles';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const FEE_REVIEWER_ROLES = [
  'Deputy_Center_Leader',
  'SUPER_ADMIN',
  'Center_Leader',
  'ICT',
] as const;

async function requireDeputy(request: NextRequest) {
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
    if (!roleMatches(role, FEE_REVIEWER_ROLES)) {
      return {
        error: NextResponse.json(
          { success: false, message: 'Unauthorized. Fee reviewer access required.' },
          { status: 403 }
        ),
      };
    }
    return { payload, role };
  } catch {
    return {
      error: NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 }),
    };
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireDeputy(request);
    if (auth.error) return auth.error;

    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Application id is required' },
        { status: 400 }
      );
    }

    const application = await prisma.application.findUnique({
      where: { id },
      select: {
        id: true,
        acceptanceFeePaid: true,
        acceptancePaidAt: true,
        acceptancePaymentReference: true,
        acceptancePaymentProof: true,
      },
    });

    if (!application) {
      return NextResponse.json(
        { success: false, message: 'Application not found' },
        { status: 404 }
      );
    }

    if (!application.acceptancePaymentProof?.trim()) {
      return NextResponse.json(
        { success: false, message: 'Cannot approve without uploaded payment evidence' },
        { status: 400 }
      );
    }

    if (application.acceptanceFeePaid) {
      return NextResponse.json({
        success: true,
        message: 'Acceptance fee payment is already approved',
        application,
      });
    }

    const updated = await prisma.application.update({
      where: { id },
      data: {
        acceptanceFeePaid: true,
        acceptancePaidAt: new Date(),
        acceptancePaymentReference:
          application.acceptancePaymentReference ||
          `EVIDENCE-${id.slice(-8).toUpperCase()}`,
      },
      select: {
        id: true,
        acceptanceFeePaid: true,
        acceptancePaidAt: true,
        acceptancePaymentReference: true,
        acceptancePaymentProof: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Acceptance fee payment approved',
      application: updated,
    });
  } catch (error) {
    console.error('Error approving acceptance fee payment:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to approve payment' },
      { status: 500 }
    );
  }
}
