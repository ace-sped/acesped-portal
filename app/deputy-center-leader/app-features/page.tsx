'use client';

import { AppFeaturesScreen } from '../../admin/app-features/page';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';

export default function DeputyAppFeaturesPage() {
  return (
    <DeputyCenterLeaderLayout>
      <AppFeaturesScreen />
    </DeputyCenterLeaderLayout>
  );
}
