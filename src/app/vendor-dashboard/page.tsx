'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VendorDashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard/vendor/overview');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center space-y-3">
      <div className="w-8 h-8 border-2 border-amber-700 border-t-transparent rounded-full animate-spin" />
      <p className="text-xs font-semibold text-[#667085]">
        Redirecting to Unified Vendor Workspace...
      </p>
    </div>
  );
}
