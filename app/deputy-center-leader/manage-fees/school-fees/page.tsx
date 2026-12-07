'use client';

import DeputyCenterLeaderLayout from '../../components/DeputyCenterLeaderLayout';
import { ManageFeesScreen } from '../page';

export default function SchoolFeesPage() {
  return (
    <DeputyCenterLeaderLayout>
      <ManageFeesScreen
        initialFeeType="SCHOOL"
        title="School Fees"
        description="Configure school fee amounts by programme and session."
      />
    </DeputyCenterLeaderLayout>
  );
}
