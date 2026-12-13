import { jwtVerify } from 'jose';
import type { NextRequest } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

export async function getAuthenticatedStudentId(request: NextRequest) {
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
