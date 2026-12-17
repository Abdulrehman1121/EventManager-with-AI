'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import MehfiloLogo from '@/components/MehfiloLogo';
import {
  LayoutDashboard,
  Calendar,
  CalendarCheck,
  ShoppingBag,
  Repeat,
  FileText,
  DollarSign,
  TrendingUp,
  Settings,
  Store,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  User,
  PlusCircle,
  HelpCircle,
} from 'lucide-react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, isLoadingAuth, logout } = useApp();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  // Determine mode based on route
  const isVendorMode = pathname.startsWith('/dashboard/vendor');

  // Redirect to login if unauthenticated, or to /admin if admin
  useEffect(() => {
    if (!isLoadingAuth && !currentUser) {
      window.location.href = `/login?redirect=${encodeURIComponent(pathname)}`;
    } else if (!isLoadingAuth && currentUser && (currentUser.role === 'admin' || currentUser.role === 'super_admin')) {
      window.location.href = '/admin';
    }
  }, [isLoadingAuth, currentUser, pathname]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
    setProfileDropdownOpen(false);
  }, [pathname]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#065F46] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-[#667085]">Authenticating Mehfilo Workspace...</p>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  const initials = currentUser.name
    ? currentUser.name
        .trim()
        .split(' ')
        .map((w) => w[0])
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'M';

  // Buyer navigation links according to Phase 2
  const buyerLinks = [
    { href: '/dashboard/overview', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/events', label: 'My Events', icon: Calendar },
    { href: '/dashboard/bookings', label: 'Bookings', icon: CalendarCheck },
    { href: '/dashboard/purchases', label: 'Purchases', icon: ShoppingBag },
    { href: '/dashboard/rentals', label: 'Rentals', icon: Repeat },
    { href: '/dashboard/quotes', label: 'Quotations', icon: Sparkles },
    { href: '/dashboard/invoices', label: 'Invoices', icon: FileText },
    { href: '/dashboard/settings', label: 'Settings', icon: Settings },
  ];

  // Vendor navigation links according to Phase 2
  const vendorLinks = [
    { href: '/dashboard/vendor/overview', label: 'Vendor Overview', icon: LayoutDashboard },
    { href: '/dashboard/vendor/listings', label: 'Manage Listings', icon: Store },
    { href: '/dashboard/vendor/orders', label: 'Product Orders', icon: ShoppingBag },
    { href: '/dashboard/vendor/bookings', label: 'Bookings & Dates', icon: CalendarCheck },
    { href: '/dashboard/vendor/rentals', label: 'Active Rentals', icon: Repeat },
    { href: '/dashboard/vendor/quotes', label: 'Inquiries & Quotes', icon: Sparkles },
    { href: '/dashboard/vendor/invoices', label: 'Issued Invoices', icon: FileText },
    { href: '/dashboard/vendor/earnings', label: 'Earnings & Payouts', icon: TrendingUp },
    { href: '/dashboard/vendor/settings', label: 'Vendor Profile', icon: Settings },
  ];

  const currentNavLinks = isVendorMode ? vendorLinks : buyerLinks;

  const handleModeSwitch = (targetMode: 'buyer' | 'vendor') => {
    if (targetMode === 'vendor') {
      router.push('/dashboard/vendor/overview');
    } else {
      router.push('/dashboard/overview');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col md:flex-row text-[#1F2933]">
      
      {/* ───────────────────────────────────────────────────────────── */}
      {/* DESKTOP DEDICATED SIDEBAR                                     */}
      {/* ───────────────────────────────────────────────────────────── */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-[#E5E2D9] shrink-0 sticky top-0 h-screen overflow-y-auto">
        
        {/* Top Logo & App Badge */}
        <div className="p-5 border-b border-[#F3F1EB] space-y-3">
          <Link href="/" className="block" aria-label="Mehfilo Home">
            <MehfiloLogo variant="mark" size="md" />
          </Link>
          <div className="flex items-center justify-between text-[11px] text-[#667085]">
            <span className="font-semibold uppercase tracking-wider text-[#065F46]">
              {isVendorMode ? 'Seller Workspace' : 'Customer Workspace'}
            </span>
            <Link
              href="/marketplace"
              className="text-[#667085] hover:text-[#065F46] flex items-center gap-1 transition"
              title="Return to public marketplace"
            >
              <span>Store</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Mode Switcher Banner in Sidebar */}
        <div className="p-3 mx-3 mt-3 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
          <div className="grid grid-cols-2 gap-1 p-1 bg-white rounded-xl border border-[#E5E2D9]">
            <button
              type="button"
              onClick={() => handleModeSwitch('buyer')}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                !isVendorMode
                  ? 'bg-[#065F46] text-white shadow-xs'
                  : 'text-[#667085] hover:text-[#1F2933]'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Buyer</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('vendor')}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                isVendorMode
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-[#667085] hover:text-[#1F2933]'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Vendor</span>
            </button>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-3 space-y-1">
          {currentNavLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || (pathname.startsWith(link.href) && link.href !== '/dashboard/overview' && link.href !== '/dashboard/vendor/overview');
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  isActive
                    ? isVendorMode
                      ? 'bg-amber-50 text-amber-900 border border-amber-200 shadow-2xs'
                      : 'bg-[#065F46]/10 text-[#065F46] border border-[#065F46]/20 shadow-2xs'
                    : 'text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? (isVendorMode ? 'text-amber-800' : 'text-[#065F46]') : 'text-[#667085]'}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer User Card */}
        <div className="p-3 border-t border-[#F3F1EB]">
          <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#065F46] to-[#044E39] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#1F2933] truncate leading-tight">
                  {currentUser.name}
                </p>
                <p className="text-[10px] text-[#667085] truncate">
                  {currentUser.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="p-1.5 text-[#667085] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MAIN VIEWPORT: TOP BAR + CHILDREN                             */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Dashboard Bar */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E2D9] px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          
          {/* Mobile hamburger & brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden p-2 rounded-xl border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6]"
              aria-label="Open Navigation Drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="md:hidden">
              <MehfiloLogo variant="mark" size="sm" />
            </div>
            <div className="hidden sm:block">
              <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                isVendorMode ? 'bg-amber-100 text-amber-900 border border-amber-200' : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
              }`}>
                {isVendorMode ? 'Vendor Workspace' : 'Buyer Workspace'}
              </span>
            </div>
          </div>

          {/* Right Top Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Public Marketplace Link */}
            <Link
              href="/marketplace"
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E5E2D9] text-xs font-semibold text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6] transition"
            >
              <span>Explore Market</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 p-1 pl-2.5 rounded-full border border-[#E5E2D9] hover:border-[#CFCABF] bg-white transition"
              >
                <span className="text-xs font-bold text-[#1F2933] max-w-[80px] sm:max-w-[120px] truncate hidden sm:inline">
                  {currentUser.name}
                </span>
                <div className="w-7 h-7 rounded-full bg-[#065F46] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                  {initials}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#667085] mr-1" />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#E5E2D9] overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-100">
                  <div className="p-3.5 bg-[#FAF9F6] border-b border-[#F3F1EB]">
                    <p className="text-xs font-bold text-[#1F2933] truncate">{currentUser.name}</p>
                    <p className="text-[10px] text-[#667085] truncate">{currentUser.email}</p>
                  </div>
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      href="/account/settings"
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#FAF9F6] rounded-xl transition"
                    >
                      <User className="w-4 h-4 text-[#667085]" />
                      <span>Account Settings</span>
                    </Link>
                    <Link
                      href="/planner"
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#FAF9F6] rounded-xl transition"
                    >
                      <Sparkles className="w-4 h-4 text-[#065F46]" />
                      <span>AI Event Planner</span>
                    </Link>
                  </div>
                  <div className="p-1.5 border-t border-[#F3F1EB]">
                    <button
                      type="button"
                      onClick={logout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded-xl transition text-left"
                    >
                      <LogOut className="w-4 h-4 text-rose-600" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Dynamic Children Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* MOBILE NAVIGATION DRAWER                                      */}
      {/* ───────────────────────────────────────────────────────────── */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-4/5 max-w-xs bg-white h-full flex flex-col z-10 shadow-2xl">
            <div className="p-4 border-b border-[#E5E2D9] flex items-center justify-between">
              <MehfiloLogo variant="mark" size="sm" />
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 text-[#667085] hover:text-[#1F2933]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Mode Switcher */}
            <div className="p-3 border-b border-[#F3F1EB]">
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#FAF9F6] rounded-xl border border-[#E5E2D9]">
                <button
                  type="button"
                  onClick={() => {
                    handleModeSwitch('buyer');
                    setMobileDrawerOpen(false);
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    !isVendorMode ? 'bg-[#065F46] text-white shadow-xs' : 'text-[#667085]'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Buyer</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleModeSwitch('vendor');
                    setMobileDrawerOpen(false);
                  }}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    isVendorMode ? 'bg-amber-700 text-white shadow-xs' : 'text-[#667085]'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Vendor</span>
                </button>
              </div>
            </div>

            {/* Mobile Links */}
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {currentNavLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileDrawerOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? isVendorMode
                          ? 'bg-amber-100 text-amber-900 font-bold'
                          : 'bg-[#065F46]/10 text-[#065F46] font-bold'
                        : 'text-[#667085] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[#F3F1EB]">
              <button
                type="button"
                onClick={logout}
                className="w-full py-2.5 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
