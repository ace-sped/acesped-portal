'use client';

import AdminLayout from '../components/AdminLayout';
import StudentsFeeReview from '@/app/components/shared/StudentsFeeReview';

export default function AdminStudentsPage() {
  return <StudentsFeeReview Layout={AdminLayout} />;
}
