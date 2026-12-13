import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import {
  ACADEMIC_SESSION_OPTIONS,
  SEMESTER_OPTIONS,
  isKnownAcademicSession,
  isKnownSemester,
} from '@/lib/academic-session-constants';
import {
  getAcademicSessionSettings,
  setAcademicSessionSettings,
} from '@/lib/academic-session-settings';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

// GET current active session + semester (for APC)
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) {
      return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
    }
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const role = payload.role as string;
    if (role !== 'Academic_Program_Coordinator' && role !== 'SUPER_ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const settings = await getAcademicSessionSettings();

    return NextResponse.json({
      success: true,
      academicSession: settings.academicSession,
      semester: settings.semester,
      options: {
        academicSessions: ACADEMIC_SESSION_OPTIONS,
        semesters: SEMESTER_OPTIONS,
      },
    });
  } catch (error) {
    const err = error as Error;
    console.error('Sessions GET error:', err?.name, err?.message);
    const isDev = process.env.NODE_ENV === 'development';
    const hint = err?.message?.includes('system_settings') || err?.message?.includes('does not exist')
      ? ' Run: npx prisma migrate deploy'
      : '';
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to fetch session settings',
        ...(isDev && { error: err?.message, hint }),
      },
      { status: 500 }
    );
  }
}

// PATCH set active session + semester
export async function PATCH(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) {
      return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
    }
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const role = payload.role as string;
    if (role !== 'Academic_Program_Coordinator' && role !== 'SUPER_ADMIN') {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    const { academicSession, semester } = body;

    if (
      !academicSession ||
      (!isKnownAcademicSession(academicSession) &&
        !String(academicSession).match(/^\d{4}\/\d{4}$/))
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Invalid academic session. Use a listed year or format YYYY/YYYY.',
        },
        { status: 400 }
      );
    }
    if (!semester || !isKnownSemester(semester)) {
      return NextResponse.json(
        { success: false, message: 'Invalid semester. Must be First or Second' },
        { status: 400 }
      );
    }

    const updated = await setAcademicSessionSettings(academicSession, semester);

    return NextResponse.json({
      success: true,
      message: 'Active session updated successfully',
      ...updated,
    });
  } catch (error) {
    const err = error as Error;
    console.error('Sessions PATCH error:', err?.name, err?.message, err?.stack);
    const isDev = process.env.NODE_ENV === 'development';
    const hint = err?.message?.includes('system_settings') || err?.message?.includes('does not exist')
      ? ' Run: npx prisma migrate deploy'
      : '';
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to update session settings',
        ...(isDev && { error: err?.message, hint }),
      },
      { status: 500 }
    );
  }
}
