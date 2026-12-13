import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import type { FeeType } from '@prisma/client';
import {
  normalizeFeeProgramChoice,
  normalizeFeeProgramType,
  programTypesMatch,
} from '@/lib/program-fee-type';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const FEE_TYPES: FeeType[] = ['APPLICATION', 'ACCEPTANCE', 'SCHOOL', 'OTHER'];

async function getAuthenticatedStudentId(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const studentId = payload.studentId as string | undefined;
    if (!payload.isStudentTable || !studentId) return null;
    return studentId;
  } catch {
    return null;
  }
}

function toFeeType(value: string | null): FeeType | null {
  const normalized = String(value || '').trim().toUpperCase();
  return FEE_TYPES.includes(normalized as FeeType) ? (normalized as FeeType) : null;
}

function preferSessionFees<T extends { session: string }>(fees: T[], session: string | null) {
  if (!session) return fees;
  const exact = fees.filter((fee) => fee.session === session);
  if (exact.length > 0) return exact;
  return fees.filter((fee) => fee.session === 'ALL');
}

function preferProgramTypeFees<T extends { programType: string }>(
  fees: T[],
  programType: string | null
) {
  const studentType = normalizeFeeProgramType(programType);
  if (studentType !== 'ALL') {
    const exact = fees.filter((fee) => programTypesMatch(fee.programType, studentType));
    if (exact.length > 0) return exact;
  }
  return fees.filter((fee) => normalizeFeeProgramType(fee.programType) === 'ALL');
}

function preferProgramChoiceFees<
  T extends { programChoice?: string | null; programId?: string | null },
>(fees: T[], programChoice: string | null, programId: string | null) {
  const choice = normalizeFeeProgramChoice(programChoice);
  if (choice !== 'ALL') {
    const exactChoice = fees.filter(
      (fee) => normalizeFeeProgramChoice(fee.programChoice) === choice
    );
    if (exactChoice.length > 0) return exactChoice;
  }
  if (programId) {
    const exactProgram = fees.filter((fee) => fee.programId === programId);
    if (exactProgram.length > 0) return exactProgram;
  }
  return fees.filter((fee) => normalizeFeeProgramChoice(fee.programChoice) === 'ALL');
}

