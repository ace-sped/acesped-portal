"use client"

import React from 'react';
import IctLayout from './components/IctLayout';
import RoleDashboard from '../components/shared/RoleDashboard';

export default function ICTDashboard() {
  return (
    <IctLayout>
      <RoleDashboard roleDisplayName="ICT Officer" roleColor="indigo" />
    </IctLayout>
  );
}





