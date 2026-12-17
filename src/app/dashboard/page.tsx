'use client';

export const dynamic = 'force-dynamic';

import React, { Suspense } from 'react';
import UnifiedDashboard from '@/components/dashboard/UnifiedDashboard';

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center">Loading Unified Dashboard...</div>}>
      <UnifiedDashboard />
    </Suspense>
  );
}
