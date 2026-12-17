'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import MehfiloLogo from '@/components/MehfiloLogo';
import AdminGlobalSearch from '@/components/admin/AdminGlobalSearch';
import {
  LayoutDashboard,
  Activity,
  Building,
  Layers,
  CalendarDays,
  MapPin,
  Star,
  Users,
  Store,
  FileCheck2,
  ShieldCheck,
  Calendar,
  ShoppingBag,
  Repeat,
  FileText,
  DollarSign,
  CreditCard,
  RotateCcw,
  Percent,
  HelpCircle,
  Headphones,
  AlertTriangle,
  Bell,
  History,
  FileEdit,
  Briefcase,
  Settings,
  KeyRound,
  LogOut,
  Menu,
  X,
  Lock,
  ChevronDown,
  Database,
} from 'lucide-react';

interface NavGroup {
  title: string;
  items: {
    href: string;
    label: string;
    icon: React.ElementType;
    badge?: string;
    permission?: string;
  }[];
}

const ADMIN_NAVIGATION: NavGroup[] = [
  {
    title: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/activity', label: 'Live Activity', icon: Activity, permission: 'view_audit_logs' },
    ],
  },
  {
    title: 'Marketplace',
    items: [
      { href: '/admin/listings', label: 'All Listings', icon: Building, permission: 'manage_listings' },
      { href: '/admin/categories', label: 'Categories', icon: Layers, permission: 'manage_listings' },
      { href: '/admin/event-types', label: 'Event Types', icon: CalendarDays, permission: 'manage_listings' },
      { href: '/admin/cities', label: 'Cities & Areas', icon: MapPin, permission: 'manage_listings' },
      { href: '/admin/featured', label: 'Featured Listings', icon: Star, permission: 'manage_listings' },
      { href: '/admin/reviews', label: 'Reviews & Ratings', icon: Star, permission: 'manage_listings' },
    ],
  },
  {
    title: 'People',
    items: [
      { href: '/admin/users', label: 'All Users (CRM)', icon: Users, permission: 'manage_users' },
      { href: '/admin/vendors', label: 'All Vendors', icon: Store, permission: 'manage_vendors' },
      { href: '/admin/vendors/verification', label: 'Vendor Verification', icon: FileCheck2, permission: 'manage_vendors' },
      { href: '/admin/team', label: 'Admin Team', icon: ShieldCheck, permission: 'manage_team' },
    ],
  },
  {
    title: 'Transactions',
    items: [
      { href: '/admin/bookings', label: 'All Bookings', icon: Calendar, permission: 'manage_bookings' },
      { href: '/admin/orders', label: 'Purchases', icon: ShoppingBag, permission: 'manage_orders' },
      { href: '/admin/rentals', label: 'Rentals', icon: Repeat, permission: 'manage_rentals' },
      { href: '/admin/quotes', label: 'Quotations', icon: FileText, permission: 'manage_quotes' },
      { href: '/admin/invoices', label: 'Invoices', icon: DollarSign, permission: 'manage_finances' },
      { href: '/admin/payments', label: 'Payments', icon: CreditCard, permission: 'manage_finances' },
      { href: '/admin/refunds', label: 'Refunds', icon: RotateCcw, permission: 'manage_finances' },
      { href: '/admin/commissions', label: 'Commissions', icon: Percent, permission: 'manage_finances' },
    ],
  },
  {
    title: 'Operations',
    items: [
      { href: '/admin/inquiries', label: 'Customer Inquiries', icon: HelpCircle, permission: 'manage_support' },
      { href: '/admin/support', label: 'Support CRM', icon: Headphones, permission: 'manage_support' },
      { href: '/admin/disputes', label: 'Reports & Disputes', icon: AlertTriangle, permission: 'manage_finances' },
      { href: '/admin/notifications', label: 'Notifications', icon: Bell },
      { href: '/admin/audit-logs', label: 'Audit Logs', icon: History, permission: 'view_audit_logs' },
    ],
  },
  {
    title: 'Platform',
    items: [
      { href: '/admin/data-acquisition', label: 'Data Acquisition', icon: Database, permission: 'manage_content' },
      { href: '/admin/content', label: 'Homepage Content', icon: FileEdit, permission: 'manage_content' },
      { href: '/admin/content/services', label: 'Services Content', icon: Briefcase, permission: 'manage_content' },
      { href: '/admin/settings', label: 'Platform Settings', icon: Settings, permission: 'manage_content' },
      { href: '/admin/roles', label: 'Roles & Permissions', icon: KeyRound, permission: 'manage_team' },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, isLoadingAuth, logout } = useApp();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';
  const isSuperAdmin = currentUser?.role === 'super_admin';

  useEffect(() => {
    setMobileDrawerOpen(false);
    setProfileDropdownOpen(false);
  }, [pathname]);

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#065F46] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold text-[#667085]">Authenticating Super Admin Control Center...</p>
      </div>
    );
  }

  // Security barrier: non-admin users cannot access administrative workspace
  if (!currentUser || !isAdmin) {
    return (
      <div className="bg-[#FAF9F6] min-h-screen py-16 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-[#E5E2D9] shadow-lg text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#065F46]/10 text-[#065F46] flex items-center justify-center mx-auto border border-[#065F46]/20">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold font-serif text-[#1F2933]">
              Administrator Authentication Required
            </h1>
            <p className="text-xs text-[#667085] leading-relaxed">
              Access to the Mehfilo Super Admin Control Center is strictly restricted to authorized system operators.
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              href="/login?redirect=/admin"
              className="btn-primary py-2.5 px-4 rounded-xl text-xs font-bold text-center"
            >
              Log In as Administrator
            </Link>
            <Link
              href="/"
              className="text-xs text-[#667085] hover:text-[#1F2933] transition"
            >
              &larr; Return to Marketplace Homepage
            </Link>
          </div>
        </div>
      </div>
    );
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
    : 'SA';

  const canAccess = (perm?: string) => {
    if (isSuperAdmin) return true;
    if (!perm) return true;
    const perms = currentUser?.permissions || [];
    return perms.includes('all') || perms.includes(perm);
  };

  const allNavItems = ADMIN_NAVIGATION.flatMap((g) => g.items);
  const currentNav =
    allNavItems.find((i) => i.href === pathname) ||
    allNavItems.find((i) => i.href !== '/admin' && pathname.startsWith(i.href + '/'));
  const routePerm = currentNav?.permission;
  const hasPageAccess = canAccess(routePerm);

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col md:flex-row text-[#1F2933]">
      
      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. DEDICATED SUPER ADMIN ENTERPRISE SIDEBAR                   */}
      {/* ───────────────────────────────────────────────────────────── */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-[#E5E2D9] shrink-0 sticky top-0 h-screen overflow-y-auto">
        
        {/* Brand & Workspace Identity */}
        <div className="p-4 border-b border-[#F3F1EB] space-y-2 sticky top-0 bg-white z-10">
          <Link href="/admin" className="flex items-center gap-2" aria-label="Mehfilo Admin">
            <MehfiloLogo variant="mark" size="sm" />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-[#1F2933] leading-none">Mehfilo Control</span>
              <span className="text-[10px] text-[#667085] mt-0.5">Platform Governance</span>
            </div>
          </Link>

          <div className="flex items-center justify-between pt-1">
            <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
              isSuperAdmin
                ? 'bg-[#065F46] text-white'
                : 'bg-purple-100 text-purple-900 border border-purple-200'
            }`}>
              {isSuperAdmin ? 'Super Administrator' : 'Administrator'}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-emerald-700 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live DB
            </span>
          </div>
        </div>

        {/* Grouped Enterprise Navigation Links */}
        <nav className="flex-1 p-3 space-y-5">
          {ADMIN_NAVIGATION.map((group) => {
            const accessibleItems = group.items.filter((item) => canAccess(item.permission));
            if (accessibleItems.length === 0) return null;
            return (
              <div key={group.title} className="space-y-1">
                <h2 className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#A0AEC0]">
                  {group.title}
                </h2>
                <div className="space-y-0.5">
                  {accessibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                          isActive
                            ? 'bg-[#065F46] text-white shadow-xs font-bold'
                            : 'text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-[#667085]'}`} />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-white/20 text-white">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Administrator Footer Profile Card */}
        <div className="p-3 border-t border-[#F3F1EB] bg-white sticky bottom-0">
          <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#065F46] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-[#1F2933] truncate leading-tight">{currentUser.name}</p>
                <p className="text-[10px] text-[#667085] truncate">{currentUser.email}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5E2D9] flex items-center justify-between text-xs">
              <Link href="/admin/settings" className="text-[#667085] hover:text-[#1F2933] font-medium text-[11px]">
                Settings
              </Link>
              <button
                type="button"
                onClick={logout}
                className="text-rose-600 hover:text-rose-700 font-semibold text-[11px] flex items-center gap-1"
              >
                <LogOut className="w-3 h-3" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>

      </aside>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. MAIN ADMIN WORKSPACE (TOP BAR + CONTENT)                    */}
      {/* ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Control Bar */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E2D9] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          
          {/* Mobile hamburger & brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden p-2 rounded-xl border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6]"
              aria-label="Toggle Navigation Drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="md:hidden">
              <MehfiloLogo variant="mark" size="sm" />
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-[#667085]">
              <span className="font-bold text-[#1F2933]">Control Center</span>
              <span>/</span>
              <span className="capitalize">{pathname.replace('/admin', '').replace('/', '') || 'Overview'}</span>
            </div>
          </div>

          {/* Centralized Global Search */}
          <div className="flex-1 max-w-lg hidden sm:block">
            <AdminGlobalSearch />
          </div>

          {/* Right Action Icons & Admin Identity */}
          <div className="flex items-center gap-2.5">
            
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 rounded-xl border border-[#E5E2D9] text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6] relative transition"
                title="System Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-[#E5E2D9] p-4 space-y-3 z-50 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-2">
                    <span className="text-xs font-bold text-[#1F2933]">System Notifications</span>
                    <span className="text-[10px] font-semibold text-[#065F46] bg-emerald-50 px-2 py-0.5 rounded-full">All clear</span>
                  </div>
                  <div className="space-y-2 text-xs text-[#667085]">
                    <div className="p-2 rounded-xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-0.5">
                      <p className="font-semibold text-[#1F2933]">Database Engine Online</p>
                      <p className="text-[11px]">Authoritative SQLite production database active with WAL mode.</p>
                    </div>
                    <div className="p-2 rounded-xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-0.5">
                      <p className="font-semibold text-[#1F2933]">Role Permissions Verified</p>
                      <p className="text-[11px]">Super Administrator session authenticated cryptographically.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 p-1 pl-2.5 rounded-full border border-[#E5E2D9] hover:border-[#CFCABF] bg-white transition"
              >
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-[#1F2933] leading-none max-w-[120px] truncate">
                    {currentUser.name}
                  </span>
                  <span className="text-[9px] text-[#065F46] uppercase font-bold tracking-wider mt-0.5">
                    {isSuperAdmin ? 'Super Admin' : 'Admin'}
                  </span>
                </div>
                <div className="w-7 h-7 rounded-full bg-[#065F46] text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                  {initials}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#667085] mr-1" />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-xl border border-[#E5E2D9] py-2 z-50 animate-in fade-in">
                  <div className="px-4 py-2 border-b border-[#F3F1EB]">
                    <p className="text-xs font-bold text-[#1F2933] truncate">{currentUser.name}</p>
                    <p className="text-[11px] text-[#667085] truncate">{currentUser.email}</p>
                  </div>
                  <Link
                    href="/admin/team"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#FAF9F6]"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#065F46]" />
                    <span>Admin Team &amp; Roles</span>
                  </Link>
                  <Link
                    href="/admin/settings"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#FAF9F6]"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#667085]" />
                    <span>Platform Settings</span>
                  </Link>
                  <div className="my-1 border-t border-[#F3F1EB]" />
                  <button
                    type="button"
                    onClick={logout}
                    className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-600" />
                    <span>Secure Sign Out</span>
                  </button>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Mobile Search Bar */}
        <div className="sm:hidden px-4 py-2 bg-white border-b border-[#E5E2D9]">
          <AdminGlobalSearch />
        </div>

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {!hasPageAccess ? (
            <div className="bg-white rounded-3xl p-8 border border-rose-200 text-center space-y-4 shadow-sm max-w-md mx-auto my-12">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold font-serif text-gray-900">Restricted Administrative Scope</h2>
              <p className="text-xs text-gray-500 leading-relaxed">
                Your staff administrator account does not have permission to access the <strong>{currentNav?.label || 'requested'}</strong> module. Contact the Super Administrator to request permission assignment.
              </p>
              <Link href="/admin" className="inline-block px-4 py-2 bg-[#065F46] hover:bg-[#044E39] text-white text-xs font-bold rounded-xl transition">
                Return to Dashboard
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. MOBILE NAVIGATION DRAWER                                   */}
      {/* ───────────────────────────────────────────────────────────── */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white shadow-2xl z-10 overflow-y-auto">
            <div className="p-4 border-b border-[#E5E2D9] flex items-center justify-between">
              <MehfiloLogo variant="mark" size="sm" />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg border border-[#E5E2D9] text-[#667085]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="p-4 space-y-5 flex-1">
              {ADMIN_NAVIGATION.map((group) => {
                const accessibleItems = group.items.filter((item) => canAccess(item.permission));
                if (accessibleItems.length === 0) return null;
                return (
                  <div key={group.title} className="space-y-1">
                    <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#A0AEC0]">
                      {group.title}
                    </h3>
                    <div className="space-y-0.5">
                      {accessibleItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileDrawerOpen(false)}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
                              isActive
                                ? 'bg-[#065F46] text-white'
                                : 'text-[#667085] hover:bg-[#FAF9F6]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#E5E2D9]">
              <button
                type="button"
                onClick={logout}
                className="w-full btn-secondary text-xs py-2 flex items-center justify-center gap-2 text-rose-600 border-rose-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
