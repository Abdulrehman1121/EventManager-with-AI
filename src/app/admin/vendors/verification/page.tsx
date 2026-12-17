'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminVendorVerificationRoute() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin/vendors?status=pending');
  }, [router]);
  return null;
}
