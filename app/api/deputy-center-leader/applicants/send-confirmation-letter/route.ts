import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { sendAdmissionConfirmationLetterEmail } from '@/lib/email';
import {
  buildAdmissionConfirmationLetterPdf,
  generateTemporalPassword,
  resolveAdmissionLetterData,
} from '@/lib/admission-confirmation-letter';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) {
      return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
    }

    try {
      await jwtVerify(token, JWT_SECRET);
    } catch {
      return NextResponse.json({ success: false, message: 'Invalid token' }, { status: 401 });
    }

    const body = await request.json();
    const applicationId = String(body.applicationId || '').trim();
    if (!applicationId) {
      return NextResponse.json(
        { success: false, message: 'applicationId is required' },
        { status: 400 }
      );
    }

    const providedPassword =
      typeof body.temporalPassword === 'string' ? body.temporalPassword.trim() : '';
    const temporalPassword = providedPassword || generateTemporalPassword();

    const letter = await resolveAdmissionLetterData(applicationId, {
      temporalPassword,
      matricNumber: body.matricNumber ?? null,
      refNumber: body.refNumber ?? null,
      letterDateIso: body.letterDateIso ?? null,
      portalOrigin: request.nextUrl.origin,
    });

    if (!letter.email) {
      return NextResponse.json(
        { success: false, message: 'Applicant has no email address' },
        { status: 400 }
      );
    }

    // Keep DB password in sync with the letter so login always matches.
    if (letter.studentId && letter.temporalPassword) {
      const hashedPassword = await bcrypt.hash(letter.temporalPassword, 10);
      await prisma.student.update({
        where: { id: letter.studentId },
        data: { password: hashedPassword },
      });
      await prisma.$executeRaw`
        UPDATE students
        SET "issuedPassword" = ${letter.temporalPassword}
        WHERE id = ${letter.studentId}
      `;
    }

    const pdfBuffer = await buildAdmissionConfirmationLetterPdf({
      ...letter,
      temporalPassword: letter.temporalPassword || temporalPassword,
    });

    const nameParts = letter.studentName.split(/\s+/);
    const firstname = nameParts[0] || '';
    const surname = nameParts.slice(1).join(' ') || '';

    await sendAdmissionConfirmationLetterEmail({
      email: letter.email,
      firstname,
      surname,
      programChoice: letter.programChoice,
      admissionSession: letter.admissionSession,
      applicationNumber: letter.applicationNumber,
      pdfBuffer,
    });

    return NextResponse.json({
      success: true,
      message: `Admission confirmation letter sent to ${letter.email}`,
      letter: {
        ...letter,
        temporalPassword: letter.temporalPassword || temporalPassword,
      },
    });
  } catch (error) {
    console.error('Error sending admission confirmation letter:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : 'Failed to send admission confirmation letter',
      },
      { status: 500 }
    );
  }
}
