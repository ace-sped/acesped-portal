import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import {
  buildAdmissionConfirmationLetterPdf,
  resolveAdmissionLetterData,
} from '@/lib/admission-confirmation-letter';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

async function requireAuth(request: NextRequest) {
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

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return auth.error;

    const applicationId = String(request.nextUrl.searchParams.get('applicationId') || '').trim();
    if (!applicationId) {
      return NextResponse.json(
        { success: false, message: 'applicationId is required' },
        { status: 400 }
      );
    }

    const letter = await resolveAdmissionLetterData(applicationId, {
      portalOrigin: request.nextUrl.origin,
    });

    return NextResponse.json({ success: true, letter });
  } catch (error) {
    console.error('Error preparing confirmation letter preview:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to prepare confirmation letter preview',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    if (auth.error) return auth.error;

    const body = await request.json();
    const applicationId = String(body.applicationId || '').trim();
    if (!applicationId) {
      return NextResponse.json(
        { success: false, message: 'applicationId is required' },
        { status: 400 }
      );
    }

    const letter = await resolveAdmissionLetterData(applicationId, {
      temporalPassword: body.temporalPassword ?? null,
      matricNumber: body.matricNumber ?? null,
      refNumber: body.refNumber ?? null,
      letterDateIso: body.letterDateIso ?? null,
      portalOrigin: request.nextUrl.origin,
    });

    const pdfBuffer = await buildAdmissionConfirmationLetterPdf(letter);
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="Admission_Confirmation_Letter_${letter.applicationNumber}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Error generating confirmation letter PDF:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to generate confirmation letter PDF',
      },
      { status: 500 }
    );
  }
}
