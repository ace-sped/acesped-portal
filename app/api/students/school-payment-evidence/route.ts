import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import { uploadFile } from '@/lib/storage';
import { StudentDocumentType } from '@prisma/client';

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
      select: { id: true, schoolFeePaid: true },
    });

    if (!student) {
      return NextResponse.json(
        { success: false, message: 'Student not found' },
        { status: 404 }
      );
    }

    if (student.schoolFeePaid) {
      return NextResponse.json(
        { success: false, message: 'School fee is already confirmed' },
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
      `students/${studentId}/school-payment-evidence`
    );

    if (!uploadResult.success || !uploadResult.path) {
      return NextResponse.json(
        { success: false, message: uploadResult.message || 'Failed to upload evidence' },
        { status: 500 }
      );
    }

    const document = await prisma.studentDocument.create({
      data: {
        studentId,
        type: StudentDocumentType.OTHER,
        filePath: uploadResult.path,
        description: 'School fee payment evidence',
      },
    });

    await prisma.student.update({
      where: { id: studentId },
      data: {
        schoolPaymentProof: uploadResult.path,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'School fee payment evidence saved. Admissions will verify your payment.',
      document: {
        id: document.id,
        filePath: document.filePath,
        description: document.description,
        uploadedAt: document.uploadedAt,
      },
    });
  } catch (error) {
    console.error('School payment evidence upload error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to save payment evidence' },
      { status: 500 }
    );
  }
}
