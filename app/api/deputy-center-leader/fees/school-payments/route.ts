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
    const programId = searchParams.get('programId')?.trim() || '';

    const students = await prisma.student.findMany({
      where: {
        OR: [
          { schoolFeePaid: true },
          { schoolPaymentProof: { not: null } },
          {
            documents: {
              some: {
                description: { contains: SCHOOL_EVIDENCE_DESCRIPTION, mode: 'insensitive' },
              },
            },
          },
        ],
        ...(search
          ? {
              AND: [
                {
                  OR: [
                    { matricNumber: { contains: search, mode: 'insensitive' } },
                    { registrationNumber: { contains: search, mode: 'insensitive' } },
                    {
                      personalInfo: {
                        is: {
                          OR: [
                            { firstname: { contains: search, mode: 'insensitive' } },
                            { surname: { contains: search, mode: 'insensitive' } },
                            { email: { contains: search, mode: 'insensitive' } },
                          ],
                        },
                      },
                    },
                    {
                      schoolPaymentReference: {
                        contains: search,
                        mode: 'insensitive',
                      },
                    },
                  ],
                },
              ],
            }
          : {}),
        ...(programId
          ? {
              programmes: {
                some: { programId },
              },
            }
          : {}),
        ...(session && session !== 'ALL'
          ? {
              programmes: {
                some: {
                  ...(programId ? { programId } : {}),
                  admissionSession: session,
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        matricNumber: true,
        registrationNumber: true,
        status: true,
        schoolFeePaid: true,
        schoolPaidAt: true,
        schoolPaymentReference: true,
        schoolPaymentProof: true,
        updatedAt: true,
        personalInfo: {
          select: {
            firstname: true,
            surname: true,
            email: true,
            avatar: true,
          },
        },
        application: {
          select: {
            applicationNumber: true,
            programChoice: true,
            programType: true,
            admissionSession: true,
          },
        },
        programmes: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            admissionSession: true,
            program: {
              select: {
                id: true,
                title: true,
                level: true,
              },
            },
          },
        },
        documents: {
          where: {
            description: { contains: SCHOOL_EVIDENCE_DESCRIPTION, mode: 'insensitive' },
          },
          orderBy: { uploadedAt: 'desc' },
          take: 1,
          select: {
            id: true,
            filePath: true,
            uploadedAt: true,
            description: true,
          },
        },
      },
      orderBy: [{ schoolPaidAt: 'desc' }, { updatedAt: 'desc' }],
    });

    const payments = students
      .map((student) => {
        const evidencePath =
          student.schoolPaymentProof || student.documents[0]?.filePath || null;
        const paid = Boolean(student.schoolFeePaid);
        const hasEvidence = Boolean(evidencePath?.trim());
        const paymentStatus = paid
          ? hasEvidence
            ? 'PAID_WITH_EVIDENCE'
            : 'PAID'
          : 'EVIDENCE_PENDING';

        const firstname = student.personalInfo?.firstname || 'Student';
        const surname = student.personalInfo?.surname || '';
        const programme = student.programmes[0];
        const admissionSession =
          programme?.admissionSession || student.application?.admissionSession || '—';

        return {
          id: student.id,
          studentId: student.id,
          firstname,
          surname,
          fullName: `${firstname} ${surname}`.trim(),
          email: student.personalInfo?.email || '—',
          avatar: student.personalInfo?.avatar || null,
          applicationNumber: student.application?.applicationNumber || null,
          matricNumber: student.matricNumber,
          registrationNumber: student.registrationNumber,
          programId: programme?.program.id || null,
          programTitle:
            programme?.program.title || student.application?.programChoice || '—',
          programLevel: programme?.program.level || student.application?.programType || null,
          admissionSession,
          studentStatus: student.status,
          schoolFeePaid: paid,
          schoolPaidAt: student.schoolPaidAt,
          schoolPaymentReference: student.schoolPaymentReference,
          schoolPaymentProof: evidencePath,
          evidenceDocumentId: student.documents[0]?.id || null,
          evidenceUrl: evidenceViewUrl(evidencePath),
          evidenceKind: isPdfEvidence(evidencePath)
            ? 'pdf'
            : isImageEvidence(evidencePath)
              ? 'image'
              : evidencePath
                ? 'file'
                : null,
          paymentStatus,
          updatedAt: student.updatedAt,
        };
      })
      .filter((payment) => {
        if (status === 'ALL') return true;
        if (status === 'PAID') return payment.schoolFeePaid;
        if (status === 'EVIDENCE') return Boolean(payment.schoolPaymentProof);
        if (status === 'PENDING') return payment.paymentStatus === 'EVIDENCE_PENDING';
        return true;
      });

    const sessions = Array.from(
      new Set(payments.map((payment) => payment.admissionSession).filter((value) => value && value !== '—'))
    ).sort();

    const programs = Array.from(
      new Map(
        payments
          .filter((payment) => payment.programId)
          .map((payment) => [
            payment.programId as string,
            { id: payment.programId as string, title: payment.programTitle },
          ])
      ).values()
    ).sort((a, b) => a.title.localeCompare(b.title));

    const stats = {
      total: payments.length,
      paid: payments.filter((payment) => payment.schoolFeePaid).length,
      withEvidence: payments.filter((payment) => Boolean(payment.schoolPaymentProof)).length,
      pendingReview: payments.filter((payment) => payment.paymentStatus === 'EVIDENCE_PENDING')
        .length,
    };

    return NextResponse.json({
      success: true,
      payments,
      sessions,
      programs,
      stats,
    });
  } catch (error) {
    console.error('Error fetching school fee payments:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch school fee payments' },
      { status: 500 }
    );
  }
}
