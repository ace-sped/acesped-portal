'use client';

import { StudentFeesPage } from '../../components/StudentFeesPage';

export default function SchoolFeesPage() {
  return (
    <StudentFeesPage
      title="School Fees"
      description="View and pay your school fees."
      feeType="SCHOOL"
    />
  );
}
