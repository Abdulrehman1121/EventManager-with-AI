'use client';

import { Suspense } from 'react';
import UnifiedDashboard from '@/components/dashboard/UnifiedDashboard';

export default function SubroutePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#667085]">Loading Workspace...</div>}>
      <UnifiedDashboard initialMode="buyer" initialTab="purchases" hideTabs={true} />
    </Suspense>
  );
}
