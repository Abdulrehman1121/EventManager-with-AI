'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminInquiriesRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin/support');
  }, [router]);
  return null;
}
