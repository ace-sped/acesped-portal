import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendApplicationReceivedEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const { email, admissionSession, ...rest } = data ?? {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedSession = typeof admissionSession === 'string' ? admissionSession.trim() : '';

    if (!normalizedEmail || !normalizedSession) {
      return NextResponse.json(
        {
          success: false,
          message: 'Email and admission session are required.',
        },
        { status: 400 }
      );
    }

    // Prevent duplicates: an email can only apply once
    const existingApplication = await prisma.application.findFirst({
      where: {
        email: {
          equals: normalizedEmail,
          mode: 'insensitive',
        },
      },
    });

    if (existingApplication) {
      return NextResponse.json(
        {
          success: false,
          message:
            'An application with this email address already exists. Please contact support if you need to make changes.',
          applicationNumber: existingApplication.applicationNumber,
        },
        { status: 409 }
      );
    }

    // Generate a unique application number
    const applicationNumber = `ACE${new Date().getFullYear()}${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    // Handle file uploads to Cloudinary if they are base64
    const { uploadBase64 } = require('@/lib/storage');
    const fileFields = [
      'avatar',
      'nationalIdFile',
      'transcriptFile',
      'certificateFile',
      'proposalFile',
      'paymentProof'
    ];

    const processedData = { ...rest };

    for (const field of fileFields) {
      const fileData = processedData[field];
      if (fileData && typeof fileData === 'string' && fileData.startsWith('data:')) {
        const folder = `applications/${field.replace('File', 's')}`;
        const uploadResult = await uploadBase64(fileData, folder);
        if (uploadResult.success) {
          processedData[field] = uploadResult.path;
        }
      }
    }

    // Create the application in the database
    const application = await prisma.application.create({
      data: {
        ...processedData,
        email: normalizedEmail,
        admissionSession: normalizedSession,
        applicationNumber,
        status: 'PENDING',
      },
    });

    // Send confirmation email via Resend. A mail failure must not roll back the application.
    let emailSent = false;
    let emailError: string | null = null;
    try {
      console.log('Attempting to send applicant confirmation email via Resend to:', application.email);
      await sendApplicationReceivedEmail({
        email: application.email,
        firstname: application.firstname,
        surname: application.surname,
        programChoice: application.programChoice,
        admissionSession: application.admissionSession,
        applicationNumber: applicationNumber,
      });
      emailSent = true;
      console.log('Applicant confirmation email sent via Resend.');
    } catch (error) {
      emailError = error instanceof Error ? error.message : 'Failed to send confirmation email';
      console.error('Failed to send applicant confirmation email:', emailError);
    }

    return NextResponse.json({
      success: true,
      message: emailSent
        ? 'Application submitted successfully. Confirmation email sent.'
        : 'Application submitted successfully, but the confirmation email could not be sent.',
      applicationNumber: application.applicationNumber,
      applicationId: application.id,
      emailSent,
      emailError,
    });
  } catch (error) {
    console.error('Error submitting application:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Failed to submit application',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

