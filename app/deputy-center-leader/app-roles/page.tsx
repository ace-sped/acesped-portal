'use client';

import { AppRolesScreen } from '../../admin/app-roles/page';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';

export default function DeputyAppRolesPage() {
  return (
    <DeputyCenterLeaderLayout>
      <AppRolesScreen />
    </DeputyCenterLeaderLayout>
  );
}
