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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireDeputy(request);
    if (auth.error) return auth.error;

    const { id } = await params;
    const existing = await prisma.programFee.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Fee not found' }, { status: 404 });
    }

    const body = await request.json();
    const feeType = toFeeType(body.feeType) || existing.feeType;
    const session = body.session === undefined ? existing.session : normalizeSession(body.session);
    const amount =
      body.amount === undefined ? existing.amount : Number(body.amount);
    const label =
      body.label === undefined
        ? existing.label
        : body.label
          ? String(body.label).trim()
          : null;
    const description =
      body.description === undefined
        ? existing.description
        : body.description
          ? String(body.description).trim()
          : null;
    const currency =
      body.currency === undefined
        ? existing.currency
        : String(body.currency || 'NGN').trim().toUpperCase() || 'NGN';
    const isActive =
      body.isActive === undefined ? existing.isActive : Boolean(body.isActive);
    const rawProgramId =
      body.programId === undefined
        ? existing.programId || ''
        : String(body.programId || '').trim();
    const programId = feeType === 'SCHOOL' ? rawProgramId || null : null;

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

    const conflict = await prisma.programFee.findFirst({
      where: {
        id: { not: id },
        feeType,
        session,
        ...(programId ? { programId } : { programId: null }),
      },
      select: { id: true },
    });
    if (conflict) {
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

    const fee = await prisma.programFee.update({
      where: { id },
      data: {
        programId,
        feeType,
        session,
        amount: Math.round(amount),
        currency,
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
      message: 'Fee updated successfully',
    });
  } catch (error) {
    console.error('Error updating fee:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update fee' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireDeputy(request);
    if (auth.error) return auth.error;

    const { id } = await params;
    const existing = await prisma.programFee.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Fee not found' }, { status: 404 });
    }

    await prisma.programFee.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Fee deleted successfully' });
  } catch (error) {
    console.error('Error deleting fee:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete fee' },
      { status: 500 }
    );
  }
}
