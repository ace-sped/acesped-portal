import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import { uploadFile } from '@/lib/storage';
import { StudentDocumentType } from '@prisma/client';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const DOCUMENT_TYPES = new Set<string>(Object.values(StudentDocumentType));

async function getAuthenticatedStudentId(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;

  const { payload } = await jwtVerify(token, JWT_SECRET);
  const studentId = payload.studentId as string | undefined;
  if (!payload.isStudentTable || !studentId) return null;
  return studentId;
}

function formatDocument(doc: {
  id: string;
  type: StudentDocumentType;
  filePath: string;
  description: string | null;
  uploadedAt: Date;
}) {
  const label = doc.description?.trim() || doc.type.replace(/_/g, ' ');
  const lowerPath = doc.filePath.toLowerCase();
  const extension = lowerPath.includes('.')
    ? lowerPath.split('.').pop()?.toUpperCase() || 'FILE'
    : 'FILE';

  return {
    id: doc.id,
    name: label,
    type: doc.type,
    fileType: extension,
    filePath: doc.filePath,
    uploadedAt: doc.uploadedAt,
    status: 'Uploaded' as const,
  };
}

export async function GET(request: NextRequest) {
  try {
    const studentId = await getAuthenticatedStudentId(request);
    if (!studentId) {
      return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
    }

    const documents = await prisma.studentDocument.findMany({
      where: { studentId },
      orderBy: { uploadedAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      documents: documents.map(formatDocument),
    });
  } catch (error) {
    console.error('Student documents list error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load documents' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const studentId = await getAuthenticatedStudentId(request);
    if (!studentId) {
      return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const typeValue = String(formData.get('type') || 'OTHER');
    const description = String(formData.get('description') || '').trim();

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ success: false, message: 'A document file is required' }, { status: 400 });
    }

    if (!DOCUMENT_TYPES.has(typeValue)) {
      return NextResponse.json({ success: false, message: 'Invalid document type' }, { status: 400 });
    }

    const uploadResult = await uploadFile(file, `students/${studentId}/documents`);
    if (!uploadResult.success || !uploadResult.path) {
      return NextResponse.json(
        { success: false, message: uploadResult.message || 'Failed to upload document' },
        { status: 500 }
      );
    }

    const document = await prisma.studentDocument.create({
      data: {
        studentId,
        type: typeValue as StudentDocumentType,
        filePath: uploadResult.path,
        description: description || file.name,
      },
    });

    return NextResponse.json({
      success: true,
      document: formatDocument(document),
    });
  } catch (error) {
    console.error('Student document upload error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to upload document' },
      { status: 500 }
    );
  }
}
