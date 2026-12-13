'use client';

import { usePathname } from 'next/navigation';
import StudentLayout from './components/StudentLayout';

const AUTH_PATHS = new Set([
  '/students/login',
  '/students/forgot-password',
  '/students/reset-password',
]);

export default function StudentsSegmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  if (AUTH_PATHS.has(pathname)) {
    return children;
  }

  return <StudentLayout>{children}</StudentLayout>;
}
