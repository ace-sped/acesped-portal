'use client';

import DeputyCenterLeaderLayout from '../../components/DeputyCenterLeaderLayout';
import { ManageFeesScreen } from '../page';

export default function AcceptanceFeePage() {
  return (
    <DeputyCenterLeaderLayout>
      <ManageFeesScreen
        initialFeeType="ACCEPTANCE"
        title="Acceptance Fee"
        description="Configure acceptance fee amounts by session."
      />
    </DeputyCenterLeaderLayout>
  );
}
