import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { ACADEMIC_SESSION_OPTIONS, SEMESTER_OPTIONS } from '@/lib/academic-session-constants';
import {
  getAcademicSessionSettings,
  setAcademicSessionSettings,
} from '@/lib/academic-session-settings';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const ROLES_CAN_MANAGE_SESSION = new Set([
  'SUPER_ADMIN',
  'Center_Leader',
  'Deputy_Center_Leader',
  'Academic_Program_Coordinator',
]);

async function assertCanManageSession(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) {
    return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const role = String(payload.role || '');
    if (!ROLES_CAN_MANAGE_SESSION.has(role)) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }
    return null;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const denied = await assertCanManageSession(request);
    if (denied) return denied;

    const settings = await getAcademicSessionSettings();

    return NextResponse.json({
      success: true,
      ...settings,
      options: {
        academicSessions: ACADEMIC_SESSION_OPTIONS,
        semesters: SEMESTER_OPTIONS,
      },
    });
  } catch (error) {
    const err = error as Error;
    console.error('Admin academic session GET error:', err);
    const isDev = process.env.NODE_ENV === 'development';
    const hint =
      err?.message?.includes('system_settings') || err?.message?.includes('does not exist')
        ? ' Run: npx prisma db push or migrate deploy'
        : '';
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch academic session settings',
        ...(isDev && { error: err?.message, hint }),
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const denied = await assertCanManageSession(request);
    if (denied) return denied;

    const body = await request.json();
    const academicSession = String(body.academicSession || body.session || '').trim();
    const semester = String(body.semester || '').trim();

    if (!academicSession || !semester) {
      return NextResponse.json(
        { success: false, message: 'academicSession and semester are required' },
        { status: 400 }
      );
    }

    const updated = await setAcademicSessionSettings(academicSession, semester);
    const settings = await getAcademicSessionSettings();

    return NextResponse.json({
      success: true,
      message: 'Active academic session updated successfully',
      ...updated,
      displayText: settings.displayText,
      updatedAt: settings.updatedAt,
    });
  } catch (error) {
    const err = error as Error;
    console.error('Admin academic session PATCH error:', err);
    const isDev = process.env.NODE_ENV === 'development';
    return NextResponse.json(
      {
        success: false,
        message: err.message || 'Failed to update academic session settings',
        ...(isDev && { error: err.message }),
      },
      { status: err.message?.includes('Invalid') ? 400 : 500 }
    );
  }
}