import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import type { FeeType } from '@prisma/client';
import { canonicalizeRole, roleMatches } from '@/lib/roles';
import {
  normalizeFeeProgramChoice,
  normalizeFeeProgramType,
  programLevelToApplicationTypes,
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

async function resolveProgramIdFromChoice(programChoice: string): Promise<string | null> {
  if (!programChoice || programChoice === 'ALL') return null;
  const programs = await prisma.program.findMany({
    where: { isActive: true },
    select: { id: true, title: true },
  });
  const needle = programChoice.trim().toLowerCase();
  const exact = programs.find((program) => program.title.trim().toLowerCase() === needle);
  if (exact) return exact.id;
  const loose = programs.find(
    (program) =>
      program.title.trim().toLowerCase().replace(/\s+/g, ' ') === needle.replace(/\s+/g, ' ')
  );
  return loose?.id || null;
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireDeputy(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const programId = searchParams.get('programId')?.trim() || '';
    const feeType = toFeeType(searchParams.get('feeType'));
    const session = searchParams.get('session')?.trim() || '';
    const programTypeParam = searchParams.get('programType')?.trim() || '';
    const activeOnly = searchParams.get('activeOnly') === 'true';
    const programTypeFilter =
      programTypeParam && programTypeParam.toUpperCase() !== 'ALL'
        ? normalizeFeeProgramType(programTypeParam)
        : '';

    const [fees, programs, applicationRows] = await Promise.all([
      prisma.programFee.findMany({
        where: {
          ...(programId ? { programId } : {}),
          ...(feeType ? { feeType } : {}),
          ...(session ? { session } : {}),
          ...(programTypeFilter ? { programType: programTypeFilter } : {}),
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
      prisma.application.findMany({
        where: {
          AND: [
            { programType: { not: '' } },
            { programChoice: { not: '' } },
          ],
        },
        select: {
          programType: true,
          programChoice: true,
        },
      }),
    ]);

    const programTypes = Array.from(
      new Set(
        applicationRows
          .map((row) => row.programType.trim())
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));

    const choiceMap = new Map<
      string,
      { name: string; programTypes: Set<string>; programId: string | null }
    >();
    for (const row of applicationRows) {
      const name = row.programChoice.trim();
      const type = row.programType.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const existing = choiceMap.get(key);
      if (existing) {
        if (type) existing.programTypes.add(type);
      } else {
        const matched = programs.find(
          (program) => program.title.trim().toLowerCase() === key
        );
        choiceMap.set(key, {
          name,
          programTypes: new Set(type ? [type] : []),
          programId: matched?.id || null,
        });
      }
    }

    // Enrich / seed choices from Program catalog levels (e.g. MASTERS_AND_PHD
    // should list under PhD even if only Masters applications exist yet).
    for (const program of programs) {
      const name = program.title.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const levelTypes = programLevelToApplicationTypes(program.level, programTypes);
      const existing = choiceMap.get(key);
      if (existing) {
        if (!existing.programId) existing.programId = program.id;
        for (const type of levelTypes) existing.programTypes.add(type);
      } else if (levelTypes.length > 0) {
        choiceMap.set(key, {
          name,
          programTypes: new Set(levelTypes),
          programId: program.id,
        });
      }
    }

    const programChoices = Array.from(choiceMap.values())
      .map((item) => ({
        name: item.name,
        programId: item.programId,
        programTypes: Array.from(item.programTypes).sort((a, b) => a.localeCompare(b)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const sessions = Array.from(
      new Set(fees.map((fee) => fee.session).filter((value) => value && value !== 'ALL'))
    ).sort();

    return NextResponse.json({
      success: true,
      fees,
      programs,
      programTypes,
      programChoices,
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
    const programType = normalizeFeeProgramType(body.programType);
    const programChoice = normalizeFeeProgramChoice(
      body.programChoice ?? body.programme ?? body.programId
    );
    const label = body.label ? String(body.label).trim() : null;
    const description = body.description ? String(body.description).trim() : null;
    const currency = String(body.currency || 'NGN').trim().toUpperCase() || 'NGN';
    const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

    // Prefer explicit programId when it is a real Program id; otherwise resolve from choice.
    const rawProgramId = String(body.programId || '').trim();
    let programId: string | null = null;
    if (rawProgramId && rawProgramId.toUpperCase() !== 'ALL' && !rawProgramId.includes(' ')) {
      const found = await prisma.program.findUnique({
        where: { id: rawProgramId },
        select: { id: true },
      });
      programId = found?.id || null;
    }
    if (!programId && programChoice !== 'ALL') {
      programId = await resolveProgramIdFromChoice(programChoice);
    }

    if (!feeType) {
      return NextResponse.json(
        { success: false, message: 'feeType is required' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amount) || amount < 0) {
      return NextResponse.json(
        { success: false, message: 'amount must be a non-negative number' },
        { status: 400 }
      );
    }

    const existing = await prisma.programFee.findFirst({
      where: {
        feeType,
        session,
        programType,
        programChoice,
      },
    });
    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: `A ${feeType.toLowerCase()} fee already exists for this program type, programme, and session.`,
        },
        { status: 409 }
      );
    }

    const fee = await prisma.programFee.create({
      data: {
        programId,
        feeType,
        programType,
        programChoice,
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
