import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import type { FeeType } from '@prisma/client';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const FEE_TYPES: FeeType[] = ['APPLICATION', 'ACCEPTANCE', 'SCHOOL', 'OTHER'];

async function requireDeputy(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) {
    return { error: NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 }) };
  }
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userRole = payload.role as string;
    if (
      userRole !== 'Deputy_Center_Leader' &&
      userRole !== 'SUPER_ADMIN' &&
      userRole !== 'Center_Leader'
    ) {
      return {
        error: NextResponse.json(
          { success: false, message: 'Unauthorized. Deputy Center Leader access required.' },
          { status: 403 }
        ),
      };
    }
    return { payload };
  } catch {
    return { error: NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 }) };
  }
}

function normalizeSession(value: unknown) {
  const session = String(value || 'ALL').trim();
  return session || 'ALL';
}

function toFeeType(value: unknown): FeeType | null {
  const normalized = String(value || '').trim().toUpperCase();
  return FEE_TYPES.includes(normalized as FeeType) ? (normalized as FeeType) : null;
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireDeputy(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const programId = searchParams.get('programId')?.trim() || '';
    const feeType = toFeeType(searchParams.get('feeType'));
    const session = searchParams.get('session')?.trim() || '';
    const activeOnly = searchParams.get('activeOnly') === 'true';

    const [fees, programs] = await Promise.all([
      prisma.programFee.findMany({
        where: {
          ...(programId ? { programId } : {}),
          ...(feeType ? { feeType } : {}),
          ...(session ? { session } : {}),
          ...(activeOnly ? { isActive: true } : {}),
        },
        include: {
          program: {
            select: {
              id: true,
              title: true,
              level: true,
              slug: true,
              isActive: true,
            },
          },
        },
        orderBy: [{ program: { title: 'asc' } }, { feeType: 'asc' }, { session: 'asc' }],
      }),
      prisma.program.findMany({
        where: { isActive: true },
        select: {
          id: true,
          title: true,
          level: true,
          slug: true,
        },
        orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
      }),
    ]);

    const sessions = Array.from(
      new Set(fees.map((fee) => fee.session).filter((value) => value && value !== 'ALL'))
    ).sort();

    return NextResponse.json({
      success: true,
      fees,
      programs,
      sessions,
      feeTypes: FEE_TYPES,
    });
  } catch (error) {
    console.error('Error fetching fees:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch fees' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireDeputy(request);
    if (auth.error) return auth.error;

    const body = await request.json();
    const feeType = toFeeType(body.feeType);
    const amount = Number(body.amount);
    const session = normalizeSession(body.session);
    const label = body.label ? String(body.label).trim() : null;
    const description = body.description ? String(body.description).trim() : null;
    const currency = String(body.currency || 'NGN').trim().toUpperCase() || 'NGN';
    const isActive = body.isActive === undefined ? true : Boolean(body.isActive);
    const rawProgramId = String(body.programId || '').trim();
    const programId = feeType === 'SCHOOL' ? rawProgramId : null;

    if (!feeType) {
      return NextResponse.json(
        { success: false, message: 'feeType is required' },
        { status: 400 }
      );
    }
    if (feeType === 'SCHOOL' && !programId) {
      return NextResponse.json(
        { success: false, message: 'programme is required for school fees' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amount) || amount < 0) {
      return NextResponse.json(
        { success: false, message: 'amount must be a non-negative number' },
        { status: 400 }
      );
    }

    if (programId) {
      const program = await prisma.program.findUnique({
        where: { id: programId },
        select: { id: true },
      });
      if (!program) {
        return NextResponse.json({ success: false, message: 'Program not found' }, { status: 404 });
      }
    }

    const existing = await prisma.programFee.findFirst({
      where: {
        feeType,
        session,
        ...(programId ? { programId } : { programId: null }),
      },
    });
    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: programId
            ? `A ${feeType.toLowerCase()} fee already exists for this programme and session.`
            : `A ${feeType.toLowerCase()} fee already exists for this session.`,
        },
        { status: 409 }
      );
    }

    const fee = await prisma.programFee.create({
      data: {
        programId,
        feeType,
        amount: Math.round(amount),
        currency,
        session,
        label: feeType === 'OTHER' ? label || 'Other Fee' : label,
        description,
        isActive,
      },
      include: {
        program: {
          select: { id: true, title: true, level: true, slug: true, isActive: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      fee,
      message: 'Fee created successfully',
    });
  } catch (error) {
    console.error('Error creating fee:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create fee' },
      { status: 500 }
    );
  }
}
