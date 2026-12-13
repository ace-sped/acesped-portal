'use client';

import { StudentFeesPage } from '../../components/StudentFeesPage';

export default function StudentAcceptanceFeePage() {
  return (
    <StudentFeesPage
      title="Acceptance Fee"
      description="View and pay your acceptance fee."
      feeType="ACCEPTANCE"
    />
  );
}
