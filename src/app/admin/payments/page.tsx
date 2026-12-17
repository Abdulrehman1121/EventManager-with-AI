'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminPaymentsSubroute() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin?section=payments');
  }, [router]);
  return null;
}
