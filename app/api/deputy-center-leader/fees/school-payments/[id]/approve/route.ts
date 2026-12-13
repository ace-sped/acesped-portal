import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import { canonicalizeRole, roleMatches } from '@/lib/roles';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const SCHOOL_EVIDENCE_DESCRIPTION = 'School fee payment evidence';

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
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireDeputy(_request);
    if (auth.error) return auth.error;

    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        { success: false, message: 'Student id is required' },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id },
      select: {
        id: true,
        schoolFeePaid: true,
        schoolPaidAt: true,
        schoolPaymentReference: true,
        schoolPaymentProof: true,
        documents: {
          where: {
            description: { contains: SCHOOL_EVIDENCE_DESCRIPTION, mode: 'insensitive' },
          },
          orderBy: { uploadedAt: 'desc' },
          take: 1,
          select: { id: true, filePath: true },
        },
      },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'Student not found' },
        { status: 404 }
      );
    }

    const evidencePath = student.schoolPaymentProof || student.documents[0]?.filePath || null;
    if (!evidencePath?.trim()) {
      return NextResponse.json(
        { success: false, message: 'Cannot approve without uploaded payment evidence' },
        { status: 400 }
      );
    }

    if (student.schoolFeePaid) {
      return NextResponse.json({
        success: true,
        message: 'School fee payment is already approved',
        student,
      });
    }

    const updated = await prisma.student.update({
      where: { id },
      data: {
        schoolFeePaid: true,
        schoolPaidAt: new Date(),
        schoolPaymentProof: evidencePath,
        schoolPaymentReference:
          student.schoolPaymentReference || `SCHOOL-${id.slice(-8).toUpperCase()}`,
      },
      select: {
        id: true,
        schoolFeePaid: true,
        schoolPaidAt: true,
        schoolPaymentReference: true,
        schoolPaymentProof: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'School fee payment approved',
      student: updated,
    });
  } catch (error) {
    console.error('Error approving school fee payment:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to approve payment' },
      { status: 500 }
    );
  }
}
