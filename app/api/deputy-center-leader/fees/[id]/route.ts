import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import type { FeeType } from '@prisma/client';
import { canonicalizeRole, roleMatches } from '@/lib/roles';
import {
  normalizeFeeProgramChoice,
  normalizeFeeProgramType,
} from '@/lib/program-fee-type';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const FEE_TYPES: FeeType[] = ['APPLICATION', 'ACCEPTANCE', 'SCHOOL', 'OTHER'];

const FEE_MANAGER_ROLES = [
  'Deputy_Center_Leader',
  'SUPER_ADMIN',
  'Center_Leader',
  'ICT',
] as const;

async function requireDeputy(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) {
    return { error: NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 }) };
  }
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userId = payload.userId as string | undefined;
    let userRole = (payload.role as string | undefined) || '';

    // Prefer live DB role so fees-settings works after role changes / stale JWTs.
    if (userId) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      if (user?.role) userRole = user.role;
    }

    const role = canonicalizeRole(userRole) || userRole;
    if (!roleMatches(role, FEE_MANAGER_ROLES)) {
      return {
        error: NextResponse.json(
          { success: false, message: 'Unauthorized. Fee manager access required.' },
          { status: 403 }
        ),
      };
    }
    return { payload, role };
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
    const programType =
      body.programType === undefined
        ? normalizeFeeProgramType(existing.programType)
        : normalizeFeeProgramType(body.programType);
    const programChoice =
      body.programChoice === undefined && body.programme === undefined
        ? normalizeFeeProgramChoice(existing.programChoice)
        : normalizeFeeProgramChoice(body.programChoice ?? body.programme);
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

    let programId: string | null = null;
    const rawProgramId =
      body.programId === undefined
        ? existing.programId || ''
        : String(body.programId || '').trim();
    if (rawProgramId && rawProgramId.toUpperCase() !== 'ALL' && !rawProgramId.includes(' ')) {
      const found = await prisma.program.findUnique({
        where: { id: rawProgramId },
        select: { id: true },
      });
      programId = found?.id || null;
    }
    if (!programId && programChoice !== 'ALL') {
      const programs = await prisma.program.findMany({
        where: { isActive: true },
        select: { id: true, title: true },
      });
      const needle = programChoice.trim().toLowerCase();
      programId =
        programs.find((program) => program.title.trim().toLowerCase() === needle)?.id || null;
    }

    if (!Number.isFinite(amount) || amount < 0) {
      return NextResponse.json(
        { success: false, message: 'amount must be a non-negative number' },
        { status: 400 }
      );
    }

    const conflict = await prisma.programFee.findFirst({
      where: {
        id: { not: id },
        feeType,
        session,
        programType,
        programChoice,
      },
      select: { id: true },
    });
    if (conflict) {
      return NextResponse.json(
        {
          success: false,
          message: `A ${feeType.toLowerCase()} fee already exists for this program type, programme, and session.`,
        },
        { status: 409 }
      );
    }

    const fee = await prisma.programFee.update({
      where: { id },
      data: {
        programId,
        feeType,
        programType,
        programChoice,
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
