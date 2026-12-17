'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import MehfiloLogo from '@/components/MehfiloLogo';
import {
  Menu,
  X,
  ChevronDown,
  User,
  Sparkles,
  ShieldCheck,
  Globe,
  Compass,
  Briefcase,
  Mail,
  LogOut,
  LayoutDashboard,
  CalendarCheck,
  FileText,
  Store,
  ArrowRight,
} from 'lucide-react';

export default function Navbar() {
  const { language, setLanguage, currentUser, logout, isLoadingAuth } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const pathname = usePathname();
  const accountRef = useRef<HTMLDivElement>(null);

  const isUrdu = language === 'ur';

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [pathname]);

  // Primary navigation links according to Phase 10
  const navLinks = [
    {
      href: '/marketplace',
      label: isUrdu ? 'مارکیٹ پلیس' : 'Explore',
      icon: Compass,
    },
    {
      href: '/services',
      label: isUrdu ? 'خدمات' : 'Services',
      icon: Briefcase,
    },
    {
      href: '/planner',
      label: isUrdu ? 'ایونٹ پلانر' : 'AI Planner',
      badge: 'AI',
      icon: Sparkles,
    },
    {
      href: '/contact',
      label: isUrdu ? 'رابطہ کریں' : 'Contact',
      icon: Mail,
    },
  ];

  const roleStyles = {
    super_admin: {
      ring: '#065F46',
      pill: 'bg-emerald-100 text-emerald-800',
      avatar: 'from-emerald-700 to-teal-900',
    },
    admin: {
      ring: '#7C3AED',
      pill: 'bg-purple-100 text-purple-800',
      avatar: 'from-purple-600 to-indigo-700',
    },
    vendor: {
      ring: '#B45309',
      pill: 'bg-amber-100 text-amber-800',
      avatar: 'from-amber-600 to-amber-800',
    },
    customer: {
      ring: '#065F46',
      pill: 'bg-emerald-100 text-emerald-800',
      avatar: 'from-[#065F46] to-[#044E39]',
    },
  }[currentUser?.role ?? 'customer'];

  const initials = currentUser?.name
    ? currentUser.name
        .trim()
        .split(' ')
        .map((w) => w[0])
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'M';

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E5E2D9] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18">
          
          {/* Brand Logo */}
          <Link href="/" className="flex items-center group" aria-label="Mehfilo Home">
            <MehfiloLogo variant="mark" size="md" />
          </Link>

          {/* Desktop Center Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-[#F3F1EB]/80 p-1 rounded-full border border-[#E5E2D9]">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-white text-[#1F2933] shadow-xs'
                      : 'text-[#667085] hover:text-[#1F2933] hover:bg-white/50'
                  }`}
                >
                  <span>{link.label}</span>
                  {link.badge && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase bg-[#065F46] text-white">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right Action Navigation */}
          <div className="flex items-center gap-2">
            
            {/* Language Switcher */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
              className="text-xs font-semibold text-[#1F2933] hover:text-[#065F46] px-2.5 py-1.5 rounded-full hover:bg-[#F3F1EB] transition hidden sm:flex items-center gap-1 border border-transparent hover:border-[#E5E2D9]"
              title="Toggle English / اردو"
            >
              <Globe className="w-3.5 h-3.5 text-[#667085]" />
              <span>{language === 'en' ? 'اردو' : 'English'}</span>
            </button>

            {/* Public State vs Authenticated State */}
            {!isLoadingAuth && !currentUser ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/signup?role=vendor"
                  className="text-xs font-semibold text-[#667085] hover:text-[#1F2933] px-3 py-1.5 rounded-full hover:bg-[#F3F1EB] transition hidden lg:inline-flex items-center gap-1"
                >
                  <Store className="w-3.5 h-3.5 text-[#065F46]" />
                  <span>Become a Vendor</span>
                </Link>
                <Link
                  href="/login"
                  className="px-3.5 py-1.5 text-xs font-bold text-[#1F2933] hover:text-[#065F46] rounded-full hover:bg-[#F3F1EB] transition"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="btn-primary px-4 py-1.5 text-xs font-bold rounded-full shadow-xs transition"
                >
                  Sign Up
                </Link>
              </div>
            ) : !isLoadingAuth && currentUser ? (
              <div className="relative hidden sm:block" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                  style={{ borderColor: accountMenuOpen ? roleStyles.ring : undefined }}
                  className="flex items-center gap-2 p-1 pl-3 rounded-full border border-[#E5E2D9] hover:border-[#CFCABF] hover:shadow-xs bg-white transition-all group"
                  aria-label="Account Menu"
                  aria-expanded={accountMenuOpen}
                >
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-bold text-[#1F2933] leading-none max-w-[110px] truncate">
                      {currentUser.name}
                    </span>
                    <span className="text-[9px] text-[#667085] capitalize mt-0.5 font-medium">
                      {currentUser.role === 'admin' ? 'Administrator' : currentUser.role === 'vendor' ? 'Vendor' : 'Customer'}
                    </span>
                  </div>
                  <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${roleStyles.avatar} text-white flex items-center justify-center font-bold text-xs shadow-xs`}>
                    {initials}
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#667085] mr-1 transition-transform duration-200 ${accountMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu Panel */}
                {accountMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-xl border border-[#E5E2D9] overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                    
                    {/* User Header Details */}
                    <div className={`bg-gradient-to-br ${roleStyles.avatar} px-4 py-4 text-white`}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm text-white flex items-center justify-center font-bold text-sm shadow-inner">
                          {initials}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm truncate leading-snug">{currentUser.name}</p>
                          <p className="text-white/80 text-[11px] truncate">{currentUser.email}</p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-white/20 text-white border border-white/30">
                          {currentUser.role}
                        </span>
                      </div>
                    </div>

                    {/* Navigation Links */}
                    <div className="py-2">
                      {currentUser.role === 'admin' ? (
                        <>
                          <Link
                            href="/admin"
                            onClick={() => setAccountMenuOpen(false)}
                            className="group flex items-center gap-3 px-4 py-2 text-xs font-semibold text-purple-900 hover:bg-purple-50 transition-colors"
                          >
                            <span className="w-7 h-7 rounded-lg flex items-center justify-center bg-purple-100 border border-purple-200">
                              <ShieldCheck className="w-3.5 h-3.5 text-purple-700" />
                            </span>
                            <span className="flex-1">Admin Dashboard</span>
                            <ArrowRight className="w-3.5 h-3.5 text-purple-400 group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                          <Link
                            href="/dashboard"
                            onClick={() => setAccountMenuOpen(false)}
                            className="group flex items-center gap-3 px-4 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#FAF9F6] transition-colors"
                          >
                            <span className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#F3F1EB] border border-[#E5E2D9]">
                              <LayoutDashboard className="w-3.5 h-3.5 text-[#065F46]" />
                            </span>
                            <span className="flex-1">Marketplace Dashboard</span>
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link
                            href="/dashboard"
                            onClick={() => setAccountMenuOpen(false)}
                            className="group flex items-center gap-3 px-4 py-2 text-xs font-semibold text-[#1F2933] hover:bg-[#FAF9F6] transition-colors"
                          >
                            <span className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#F3F1EB] border border-[#E5E2D9]">
                              <LayoutDashboard className="w-3.5 h-3.5 text-[#065F46]" />
                            </span>
                            <span className="flex-1">My Dashboard</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#667085] group-hover:translate-x-0.5 transition-transform" />
                          </Link>
                          <Link
                            href="/dashboard/bookings"
                            onClick={() => setAccountMenuOpen(false)}
                            className="group flex items-center gap-3 px-4 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#FAF9F6] transition-colors"
                          >
                            <span className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#F3F1EB] border border-[#E5E2D9]">
                              <CalendarCheck className="w-3.5 h-3.5 text-[#667085]" />
                            </span>
                            <span className="flex-1">My Bookings &amp; Orders</span>
                          </Link>
                          <Link
                            href="/dashboard/invoices"
                            onClick={() => setAccountMenuOpen(false)}
                            className="group flex items-center gap-3 px-4 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#FAF9F6] transition-colors"
                          >
                            <span className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#F3F1EB] border border-[#E5E2D9]">
                              <FileText className="w-3.5 h-3.5 text-[#667085]" />
                            </span>
                            <span className="flex-1">Invoices &amp; Receipts</span>
                          </Link>
                        </>
                      )}

                      <Link
                        href="/account/settings"
                        onClick={() => setAccountMenuOpen(false)}
                        className="group flex items-center gap-3 px-4 py-2 text-xs font-medium text-[#1F2933] hover:bg-[#FAF9F6] transition-colors"
                      >
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#F3F1EB] border border-[#E5E2D9]">
                          <User className="w-3.5 h-3.5 text-[#667085]" />
                        </span>
                        <span className="flex-1">Account Settings</span>
                      </Link>
                    </div>

                    {/* Logout Button */}
                    <div className="border-t border-[#F3F1EB] py-1.5">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full group flex items-center gap-3 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors text-left"
                      >
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center bg-rose-100 border border-rose-200">
                          <LogOut className="w-3.5 h-3.5 text-rose-600" />
                        </span>
                        <span className="flex-1">Log Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* Mobile Hamburger Trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-[#1F2933] hover:bg-[#F3F1EB] rounded-xl border border-[#E5E2D9] md:hidden transition"
              aria-label="Toggle Mobile Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-[#E5E2D9] px-4 pt-3 pb-6 space-y-4">
          
          {/* User Status Card */}
          {currentUser ? (
            <div className={`bg-gradient-to-br ${roleStyles.avatar} rounded-2xl p-4 flex items-center gap-3 text-white`}>
              <div className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center font-bold text-sm shadow-inner">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{currentUser.name}</p>
                <p className="text-white/80 text-[11px] truncate">{currentUser.email}</p>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-white/20 text-white border border-white/30">
                {currentUser.role}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-xl border border-[#E5E2D9] text-[#1F2933] font-bold text-center text-xs hover:bg-[#FAF9F6] transition"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 rounded-xl btn-primary text-center text-xs font-bold transition shadow-xs"
              >
                Sign Up
              </Link>
            </div>
          )}

          {/* Navigation Items */}
          <div className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between p-3 rounded-xl text-sm font-semibold transition ${
                    isActive ? 'bg-[#065F46]/10 text-[#065F46]' : 'text-[#1F2933] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <link.icon className={`w-4 h-4 ${isActive ? 'text-[#065F46]' : 'text-[#667085]'}`} />
                    <span>{link.label}</span>
                  </div>
                  {link.badge && (
                    <span className="text-[10px] bg-[#065F46] text-white font-bold px-2 py-0.5 rounded-full">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {currentUser && (
              <>
                <Link
                  href={currentUser.role === 'admin' ? '/admin' : '/dashboard'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 p-3 rounded-xl text-sm font-semibold text-[#1F2933] hover:bg-[#FAF9F6] transition"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#065F46]" />
                  <span>{currentUser.role === 'admin' ? 'Admin Dashboard' : 'My Dashboard'}</span>
                </Link>
                <Link
                  href="/account/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 p-3 rounded-xl text-sm font-semibold text-[#1F2933] hover:bg-[#FAF9F6] transition"
                >
                  <User className="w-4 h-4 text-[#667085]" />
                  <span>Account Settings</span>
                </Link>
              </>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-[#F3F1EB] flex items-center justify-between gap-2">
            <button
              onClick={() => setLanguage(language === 'en' ? 'ur' : 'en')}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6] transition flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 text-[#667085]" />
              <span>{language === 'en' ? 'اردو' : 'English'}</span>
            </button>

            {currentUser ? (
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl hover:bg-rose-100 transition flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            ) : (
              <Link
                href="/signup?role=vendor"
                onClick={() => setMobileMenuOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-[#065F46] hover:bg-emerald-50 rounded-xl border border-emerald-200 transition flex items-center gap-1"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Vendor Signup</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
