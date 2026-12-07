'use client';

import DeputyCenterLeaderLayout from '../../components/DeputyCenterLeaderLayout';
import { ManageFeesScreen } from '../page';

export default function OtherFeesPage() {
  return (
    <DeputyCenterLeaderLayout>
      <ManageFeesScreen
        initialFeeType="OTHER"
        title="Other Fees"
        description="Configure other fee amounts by session."
      />
    </DeputyCenterLeaderLayout>
  );
}
