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

const ALLOWED_ROLES = new Set([
  'SUPER_ADMIN',
  'Center_Leader',
  'Deputy_Center_Leader',
]);

async function assertCanManage(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) {
    return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const role = String(payload.role || '');
    if (!ALLOWED_ROLES.has(role)) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }
    return null;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const denied = await assertCanManage(request);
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
    console.error('Deputy academic session GET error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch academic session settings' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const denied = await assertCanManage(request);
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
    console.error('Deputy academic session PATCH error:', err);
    return NextResponse.json(
      { success: false, message: err.message || 'Failed to update academic session settings' },
      { status: err.message?.includes('Invalid') ? 400 : 500 }
    );
  }
}
