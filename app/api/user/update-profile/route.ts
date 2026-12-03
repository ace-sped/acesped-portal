import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { prisma } from '@/lib/prisma';
import { uploadBase64 } from '@/lib/storage';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

async function resolveUploadPath(value: string | null | undefined, folder: string) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string' && value.startsWith('data:image')) {
    const uploadResult = await uploadBase64(value, folder);
    if (uploadResult.success && uploadResult.path) {
      return uploadResult.path;
    }
    throw new Error('Failed to upload image');
  }
  return value;
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const userId = payload.userId as string;

    const body = await request.json();
    const { phoneNumber, avatar, signature } = body;

    if (phoneNumber === undefined && avatar === undefined && signature === undefined) {
      return NextResponse.json(
        { success: false, message: 'No changes provided' },
        { status: 400 }
      );
    }

    const updates: {
      phoneNumber?: string;
      avatar?: string | null;
      signature?: string | null;
    } = {};

    if (phoneNumber !== undefined) {
      const trimmed = String(phoneNumber || '').trim();
      if (trimmed) {
        const phoneRegex = /^[+]?[\d\s\-()]+$/;
        if (!phoneRegex.test(trimmed)) {
          return NextResponse.json(
            { success: false, message: 'Invalid phone number format' },
            { status: 400 }
          );
        }
        updates.phoneNumber = trimmed;
      } else {
        updates.phoneNumber = '';
      }
    }

    if (avatar !== undefined) {
      updates.avatar = await resolveUploadPath(avatar, 'users/avatars');
    }

    if (signature !== undefined) {
      updates.signature = await resolveUploadPath(signature, 'users/signatures');
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updates,
      select: {
        id: true,
        email: true,
        firstname: true,
        surname: true,
        phoneNumber: true,
        avatar: true,
        signature: true,
        role: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to update profile',
      },
      { status: 500 }
    );
  }
}
