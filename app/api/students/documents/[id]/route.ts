import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { prisma } from '@/lib/prisma';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

async function getAuthenticatedStudentId(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;

  const { payload } = await jwtVerify(token, JWT_SECRET);
  const studentId = payload.studentId as string | undefined;
  if (!payload.isStudentTable || !studentId) return null;
  return studentId;
}

function getFilename(filePath: string, fallback: string) {
  try {
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      const pathname = new URL(filePath).pathname;
      return decodeURIComponent(pathname.split('/').pop() || fallback);
    }
    return filePath.split('/').pop() || fallback;
  } catch {
    return fallback;
  }
}

function guessContentType(filename: string) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.doc')) return 'application/msword';
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  return 'application/octet-stream';
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const studentId = await getAuthenticatedStudentId(request);
    if (!studentId) {
      return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
    }

    const { id } = await params;
    const forceDownload = request.nextUrl.searchParams.get('download') === '1';

    const document = await prisma.studentDocument.findFirst({
      where: { id, studentId },
    });

    if (!document) {
      return NextResponse.json({ success: false, message: 'Document not found' }, { status: 404 });
    }

    const filename = getFilename(
      document.filePath,
      document.description || `${document.type.toLowerCase()}.bin`
    );
    const disposition = `${forceDownload ? 'attachment' : 'inline'}; filename="${filename.replace(/"/g, '')}"`;

    // Cloudinary / remote URLs: reuse the existing proxy.
    if (document.filePath.startsWith('http://') || document.filePath.startsWith('https://')) {
      const proxyUrl = new URL('/api/view-document', request.nextUrl.origin);
      proxyUrl.searchParams.set('url', document.filePath);
      if (forceDownload) proxyUrl.searchParams.set('download', '1');

      const proxied = await fetch(proxyUrl.toString(), { cache: 'no-store' });
      if (!proxied.ok) {
        const errBody = await proxied.text().catch(() => '');
        return NextResponse.json(
          {
            success: false,
            message: 'Unable to open this document right now',
            detail: process.env.NODE_ENV === 'development' ? errBody : undefined,
          },
          { status: proxied.status }
        );
      }

      const headers = new Headers(proxied.headers);
      headers.set('Content-Disposition', disposition);
      return new NextResponse(proxied.body, {
        status: 200,
        headers,
      });
    }

    // Local public uploads.
    const relativePath = document.filePath.replace(/^\/+/, '');
    const absolutePath = join(process.cwd(), 'public', relativePath);
    if (!existsSync(absolutePath)) {
      return NextResponse.json(
        { success: false, message: 'Document file is missing from storage' },
        { status: 404 }
      );
    }

    const buffer = await readFile(absolutePath);
    const headers = new Headers();
    headers.set('Content-Type', guessContentType(filename));
    headers.set('Content-Disposition', disposition);
    headers.set('Content-Length', String(buffer.length));
    headers.set('Cache-Control', 'private, max-age=0, must-revalidate');

    return new NextResponse(buffer, { status: 200, headers });
  } catch (error) {
    console.error('Student document fetch error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch document' },
      { status: 500 }
    );
  }
}
