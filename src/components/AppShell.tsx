'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Dashboard and Admin workspaces use their own dedicated sidebars and top bars
  const isDashboardRoute = pathname.startsWith('/dashboard') || pathname.startsWith('/vendor-dashboard');
  const isAdminRoute = pathname.startsWith('/admin');
  const isAuthPage =
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password';

  if (isDashboardRoute || isAdminRoute) {
    return <div className="min-h-screen bg-[#FAF9F6] text-[#1F2933]">{children}</div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1F2933]">
      <Navbar />
      <main className="flex-1">{children}</main>
      {!isAuthPage && <Footer />}
    </div>
  );
}
