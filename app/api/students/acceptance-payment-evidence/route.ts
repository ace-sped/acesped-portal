import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import { uploadFile } from '@/lib/storage';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

async function getAuthenticatedStudentId(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const studentId = payload.studentId as string | undefined;
    if (!payload.isStudentTable || !studentId) return null;
    return studentId;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const studentId = await getAuthenticatedStudentId(request);
    if (!studentId) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        applicationId: true,
        application: {
          select: {
            id: true,
            acceptanceFeePaid: true,
            acceptancePaymentProof: true,
          },
        },
      },
    });

    if (!student?.applicationId || !student.application) {
      return NextResponse.json(
        { success: false, message: 'No application record found for this student' },
        { status: 404 }
      );
    }

    if (student.application.acceptanceFeePaid) {
      return NextResponse.json(
        { success: false, message: 'Acceptance fee is already confirmed' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { success: false, message: 'Evidence of payment file is required' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { success: false, message: 'File must be 5MB or smaller' },
        { status: 400 }
      );
    }

    const mime = (file.type || '').toLowerCase();
    const name = file.name.toLowerCase();
    const looksAllowed =
      ALLOWED_TYPES.has(mime) ||
      name.endsWith('.pdf') ||
      name.endsWith('.jpg') ||
      name.endsWith('.jpeg') ||
      name.endsWith('.png') ||
      name.endsWith('.webp');

    if (!looksAllowed) {
      return NextResponse.json(
        { success: false, message: 'Upload a PDF or image (JPG, PNG, WEBP)' },
        { status: 400 }
      );
    }

    const uploadResult = await uploadFile(
      file,
      `students/${studentId}/acceptance-payment-evidence`
    );

    if (!uploadResult.success || !uploadResult.path) {
      return NextResponse.json(
        { success: false, message: uploadResult.message || 'Failed to upload evidence' },
        { status: 500 }
      );
    }

    const updated = await prisma.application.update({
      where: { id: student.application.id },
      data: {
        acceptancePaymentProof: uploadResult.path,
      },
      select: {
        id: true,
        acceptanceFeePaid: true,
        acceptancePaymentProof: true,
        acceptancePaidAt: true,
        acceptancePaymentReference: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Acceptance payment evidence saved. Admissions will verify your payment.',
      application: updated,
    });
  } catch (error) {
    console.error('Acceptance payment evidence upload error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to save payment evidence' },
      { status: 500 }
    );
  }
}