export async function GET(request: NextRequest) {
  try {
    const studentId = await getAuthenticatedStudentId(request);
    if (!studentId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const feeType = toFeeType(new URL(request.url).searchParams.get('type'));
    if (!feeType) {
      return NextResponse.json(
        { success: false, message: 'type query is required (ACCEPTANCE, SCHOOL, OTHER, APPLICATION)' },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        application: {
          select: {
            acceptanceFeePaid: true,
            acceptancePaidAt: true,
            acceptancePaymentReference: true,
            acceptancePaymentProof: true,
            admissionSession: true,
            programType: true,
            programChoice: true,
          },
        },
        personalInfo: {
          select: {
            nationality: true,
            country: true,
          },
        },
        documents: {
          where: {
            description: { contains: 'School fee payment evidence', mode: 'insensitive' },
          },
          orderBy: { uploadedAt: 'desc' },
          take: 1,
          select: {
            id: true,
            filePath: true,
            uploadedAt: true,
          },
        },
        programmes: {
          include: {
            program: {
              select: {
                id: true,
                title: true,
                level: true,
                slug: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'Student not found' },
        { status: 404 }
      );
    }

    const activeProgramme = student.programmes[0] || null;
    const admissionSession =
      activeProgramme?.admissionSession ||
      student.application?.admissionSession ||
      null;
    const studentProgramType = normalizeFeeProgramType(
      student.application?.programType || activeProgramme?.program.level || 'ALL'
    );
    const studentProgramChoice = normalizeFeeProgramChoice(
      student.application?.programChoice || activeProgramme?.program.title || 'ALL'
    );
    const studentProgramId = activeProgramme?.programId || null;

    const fees = await prisma.programFee.findMany({
      where: {
        feeType,
        isActive: true,
        session: {
          in: admissionSession ? [admissionSession, 'ALL'] : ['ALL'],
        },
      },
      include: {
        program: {
          select: {
            id: true,
            title: true,
            level: true,
            slug: true,
          },
        },
      },
      orderBy: [{ session: 'asc' }, { amount: 'asc' }],
    });

    const typeMatched = preferProgramTypeFees(fees, studentProgramType);
    const choiceMatched = preferProgramChoiceFees(
      typeMatched,
      studentProgramChoice,
      studentProgramId
    );
    const selectedFees = preferSessionFees(choiceMatched, admissionSession);

    const schoolEvidencePath =
      student.schoolPaymentProof || student.documents[0]?.filePath || null;

    const items = selectedFees.map((fee) => {
      const paid =
        feeType === 'ACCEPTANCE'
          ? Boolean(student.application?.acceptanceFeePaid)
          : feeType === 'SCHOOL'
            ? Boolean(student.schoolFeePaid)
            : false;
      const hasProof =
        feeType === 'ACCEPTANCE'
          ? Boolean(student.application?.acceptancePaymentProof)
          : feeType === 'SCHOOL'
            ? Boolean(schoolEvidencePath)
            : false;

      return {
        id: fee.id,
        feeType: fee.feeType,
        label: fee.label,
        amount: fee.amount,
        currency: fee.currency,
        session: fee.session === 'ALL' && admissionSession ? admissionSession : fee.session,
        description: fee.description,
        program: fee.program,
        status: paid ? 'Paid' : hasProof ? 'Pending Verification' : 'Pending',
        paidAt:
          feeType === 'ACCEPTANCE'
            ? student.application?.acceptancePaidAt || null
            : feeType === 'SCHOOL'
              ? student.schoolPaidAt || null
              : null,
        paymentReference:
          feeType === 'ACCEPTANCE'
            ? student.application?.acceptancePaymentReference || null
            : feeType === 'SCHOOL'
              ? student.schoolPaymentReference || null
              : null,
        paymentProof:
          feeType === 'ACCEPTANCE'
            ? student.application?.acceptancePaymentProof || null
            : feeType === 'SCHOOL'
              ? schoolEvidencePath
              : null,
      };
    });

    const nigeriaLink =
      process.env.NEXT_PUBLIC_ACCEPTANCE_PAYMENT_LINK_NIGERIA?.trim() ||
      process.env.ACCEPTANCE_PAYMENT_LINK_NIGERIA?.trim() ||
      'https://login.remita.net/remita/onepage/UNNACESPED/biller.spa';

    return NextResponse.json({
      success: true,
      feeType,
      admissionSession,
      programme: activeProgramme
        ? {
            id: activeProgramme.programId,
            title: activeProgramme.program.title,
            level: activeProgramme.program.level,
            slug: activeProgramme.program.slug,
            admissionSession: activeProgramme.admissionSession,
            programType: student.application?.programType?.trim() || null,
            programChoice: student.application?.programChoice?.trim() || null,
          }
        : student.application
          ? {
              id: studentProgramId,
              title: studentProgramChoice !== 'ALL' ? studentProgramChoice : '',
              level: studentProgramType !== 'ALL' ? studentProgramType : '',
              slug: '',
              admissionSession: student.application.admissionSession,
              programType: student.application.programType?.trim() || null,
              programChoice: student.application.programChoice?.trim() || null,
            }
          : null,
      paymentLinks:
        feeType === 'ACCEPTANCE' || feeType === 'SCHOOL'
          ? {
              nigeria: nigeriaLink,
              international: {
                accountName:
                  'Africa Centre of Excellence for Sustainable Power and Energy Development',
                accountNumber: '05240079222',
                bankName: 'Zenith Bank Plc',
                swiftCode: 'FIDTNGLA',
              },
            }
          : null,
      nationality: student.personalInfo?.nationality || null,
      country: student.personalInfo?.country || null,
      fees: items,
      totals: {
        amount: items.reduce((sum, fee) => sum + fee.amount, 0),
        pending: items.filter((fee) => fee.status !== 'Paid').length,
        paid: items.filter((fee) => fee.status === 'Paid').length,
        paidAmount: items
          .filter((fee) => fee.status === 'Paid')
          .reduce((sum, fee) => sum + fee.amount, 0),
        pendingAmount: items
          .filter((fee) => fee.status !== 'Paid')
          .reduce((sum, fee) => sum + fee.amount, 0),
      },
    });
  } catch (error) {
    console.error('Student fees fetch error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load fees' },
      { status: 500 }
    );
  }
}
