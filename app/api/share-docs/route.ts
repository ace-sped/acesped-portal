import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

async function currentUserEmail(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userId = payload.userId as string | undefined;
    if (!userId) return null;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    return user?.email || null;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const docs = await prisma.sharedDocument.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      docs: docs.map((doc) => ({
        ...doc,
        comments: Array.isArray(doc.comments) ? doc.comments : [],
      })),
    });
  } catch (error) {
    console.error('Error fetching shared documents:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch shared documents' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const fileName = body.fileName ? String(body.fileName) : undefined;
    const recipients = Array.isArray(body.recipients)
      ? body.recipients.map((item: unknown) => String(item)).filter(Boolean)
      : [];
    const status = String(body.status || 'Pending Approval');

    if (!title) {
      return NextResponse.json(
        { success: false, message: 'Title is required' },
        { status: 400 }
      );
    }
    if (recipients.length === 0) {
      return NextResponse.json(
        { success: false, message: 'Select at least one recipient' },
        { status: 400 }
      );
    }

    const creatorEmail =
      (await currentUserEmail(request)) ||
      String(body.creatorEmail || '').trim() ||
      'unknown@acesped';

    const doc = await prisma.sharedDocument.create({
      data: {
        title,
        description,
        fileName,
        recipients,
        creatorEmail,
        status,
        comments: [],
      },
    });

    return NextResponse.json({
      success: true,
      doc: { ...doc, comments: [] },
    });
  } catch (error) {
    console.error('Error creating shared document:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to share document' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const id = String(body.id || '');
    const content = String(body.content || '').trim();
    if (!id || !content) {
      return NextResponse.json(
        { success: false, message: 'Document and comment are required' },
        { status: 400 }
      );
    }

    const existing = await prisma.sharedDocument.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Document not found' },
        { status: 404 }
      );
    }

    const author =
      (await currentUserEmail(request)) ||
      String(body.author || 'You');
    const comments = Array.isArray(existing.comments)
      ? ([...existing.comments] as Prisma.JsonArray)
      : [];
    comments.push({
      id: crypto.randomUUID(),
      author,
      content,
      createdAt: new Date().toISOString(),
    });

    const doc = await prisma.sharedDocument.update({
      where: { id },
      data: { comments },
    });

    return NextResponse.json({
      success: true,
      doc: {
        ...doc,
        comments: Array.isArray(doc.comments) ? doc.comments : comments,
      },
    });
  } catch (error) {
    console.error('Error commenting on shared document:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to add comment' },
      { status: 500 }
    );
  }
}
