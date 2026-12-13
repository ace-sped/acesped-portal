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

function evidenceViewUrl(path: string | null | undefined) {
  if (!path?.trim()) return null;
  const value = path.trim();
  if (value.startsWith('/uploads/')) return value;
  return `/api/view-document?url=${encodeURIComponent(value)}`;
}

function isImageEvidence(path: string | null | undefined) {
  if (!path) return false;
  const lower = path.toLowerCase();
  return (
    lower.includes('.jpg') ||
    lower.includes('.jpeg') ||
    lower.includes('.png') ||
    lower.includes('.webp') ||
    lower.includes('/image/upload/')
  );
}

function isPdfEvidence(path: string | null | undefined) {
  if (!path) return false;
  const lower = path.toLowerCase();
  return lower.includes('.pdf') || lower.includes('/raw/upload/');
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireDeputy(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || '';
    const status = searchParams.get('status')?.trim().toUpperCase() || 'ALL';
    const session = searchParams.get('session')?.trim() || '';

    const where = {
      OR: [{ acceptanceFeePaid: true }, { acceptancePaymentProof: { not: null } }],
      ...(session && session !== 'ALL' ? { admissionSession: session } : {}),
      ...(search
        ? {
            AND: [
              {
                OR: [
                  { firstname: { contains: search, mode: 'insensitive' as const } },
                  { surname: { contains: search, mode: 'insensitive' as const } },
                  { email: { contains: search, mode: 'insensitive' as const } },
                  { applicationNumber: { contains: search, mode: 'insensitive' as const } },
                  { acceptancePaymentReference: { contains: search, mode: 'insensitive' as const } },
                  {
                    student: {
                      is: {
                        OR: [
                          { matricNumber: { contains: search, mode: 'insensitive' as const } },
                          {
                            registrationNumber: {
                              contains: search,
                              mode: 'insensitive' as const,
                            },
                          },
                        ],
                      },
                    },
                  },
                ],
              },
            ],
          }
        : {}),
    };

    const applications = await prisma.application.findMany({
      where,
      select: {
        id: true,
        firstname: true,
        surname: true,
        email: true,
        phoneNumber: true,
        applicationNumber: true,
        programChoice: true,
        programType: true,
        admissionSession: true,
        status: true,
        acceptanceFeePaid: true,
        acceptancePaidAt: true,
        acceptancePaymentReference: true,
        acceptancePaymentProof: true,
        updatedAt: true,
        student: {
          select: {
            id: true,
            matricNumber: true,
            registrationNumber: true,
            status: true,
            personalInfo: {
              select: {
                firstname: true,
                surname: true,
                email: true,
                phoneNumber: true,
                avatar: true,
              },
            },
          },
        },
      },
      orderBy: [{ acceptancePaidAt: 'desc' }, { updatedAt: 'desc' }],
    });

    const payments = applications
      .map((application) => {
        const hasEvidence = Boolean(application.acceptancePaymentProof?.trim());
        const paid = Boolean(application.acceptanceFeePaid);
        // Only evidence that has been approved (or Remita+approved proof) counts as paid here.
        // Uploaded evidence awaiting Approve Payment must stay pending — never "Paid".
        const paymentStatus = paid && hasEvidence
          ? 'PAID_WITH_EVIDENCE'
          : hasEvidence && !paid
            ? 'EVIDENCE_PENDING'
            : paid
              ? 'ONLINE_PAID'
              : 'EVIDENCE_PENDING';

        const personal = application.student?.personalInfo;
        const firstname = personal?.firstname || application.firstname;
        const surname = personal?.surname || application.surname;
        const email = personal?.email || application.email;
        const phoneNumber = personal?.phoneNumber || application.phoneNumber || null;

        return {
          id: application.id,
          studentId: application.student?.id || null,
          firstname,
          surname,
          fullName: `${firstname} ${surname}`.trim(),
          email,
          phoneNumber,
          avatar: personal?.avatar || null,
          applicationNumber: application.applicationNumber,
          matricNumber: application.student?.matricNumber || null,
          registrationNumber: application.student?.registrationNumber || null,
          programChoice: application.programChoice,
          programType: application.programType,
          admissionSession: application.admissionSession,
          applicationStatus: application.status,
          studentStatus: application.student?.status || null,
          acceptanceFeePaid: paid,
          acceptancePaidAt: application.acceptancePaidAt,
          acceptancePaymentReference: application.acceptancePaymentReference,
          acceptancePaymentProof: application.acceptancePaymentProof,
          evidenceUrl: evidenceViewUrl(application.acceptancePaymentProof),
          evidenceKind: isPdfEvidence(application.acceptancePaymentProof)
            ? 'pdf'
            : isImageEvidence(application.acceptancePaymentProof)
              ? 'image'
              : application.acceptancePaymentProof
                ? 'file'
                : null,
          paymentStatus,
          updatedAt: application.updatedAt,
        };
      })
      .filter((payment) => {
        if (status === 'ALL') return true;
        if (status === 'PAID') {
          return (
            payment.paymentStatus === 'PAID_WITH_EVIDENCE' ||
            payment.paymentStatus === 'ONLINE_PAID'
          );
        }
        if (status === 'APPROVED') return payment.paymentStatus === 'PAID_WITH_EVIDENCE';
        if (status === 'EVIDENCE') return Boolean(payment.acceptancePaymentProof);
        if (status === 'PENDING') return payment.paymentStatus === 'EVIDENCE_PENDING';
        return true;
      });

    const sessions = Array.from(
      new Set(payments.map((payment) => payment.admissionSession).filter(Boolean))
    ).sort();

    const stats = {
      total: payments.length,
      paid: payments.filter(
        (payment) => payment.paymentStatus === 'PAID_WITH_EVIDENCE'
      ).length,
      withEvidence: payments.filter((payment) => Boolean(payment.acceptancePaymentProof)).length,
      pendingReview: payments.filter((payment) => payment.paymentStatus === 'EVIDENCE_PENDING')
        .length,
    };

    return NextResponse.json({
      success: true,
      payments,
      sessions,
      stats,
    });
  } catch (error) {
    console.error('Error fetching acceptance fee payments:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch acceptance fee payments' },
      { status: 500 }
    );
  }
}
