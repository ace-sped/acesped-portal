import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SignJWT } from 'jose';
import { sendStudentPasswordResetEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { success: false, message: 'Email address is required' },
        { status: 400 }
      );
    }

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    // Prefer student portal account (students table + personalInfo email).
    const student = await prisma.student.findFirst({
      where: {
        personalInfo: {
          email: {
            equals: normalizedEmail,
            mode: 'insensitive',
          },
        },
      },
      include: {
        personalInfo: true,
      },
    });

    if (!student) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return NextResponse.json({
        success: true,
        message: 'If an account exists with this email, you will receive a password reset link shortly.',
      });
    }

    const secret = new TextEncoder().encode(
      process.env.JWT_SECRET || 'your-secret-key-change-in-production'
    );

    const token = await new SignJWT({
      studentId: student.id,
      type: 'password-reset',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(secret);

    const resetLink = `${request.nextUrl.origin}/students/reset-password?token=${token}`;

    try {
      await sendStudentPasswordResetEmail({
        email: student.personalInfo?.email || normalizedEmail,
        firstname: student.personalInfo?.firstname,
        resetLink,
      });
    } catch (emailError) {
      console.error('Failed to send student password reset email:', emailError);
      if (process.env.NODE_ENV === 'development') {
        console.log('DEV ONLY - Reset Link:', resetLink);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'If an account exists with this email, you will receive a password reset link shortly.',
    });
  } catch (error: unknown) {
    console.error('Password reset request error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to process password reset request' },
      { status: 500 }
    );
  }
}
