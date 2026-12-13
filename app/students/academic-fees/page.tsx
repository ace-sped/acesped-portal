'use client';

import { StudentFeesPage } from '../components/StudentFeesPage';

export { StudentFeesPage as AcademicFeesPage } from '../components/StudentFeesPage';

export default function AcademicFeesRoute() {
  return <StudentFeesPage title="Academic Fees" />;
}
