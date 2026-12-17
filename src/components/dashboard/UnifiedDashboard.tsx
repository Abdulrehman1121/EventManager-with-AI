'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { formatPKR, buildWhatsAppLink } from '@/lib/format';
import AnimatedCounter from '@/components/AnimatedCounter';
import { SERVICE_CATEGORIES, PAKISTANI_CITIES } from '@/lib/data';
import { ServiceType, PricingType } from '@/types';
import {
  Calendar,
  Users,
  CheckSquare,
  MessageCircle,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  ArrowRight,
  AlertCircle,
  Sparkles,
  Phone,
  Check,
  X,
  FileText,
  DollarSign,
  ShieldCheck,
  Building,
  Coins,
  Layers,
  ShoppingBag,
  Repeat,
  Store,
  Tag,
  Package,
  TrendingUp,
  XCircle,
  Truck,
  Download,
  Printer,
  ChevronRight,
  ExternalLink,
  Edit2,
  CreditCard,
} from 'lucide-react';

export default function UnifiedDashboard({
  initialMode,
  initialTab,
  hideTabs = false,
}: {
  initialMode?: 'buyer' | 'vendor';
  initialTab?: string;
  hideTabs?: boolean;
} = {}) {
  const {
    currentUser,
    setCurrentUser,
    items,
    addItem,
    updateItem,
    deleteItem,
    bookings,
    updateBookingStatus,
    respondQuotation,
    acceptQuotation,
    declineBooking,
    completeBooking,
    purchases,
    rentals,
    invoices,
    refreshOrders,
    refreshInvoices,
    generateBookingInvoice,
    recordPayment,
    verifyPayment,
    guests,
    addGuest,
    updateGuestRSVP,
    removeGuest,
    checklist,
    addChecklistTask,
    toggleChecklistTask,
    projects,
    addProject,
    activeProjectId,
    setActiveProjectId,
  } = useApp();

  const searchParams = useSearchParams();
  const router = useRouter();

  // Mode: 'buyer' or 'vendor'
  const modeParam = initialMode || (searchParams.get('mode') as 'buyer' | 'vendor' | null);
  const tabParam = initialTab || searchParams.get('tab');
  const [mode, setMode] = useState<'buyer' | 'vendor'>(modeParam === 'vendor' ? 'vendor' : 'buyer');

  // Buyer active tab
  const [buyerTab, setBuyerTab] = useState<'overview' | 'bookings' | 'purchases' | 'rentals' | 'invoices' | 'budget' | 'guests' | 'checklist'>((tabParam as any) || 'overview');

  // Vendor active tab
  const [vendorTab, setVendorTab] = useState<'overview' | 'inquiries' | 'listings' | 'rentals' | 'sales' | 'financials' | 'add-item'>((tabParam as any) || 'overview');

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
    } else if (modeParam === 'vendor' || modeParam === 'buyer') {
      setMode(modeParam);
    }
  }, [initialMode, modeParam]);

  useEffect(() => {
    if (initialTab) {
      if (mode === 'buyer') setBuyerTab(initialTab as any);
      else setVendorTab(initialTab as any);
    } else if (tabParam) {
      if (mode === 'buyer') setBuyerTab(tabParam as any);
      else setVendorTab(tabParam as any);
    }
  }, [initialTab, tabParam, mode]);

  const handleModeSwitch = (newMode: 'buyer' | 'vendor') => {
    setMode(newMode);
    if (newMode === 'vendor') {
      router.push('/dashboard/vendor/overview');
    } else {
      router.push('/dashboard/overview');
    }
  };

  // Feedback notifications
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Payment proof & verification modal state
  const [paymentModal, setPaymentModal] = useState<{
    orderType: 'booking' | 'purchase' | 'rental';
    orderId: string;
    itemTitle: string;
    totalAmount: number;
    balanceDue: number;
    advanceRequired?: number;
    isVendor?: boolean;
  } | null>(null);
  const [payAmountInput, setPayAmountInput] = useState<number>(0);
  const [payMethodInput, setPayMethodInput] = useState<string>('JazzCash');
  const [payRefInput, setPayRefInput] = useState<string>('');
  const [paySubmitting, setPaySubmitting] = useState<boolean>(false);

  const handleExecutePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModal) return;
    setPaySubmitting(true);
    try {
      if (paymentModal.isVendor) {
        await recordPayment({
          orderType: paymentModal.orderType,
          orderId: paymentModal.orderId,
          amount: payAmountInput,
          paymentMethod: payMethodInput,
          transactionReference: payRefInput || `VERIFIED-MERCHANT-${Date.now().toString().slice(-5)}`,
          autoVerify: true,
        });
        setActionSuccess(`Payment of ${formatPKR(payAmountInput)} verified and credited!`);
      } else {
        await recordPayment({
          orderType: paymentModal.orderType,
          orderId: paymentModal.orderId,
          amount: payAmountInput,
          paymentMethod: payMethodInput,
          transactionReference: payRefInput || `REF-${Date.now().toString().slice(-7)}`,
          autoVerify: false,
        });
        setActionSuccess(`Payment proof of ${formatPKR(payAmountInput)} submitted for merchant verification.`);
      }
      setPaymentModal(null);
    } catch (err: any) {
      alert(err.message || 'Payment submission failed');
    } finally {
      setPaySubmitting(false);
    }
  };

  // ──────────────────────────────────────────
  // VENDOR ONBOARDING STATE
  // ──────────────────────────────────────────
  const [vendorRegistering, setVendorRegistering] = useState(false);
  const [vBusinessName, setVBusinessName] = useState('');
  const [vCategory, setVCategory] = useState<ServiceType>('catering');
  const [vCity, setVCity] = useState(currentUser?.city || 'Lahore');
  const [vAreas, setVAreas] = useState('');
  const [vPhone, setVPhone] = useState(currentUser?.phone || '');
  const [vWhatsapp, setVWhatsapp] = useState('');
  const [vAddress, setVAddress] = useState('');
  const [vCnic, setVCnic] = useState('');
  const [vNtn, setVNtn] = useState('');
  const [vBankTitle, setVBankTitle] = useState('');
  const [vBankName, setVBankName] = useState('Meezan Bank Ltd');
  const [vIban, setVIban] = useState('');
  const [vBio, setVBio] = useState('');
  const [vError, setVError] = useState<string | null>(null);

  const handleVendorRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setVError(null);
    setVendorRegistering(true);

    try {
      const res = await fetch('/api/vendor/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: vBusinessName,
          category: vCategory,
          city: vCity,
          areas: vAreas,
          phone: vPhone,
          whatsapp: vWhatsapp,
          businessAddress: vAddress,
          cnicNumber: vCnic,
          ntnNumber: vNtn,
          bankTitle: vBankTitle,
          bankName: vBankName,
          iban: vIban,
          bio: vBio,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to complete registration');
      }

      setCurrentUser(data.user);
      setActionSuccess('Vendor profile created successfully! Welcome to your Seller Workspace.');
    } catch (err: any) {
      setVError(err.message || 'Registration failed');
    } finally {
      setVendorRegistering(false);
    }
  };

  // ──────────────────────────────────────────
  // VENDOR QUOTATION & LISTING STATE
  // ──────────────────────────────────────────
  const [quotationBookingId, setQuotationBookingId] = useState<string | null>(null);
  const [quotationAmount, setQuotationAmount] = useState<number>(50000);
  const [quotationNotes, setQuotationNotes] = useState<string>('Available on your requested date! Includes full setup and staff.');
  const [declineBookingId, setDeclineBookingId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState<string>('Fully booked on this requested date.');

  // Add Item state for Vendor
  const [newListingTitle, setNewListingTitle] = useState('');
  const [newListingCategory, setNewListingCategory] = useState<ServiceType>('venue');
  const [newListingPricingType, setNewListingPricingType] = useState<PricingType>('book');
  const [newListingPrice, setNewListingPrice] = useState(75000);
  const [newListingUnit, setNewListingUnit] = useState('per day');
  const [newListingCity, setNewListingCity] = useState(currentUser?.city || 'Karachi');
  const [newListingArea, setNewListingArea] = useState('DHA Phase 5');
  const [newListingDesc, setNewListingDesc] = useState('');
  const [newListingFeatures, setNewListingFeatures] = useState('Standby Generator, Valet Parking, Dedicated Staff');
  const [newListingImage, setNewListingImage] = useState('https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80');

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListingTitle.trim()) return;

    await addItem({
      vendorId: currentUser?.vendorId || 'v1',
      vendorName: currentUser?.name || 'My Vendor Business',
      vendorRating: 5.0,
      vendorWhatsapp: currentUser?.phone || '923001234567',
      vendorVerified: true,
      title: newListingTitle,
      category: newListingCategory,
      pricingType: newListingPricingType,
      price: Number(newListingPrice),
      priceUnit: newListingUnit,
      city: newListingCity,
      area: newListingArea,
      description: newListingDesc,
      features: newListingFeatures.split(',').map((f) => f.trim()),
      images: [newListingImage],
      tags: [newListingCategory, newListingCity.toLowerCase()],
      eventCategories: ['wedding', 'birthday', 'corporate'],
    });

    setNewListingTitle('');
    setNewListingDesc('');
    setActionSuccess('Listing published successfully to the Mehfilo marketplace!');
    setVendorTab('listings');
  };

  // ──────────────────────────────────────────
  // BUYER DATA & PROJECT STATE
  // ──────────────────────────────────────────
  const [showAddGuest, setShowAddGuest] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestRelation, setGuestRelation] = useState('Family');
  const [guestPax, setGuestPax] = useState(2);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState('Venue');
  const [taskDueDate, setTaskDueDate] = useState('2026-11-10');

  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventCategory, setNewEventCategory] = useState('wedding');
  const [newEventCity, setNewEventCity] = useState('Lahore');
  const [newEventDate, setNewEventDate] = useState('2026-12-15');
  const [newEventBudget, setNewEventBudget] = useState(2500000);
  const [newEventPax, setNewEventPax] = useState(400);

  const activeProject = projects.find((p) => p.id === activeProjectId) || projects[0];

  // Calculated buyer metrics
  const myBookings = bookings.filter((b) => b.customerId === currentUser?.id || currentUser?.role === 'customer');
  const myPurchases = purchases.filter((p) => p.customerId === currentUser?.id || currentUser?.role === 'customer');
  const myRentals = rentals.filter((r) => r.customerId === currentUser?.id || currentUser?.role === 'customer');
  const myInvoices = invoices.filter((i) => i.customerId === currentUser?.id || currentUser?.role === 'customer');

  // Calculated vendor metrics
  const vendorBookings = bookings.filter((b) => b.vendorId === currentUser?.vendorId);
  const vendorPurchases = purchases.filter((p) => p.vendorId === currentUser?.vendorId);
  const vendorRentals = rentals.filter((r) => r.vendorId === currentUser?.vendorId);
  const vendorListings = items.filter((item) => item.vendorId === currentUser?.vendorId);
  const vendorInvoices = invoices.filter((i) => i.vendorId === currentUser?.vendorId);

  const vendorGrossSales = [
    ...vendorBookings.map((b) => b.paidAmount || 0),
    ...vendorPurchases.filter((p) => p.paymentStatus === 'paid').map((p) => p.totalPrice),
    ...vendorRentals.filter((r) => r.paymentStatus === 'paid').map((r) => r.totalAmount),
  ].reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">

        {/* Global Action Banner */}
        {actionSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button onClick={() => setActionSuccess(null)} className="text-emerald-700 hover:text-emerald-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            MODE A: BUYER DASHBOARD
            ══════════════════════════════════════════════════════════ */}
        {mode === 'buyer' && (
          <div className="space-y-6">
            
            {/* Navigation Tabs (Shown when standalone, hidden when inside sidebar layout) */}
            {!hideTabs && (
              <div className="bg-white rounded-2xl p-2 border border-[#E5E2D9] shadow-xs flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                {[
                  { id: 'overview', label: 'Overview', icon: Layers },
                  { id: 'bookings', label: `My Bookings (${myBookings.length})`, icon: Calendar },
                  { id: 'purchases', label: `My Purchases (${myPurchases.length})`, icon: ShoppingBag },
                  { id: 'rentals', label: `My Rentals (${myRentals.length})`, icon: Repeat },
                  { id: 'invoices', label: `Invoices (${myInvoices.length})`, icon: FileText },
                  { id: 'budget', label: 'Budget Planner', icon: DollarSign },
                  { id: 'guests', label: `Guest List (${guests.length})`, icon: Users },
                  { id: 'checklist', label: `Checklist (${checklist.length})`, icon: CheckSquare },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = buyerTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setBuyerTab(tab.id as any)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                        isActive
                          ? 'bg-[#065F46] text-white shadow-xs'
                          : 'text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB: BUYER OVERVIEW */}
            {buyerTab === 'overview' && (
              <div className="space-y-6">
                {/* 4 Metric Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                      Active Bookings
                    </span>
                    <div className="text-2xl font-bold font-serif text-[#1F2933]">
                      <AnimatedCounter value={myBookings.filter((b) => b.status === 'confirmed').length} />
                    </div>
                    <span className="text-[11px] text-[#065F46] font-semibold">
                      {myBookings.length} total event requests
                    </span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                      Product Purchases
                    </span>
                    <div className="text-2xl font-bold font-serif text-[#1F2933]">
                      <AnimatedCounter value={myPurchases.length} />
                    </div>
                    <span className="text-[11px] text-emerald-700 font-semibold">
                      {myPurchases.filter((p) => p.orderStatus === 'processing' || p.orderStatus === 'shipped').length} active shipments
                    </span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                      Active Rentals
                    </span>
                    <div className="text-2xl font-bold font-serif text-[#1F2933]">
                      <AnimatedCounter value={myRentals.length} />
                    </div>
                    <span className="text-[11px] text-blue-700 font-semibold">
                      Sound, Shamiana &amp; Lighting
                    </span>
                  </div>

                  <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                      Official Invoices
                    </span>
                    <div className="text-2xl font-bold font-serif text-[#1F2933]">
                      <AnimatedCounter value={myInvoices.length} />
                    </div>
                    <span className="text-[11px] text-[#667085] font-semibold">
                      Downloadable PDF &amp; Print
                    </span>
                  </div>
                </div>

                {/* Upcoming Event Hero */}
                {activeProject && (
                  <div className="bg-gradient-to-r from-[#065F46] to-[#044E39] rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#fbbf24] block">
                        Featured Upcoming Celebration
                      </span>
                      <h2 className="text-xl sm:text-2xl font-bold font-serif">{activeProject.title}</h2>
                      <div className="text-xs text-emerald-100 flex flex-wrap gap-4">
                        <span>📅 {activeProject.eventDate}</span>
                        <span>📍 {activeProject.city}</span>
                        <span>👥 {activeProject.guestCount} Guests</span>
                        <span>💰 Budget: {formatPKR(activeProject.totalBudget)}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setBuyerTab('budget')}
                        className="bg-white text-[#065F46] font-bold text-xs px-4 py-2.5 rounded-xl hover:bg-emerald-50 transition shadow-xs"
                      >
                        Manage Budget
                      </button>
                      <button
                        onClick={() => setBuyerTab('guests')}
                        className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition border border-white/20"
                      >
                        Guest RSVPs
                      </button>
                    </div>
                  </div>
                )}

                {/* Clean production welcome state when user has no active bookings/purchases/rentals */}
                {myBookings.length === 0 && myPurchases.length === 0 && myRentals.length === 0 && (
                  <div className="bg-gradient-to-br from-[#065F46]/5 to-[#044E39]/10 rounded-3xl p-6 sm:p-8 border border-[#065F46]/20 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-2 text-center md:text-left">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#065F46]/10 text-[#065F46] text-xs font-bold">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Welcome to Mehfilo</span>
                      </div>
                      <h3 className="text-xl font-bold font-serif text-[#1F2933]">Your events start here.</h3>
                      <p className="text-xs text-[#667085] max-w-xl">
                        Plan your upcoming shadi, walima, birthday, or corporate banquet with AI-assisted budgeting, or explore vetted marquees, catering daigs, and decor across Pakistan.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3 shrink-0">
                      <Link href="/planner" className="bg-[#065F46] hover:bg-[#044E39] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-xs flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Plan with AI</span>
                      </Link>
                      <Link href="/marketplace" className="bg-white hover:bg-[#FAF9F6] text-[#1F2933] border border-[#E5E2D9] text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-xs flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5" />
                        <span>Browse Marketplace</span>
                      </Link>
                    </div>
                  </div>
                )}

                {/* Recent Bookings & Purchases Split */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Recent Bookings */}
                  <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-[#1F2933] flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#065F46]" />
                        <span>Recent Service Bookings</span>
                      </h3>
                      <button onClick={() => setBuyerTab('bookings')} className="text-xs font-bold text-[#065F46] hover:underline">
                        View All
                      </button>
                    </div>

                    <div className="space-y-3">
                      {myBookings.length === 0 ? (
                        <div className="py-8 px-4 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-2">
                          <Calendar className="w-8 h-8 text-[#A0AEC0] mx-auto stroke-1" />
                          <p className="text-xs font-semibold text-[#1F2933]">No event bookings yet</p>
                          <p className="text-[11px] text-[#667085]">Reserve venues, catering menus, photography &amp; decor across Pakistan</p>
                          <Link href="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#065F46] hover:underline pt-1">
                            Explore Marketplace <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      ) : (
                        myBookings.slice(0, 3).map((b) => (
                          <div key={b.id} className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] flex items-center justify-between text-xs">
                            <div>
                              <span className="font-bold text-[#1F2933] block">{b.itemTitle}</span>
                              <span className="text-[11px] text-[#667085]">
                                {b.eventDate} • {formatPKR(b.quotationAmount || b.totalAmount)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-white border border-[#E5E2D9]">
                                {b.status.replace('_', ' ')}
                              </span>
                              <button
                                onClick={async () => {
                                  const res = await generateBookingInvoice(b.id);
                                  if (res?.invoiceId) router.push(`/invoices/${res.invoiceId}`);
                                }}
                                className="p-1.5 rounded-lg bg-[#065F46] text-white hover:bg-[#044E39]"
                                title="View Invoice"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Recent Purchases & Rentals */}
                  <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-[#1F2933] flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4 text-[#065F46]" />
                        <span>Recent Marketplace Purchases</span>
                      </h3>
                      <button onClick={() => setBuyerTab('purchases')} className="text-xs font-bold text-[#065F46] hover:underline">
                        View All
                      </button>
                    </div>

                    <div className="space-y-3">
                      {myPurchases.length === 0 ? (
                        <div className="py-8 px-4 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-2">
                          <ShoppingBag className="w-8 h-8 text-[#A0AEC0] mx-auto stroke-1" />
                          <p className="text-xs font-semibold text-[#1F2933]">No purchases yet</p>
                          <p className="text-[11px] text-[#667085]">Shop bridal couture, wedding favors, and custom invitation cards</p>
                          <Link href="/marketplace?category=dress" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#065F46] hover:underline pt-1">
                            Browse Products <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      ) : (
                        myPurchases.slice(0, 3).map((p) => (
                          <div key={p.id} className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] flex items-center justify-between text-xs">
                            <div>
                              <span className="font-bold text-[#1F2933] block">{p.itemTitle}</span>
                              <span className="text-[11px] text-[#667085]">
                                {p.createdAt} • Qty {p.quantity} • {formatPKR(p.totalPrice)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-emerald-100 text-emerald-800">
                                {p.orderStatus}
                              </span>
                              {p.invoiceId && (
                                <Link
                                  href={`/invoices/${p.invoiceId}`}
                                  className="p-1.5 rounded-lg bg-[#065F46] text-white hover:bg-[#044E39]"
                                  title="View Invoice"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                </Link>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: MY BOOKINGS */}
            {buyerTab === 'bookings' && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold font-serif text-[#1F2933]">My Event Bookings</h2>
                    <p className="text-xs text-[#667085]">
                      Track venue reservations, catering daigs, stage decor, and photography quotes
                    </p>
                  </div>
                  <Link href="/marketplace" className="btn-primary text-xs px-4 py-2 rounded-xl flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Browse More Services</span>
                  </Link>
                </div>

                <div className="space-y-4">
                  {myBookings.length === 0 ? (
                    <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                      <Calendar className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                      <h3 className="text-base font-bold text-[#1F2933]">No bookings placed yet</h3>
                      <p className="text-xs text-[#667085] max-w-md mx-auto">
                        Inquire with verified Pakistani marquees, banquet halls, caterers, and decorators. Request custom quotes and track approvals directly here.
                      </p>
                      <Link href="/marketplace" className="inline-flex items-center gap-2 btn-primary text-xs px-5 py-2.5 rounded-xl mt-2">
                        <Store className="w-4 h-4" />
                        <span>Browse Services on Marketplace</span>
                      </Link>
                    </div>
                  ) : (
                    myBookings.map((b) => {
                    const totalCost = b.quotationAmount || b.totalAmount;
                    const balance = Math.max(0, totalCost - b.paidAmount);
                    return (
                      <div key={b.id} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-3">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                              Booking Ref: {b.id.toUpperCase()} • {b.category.toUpperCase()}
                            </span>
                            <h3 className="text-base font-bold text-[#1F2933]">{b.itemTitle}</h3>
                            <span className="text-xs text-[#667085]">
                              Event Date: <strong>{b.eventDate}</strong> • Guests: {b.guestsCount || 100} pax
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold px-3 py-1 rounded-full uppercase bg-white border border-[#E5E2D9] text-[#1F2933]">
                              Status: {b.status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>

                        {/* Quotation notes if responded */}
                        {b.quotationNotes && (
                          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                            <span className="font-bold block">Vendor Note / Custom Quote:</span>
                            <p>{b.quotationNotes}</p>
                          </div>
                        )}

                        <div className="pt-2 border-t border-[#E5E2D9] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                          <div className="flex flex-wrap gap-4 text-[#667085]">
                            <span>Agreed Total: <strong className="text-[#1F2933]">{formatPKR(totalCost)}</strong></span>
                            <span>Advance Required (30%): <strong className="text-amber-700">{formatPKR(b.advanceRequired || Math.round(totalCost * 0.3))}</strong></span>
                            <span>Verified Paid: <strong className="text-emerald-700">{formatPKR(b.paidAmount || 0)}</strong></span>
                            <span>Outstanding: <strong className={balance > 0 ? 'text-rose-700 font-bold' : 'text-[#667085]'}>{formatPKR(balance)}</strong></span>
                          </div>

                          <div className="flex items-center gap-2">
                            {b.status === 'vendor_responded' && (
                              <button
                                onClick={() => acceptQuotation(b.id)}
                                className="bg-[#065F46] hover:bg-[#044E39] text-white font-bold text-xs px-3.5 py-1.5 rounded-xl transition"
                              >
                                Accept Quotation
                              </button>
                            )}

                            {b.status === 'confirmed' && balance > 0 && (
                              <button
                                onClick={() => {
                                  const reqAdvance = b.advanceRequired || Math.round(totalCost * 0.3);
                                  setPaymentModal({
                                    orderType: 'booking',
                                    orderId: b.id,
                                    itemTitle: b.itemTitle,
                                    totalAmount: totalCost,
                                    balanceDue: balance,
                                    advanceRequired: reqAdvance,
                                    isVendor: false,
                                  });
                                  setPayAmountInput(b.paidAmount === 0 ? reqAdvance : balance);
                                  setPayRefInput(`JC-${Date.now().toString().slice(-6)}`);
                                }}
                                className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl transition flex items-center gap-1"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                <span>Submit Payment Proof</span>
                              </button>
                            )}

                            <button
                              onClick={async () => {
                                const res = await generateBookingInvoice(b.id);
                                if (res?.invoiceId) router.push(`/invoices/${res.invoiceId}`);
                              }}
                              className="btn-outline text-xs px-3 py-1.5 rounded-xl flex items-center gap-1"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>View Invoice</span>
                            </button>

                            <a
                              href={buildWhatsAppLink(b.customerPhone || '923001234567', `Hi! Inquiring regarding booking ${b.id}`)}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                              title="Chat on WhatsApp"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                </div>
              </div>
            )}

            {/* TAB: MY PURCHASES */}
            {buyerTab === 'purchases' && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold font-serif text-[#1F2933]">My Product Purchases</h2>
                    <p className="text-xs text-[#667085]">
                      Bridal couture, handmade invitation stationery, and wedding giveaways
                    </p>
                  </div>
                  <Link href="/marketplace?category=dress" className="btn-primary text-xs px-4 py-2 rounded-xl flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Shop Products</span>
                  </Link>
                </div>

                <div className="space-y-4">
                  {myPurchases.length === 0 ? (
                    <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                      <ShoppingBag className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                      <h3 className="text-base font-bold text-[#1F2933]">No product orders placed yet</h3>
                      <p className="text-xs text-[#667085] max-w-md mx-auto">
                        Explore bridal dresses, groom sherwanis, customized wedding stationery, and mithai boxes from trusted sellers.
                      </p>
                      <Link href="/marketplace?category=dress" className="inline-flex items-center gap-2 btn-primary text-xs px-5 py-2.5 rounded-xl mt-2">
                        <ShoppingBag className="w-4 h-4" />
                        <span>Shop Marketplace Products</span>
                      </Link>
                    </div>
                  ) : (
                    myPurchases.map((p) => (
                    <div key={p.id} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex items-center gap-3">
                          {p.itemImage && (
                            <img src={p.itemImage} alt={p.itemTitle} className="w-14 h-14 rounded-xl object-cover border border-[#E5E2D9]" />
                          )}
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                              Order #{p.orderNumber} • Seller: {p.vendorName}
                            </span>
                            <h3 className="text-base font-bold text-[#1F2933]">{p.itemTitle}</h3>
                            <span className="text-xs text-[#667085]">
                              Ordered on {p.createdAt} • Qty {p.quantity} @ {formatPKR(p.unitPrice)}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-base font-bold text-[#1F2933]">{formatPKR(p.totalPrice)}</div>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase bg-emerald-100 text-emerald-800">
                            {p.orderStatus}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#E5E2D9] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-[#667085]">
                        <div className="flex items-center gap-2">
                          <Truck className="w-3.5 h-3.5 text-[#065F46]" />
                          <span>Delivery Address: <strong className="text-[#1F2933]">{p.deliveryAddress}, {p.city}</strong></span>
                          {p.trackingNumber && (
                            <span className="ml-2 px-2 py-0.5 rounded bg-white border border-[#E5E2D9] font-mono text-[10px]">
                              Track: {p.trackingNumber}
                            </span>
                          )}
                        </div>

                        {p.invoiceId && (
                          <Link
                            href={`/invoices/${p.invoiceId}`}
                            className="btn-outline text-xs px-3 py-1 rounded-xl flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Download Invoice</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))
                )}
                </div>
              </div>
            )}

            {/* TAB: MY RENTALS */}
            {buyerTab === 'rentals' && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold font-serif text-[#1F2933]">My Active &amp; Upcoming Rentals</h2>
                    <p className="text-xs text-[#667085]">
                      Shamiana tents, concert sound line-arrays, DJ lighting, and luxury bridal jewelry
                    </p>
                  </div>
                  <Link href="/marketplace?category=sound" className="btn-primary text-xs px-4 py-2 rounded-xl flex items-center gap-1.5">
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Rent Equipment</span>
                  </Link>
                </div>

                <div className="space-y-4">
                  {myRentals.length === 0 ? (
                    <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                      <Repeat className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                      <h3 className="text-base font-bold text-[#1F2933]">No active rentals</h3>
                      <p className="text-xs text-[#667085] max-w-md mx-auto">
                        Shamiana tents, sound line-arrays, DJ lighting packages, and jewelry rentals will appear here with refundable deposit tracking.
                      </p>
                      <Link href="/marketplace?category=sound" className="inline-flex items-center gap-2 btn-primary text-xs px-5 py-2.5 rounded-xl mt-2">
                        <Repeat className="w-4 h-4" />
                        <span>Explore Sound &amp; Decor Rentals</span>
                      </Link>
                    </div>
                  ) : (
                    myRentals.map((r) => (
                    <div key={r.id} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex items-center gap-3">
                          {r.itemImage && (
                            <img src={r.itemImage} alt={r.itemTitle} className="w-14 h-14 rounded-xl object-cover border border-[#E5E2D9]" />
                          )}
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                              Rental #{r.rentalNumber} • Provider: {r.vendorName}
                            </span>
                            <h3 className="text-base font-bold text-[#1F2933]">{r.itemTitle}</h3>
                            <span className="text-xs text-[#667085]">
                              Duration: {r.startDate} to {r.endDate} ({r.durationDays} Days)
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-base font-bold text-[#1F2933]">{formatPKR(r.totalAmount)}</div>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase bg-blue-100 text-blue-800">
                            {r.rentalStatus}
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#E5E2D9] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs text-[#667085]">
                        <div className="flex flex-wrap gap-4">
                          <span>Deposit: <strong className="text-blue-700">{formatPKR(r.securityDeposit)}</strong> (Refundable)</span>
                          <span>Return Deadline: <strong className="text-[#1F2933]">{r.returnDeadline}</strong></span>
                        </div>

                        {r.invoiceId && (
                          <Link
                            href={`/invoices/${r.invoiceId}`}
                            className="btn-outline text-xs px-3 py-1 rounded-xl flex items-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Rental Receipt &amp; Deposit</span>
                          </Link>
                        )}
                      </div>
                    </div>
                  ))
                )}
                </div>
              </div>
            )}

            {/* TAB: INVOICES */}
            {buyerTab === 'invoices' && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                <div>
                  <h2 className="text-lg font-bold font-serif text-[#1F2933]">My Official Invoices</h2>
                  <p className="text-xs text-[#667085]">
                    Immutable transaction records, verified payments, and downloadable PDF invoices
                  </p>
                </div>

                {myInvoices.length === 0 ? (
                  <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                    <FileText className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                    <h3 className="text-base font-bold text-[#1F2933]">No invoices generated yet</h3>
                    <p className="text-xs text-[#667085] max-w-md mx-auto">
                      Official tax invoices, itemized receipts, and printable balance vouchers will appear here automatically when you book services or order products.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E2D9] text-[#667085]">
                          <th className="pb-3 font-bold uppercase">Invoice #</th>
                          <th className="pb-3 font-bold uppercase">Type</th>
                          <th className="pb-3 font-bold uppercase">Vendor</th>
                          <th className="pb-3 font-bold uppercase">Date</th>
                          <th className="pb-3 font-bold uppercase text-right">Total</th>
                          <th className="pb-3 font-bold uppercase text-right">Paid</th>
                          <th className="pb-3 font-bold uppercase text-center">Status</th>
                          <th className="pb-3 font-bold uppercase text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E2D9]">
                        {myInvoices.map((inv) => (
                          <tr key={inv.id} className="hover:bg-[#FAF9F6] transition">
                            <td className="py-3 font-bold font-mono text-[#065F46]">{inv.invoiceNumber}</td>
                            <td className="py-3 capitalize text-[#667085]">{inv.orderType}</td>
                            <td className="py-3 font-semibold text-[#1F2933]">{inv.vendorName}</td>
                            <td className="py-3 text-[#667085]">{inv.issueDate}</td>
                            <td className="py-3 text-right font-bold text-[#1F2933]">{formatPKR(inv.totalAmount)}</td>
                            <td className="py-3 text-right text-emerald-700 font-semibold">{formatPKR(inv.paidAmount)}</td>
                            <td className="py-3 text-center">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-emerald-100 text-emerald-800">
                                {inv.paymentStatus}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <Link
                                href={`/invoices/${inv.id}`}
                                className="inline-flex items-center gap-1 font-bold text-[#065F46] hover:underline"
                              >
                                <span>View PDF</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB: BUDGET PLANNER */}
            {buyerTab === 'budget' && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                <div>
                  <h2 className="text-lg font-bold font-serif text-[#1F2933]">Event Budget &amp; Expense Breakdown</h2>
                  <p className="text-xs text-[#667085]">
                    Real-time tracking of planned budgets versus recorded service bookings
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                    <span className="text-[11px] font-bold uppercase text-[#667085]">Total Planned Budget</span>
                    <div className="text-xl font-bold font-serif text-[#1F2933] mt-1">{formatPKR(activeProject?.totalBudget || 2500000)}</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                    <span className="text-[11px] font-bold uppercase text-[#667085]">Recorded Bookings</span>
                    <div className="text-xl font-bold font-serif text-[#065F46] mt-1">{formatPKR(activeProject?.spentBudget || 1450000)}</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                    <span className="text-[11px] font-bold uppercase text-[#667085]">Remaining Liquidity</span>
                    <div className="text-xl font-bold font-serif text-emerald-700 mt-1">
                      {formatPKR(Math.max(0, (activeProject?.totalBudget || 2500000) - (activeProject?.spentBudget || 1450000)))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: GUESTS */}
            {buyerTab === 'guests' && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold font-serif text-[#1F2933]">Guest List &amp; RSVP Management</h2>
                    <p className="text-xs text-[#667085]">
                      Track invitations, headcounts, family sides, and attendance status
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddGuest(!showAddGuest)}
                    className="btn-primary text-xs px-4 py-2 rounded-xl flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New Guest</span>
                  </button>
                </div>

                {showAddGuest && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!guestName.trim()) return;
                      addGuest({
                        eventId: activeProject?.id || 'proj-1',
                        name: guestName,
                        phone: guestPhone || '03001234567',
                        relation: guestRelation,
                        side: 'family',
                        rsvpStatus: 'pending',
                        totalPax: guestPax,
                        tableOrSeat: 'Main Hall',
                      });
                      setGuestName('');
                      setShowAddGuest(false);
                    }}
                    className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="block text-[#667085] mb-1 font-bold">Guest Name</label>
                        <input
                          type="text"
                          required
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="e.g. Uncle Farooq"
                          className="w-full p-2 bg-white border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[#667085] mb-1 font-bold">Mobile</label>
                        <input
                          type="tel"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="03001234567"
                          className="w-full p-2 bg-white border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[#667085] mb-1 font-bold">Relation</label>
                        <select
                          value={guestRelation}
                          onChange={(e) => setGuestRelation(e.target.value)}
                          className="select-form"
                        >
                          <option value="Family">Close Family</option>
                          <option value="Relatives">Relatives / Khala / Chacha</option>
                          <option value="Friends">Friends</option>
                          <option value="Colleagues">Work Colleagues</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[#667085] mb-1 font-bold">Total Pax</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={guestPax}
                          onChange={(e) => setGuestPax(Number(e.target.value))}
                          className="w-full p-2 bg-white border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setShowAddGuest(false)} className="btn-outline text-xs px-3 py-1.5 rounded-xl">Cancel</button>
                      <button type="submit" className="btn-primary text-xs px-4 py-1.5 rounded-xl">Save Guest</button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {guests.map((g) => (
                    <div key={g.id} className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-[#1F2933] block">{g.name}</span>
                        <span className="text-[11px] text-[#667085]">
                          {g.relation} • {g.phone} • {g.totalPax} pax
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={g.rsvpStatus}
                          onChange={(e) => updateGuestRSVP(g.id, e.target.value as any)}
                          className="select-sm"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="pending">Pending</option>
                          <option value="declined">Declined</option>
                        </select>
                        <button onClick={() => removeGuest(g.id)} className="p-1.5 text-[#667085] hover:text-rose-700">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: CHECKLIST */}
            {buyerTab === 'checklist' && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                <div>
                  <h2 className="text-lg font-bold font-serif text-[#1F2933]">Wedding &amp; Event Checklist</h2>
                  <p className="text-xs text-[#667085]">Milestones, vendor follow-ups, and booking deadlines</p>
                </div>

                <div className="space-y-2">
                  {checklist.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => toggleChecklistTask(task.id)}
                      className={`p-3.5 rounded-2xl border transition flex items-center gap-3 cursor-pointer text-xs ${
                        task.completed ? 'bg-[#FAF9F6] border-[#E5E2D9] opacity-70' : 'bg-white border-[#E5E2D9] hover:border-[#065F46]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => {}}
                        className="w-4 h-4 rounded text-[#065F46] focus:ring-0 cursor-pointer"
                      />
                      <div className="flex-1">
                        <span className={`font-semibold block ${task.completed ? 'line-through text-[#667085]' : 'text-[#1F2933]'}`}>
                          {task.task}
                        </span>
                        <span className="text-[11px] text-[#667085]">Due: {task.dueDate} • {task.category}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}

        {/* ══════════════════════════════════════════════════════════
            MODE B: VENDOR MODE
            ══════════════════════════════════════════════════════════ */}
        {mode === 'vendor' && (
          <div className="space-y-6">
            
            {/* If user is NOT a registered vendor yet -> Guided Onboarding Form */}
            {!currentUser?.vendorId ? (
              <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E5E2D9] shadow-md space-y-6 max-w-3xl mx-auto">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                    <Store className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-bold font-serif text-[#1F2933]">
                    Start Selling &amp; Renting on Mehfilo
                  </h2>
                  <p className="text-xs sm:text-sm text-[#667085] max-w-lg mx-auto">
                    List your marquee, catering daigs, sound systems, or bridal couture to reach thousands of Pakistani families
                  </p>
                </div>

                {vError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{vError}</span>
                  </div>
                )}

                <form onSubmit={handleVendorRegister} className="space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#1F2933] uppercase mb-1">
                        Business / Trade Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Shahi Degh Masters"
                        value={vBusinessName}
                        onChange={(e) => setVBusinessName(e.target.value)}
                        className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1F2933] uppercase mb-1">
                        Primary Service Category *
                      </label>
                      <select
                        value={vCategory}
                        onChange={(e) => setVCategory(e.target.value as any)}
                        className="select-form"
                      >
                        {SERVICE_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.label} ({cat.labelUrdu})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1F2933] uppercase mb-1">
                        Primary City *
                      </label>
                      <select
                        value={vCity}
                        onChange={(e) => setVCity(e.target.value)}
                        className="select-form"
                      >
                        {PAKISTANI_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1F2933] uppercase mb-1">
                        Service Areas &amp; Neighborhoods
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. DHA, Gulberg, Model Town"
                        value={vAreas}
                        onChange={(e) => setVAreas(e.target.value)}
                        className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1F2933] uppercase mb-1">
                        WhatsApp Contact for Bookings *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="923001234567"
                        value={vWhatsapp}
                        onChange={(e) => setVWhatsapp(e.target.value)}
                        className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#1F2933] uppercase mb-1">
                        Business Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="0300 1234567"
                        value={vPhone}
                        onChange={(e) => setVPhone(e.target.value)}
                        className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                      />
                    </div>
                  </div>

                  {/* Verification & Payout Details */}
                  <div className="pt-3 border-t border-[#E5E2D9] space-y-3">
                    <span className="font-bold text-[#1F2933] uppercase tracking-wider text-[11px] block">
                      Verification &amp; Bank Settlement (Confidential)
                    </span>
                    <p className="text-[11px] text-[#667085]">
                      Sensitive CNIC and NTN verification numbers are access-controlled and never published publicly.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[#667085] mb-1">Owner CNIC Number</label>
                        <input
                          type="text"
                          placeholder="35202-1234567-1"
                          value={vCnic}
                          onChange={(e) => setVCnic(e.target.value)}
                          className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[#667085] mb-1">Business NTN (Optional)</label>
                        <input
                          type="text"
                          placeholder="NTN-1234567"
                          value={vNtn}
                          onChange={(e) => setVNtn(e.target.value)}
                          className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[#667085] mb-1">Bank Title</label>
                        <input
                          type="text"
                          placeholder="Business Account Title"
                          value={vBankTitle}
                          onChange={(e) => setVBankTitle(e.target.value)}
                          className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[#667085] mb-1">IBAN / Account Number</label>
                        <input
                          type="text"
                          placeholder="PK36MEZN0001234567890123"
                          value={vIban}
                          onChange={(e) => setVIban(e.target.value)}
                          className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={vendorRegistering}
                    className="w-full py-3 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50"
                  >
                    {vendorRegistering ? (
                      <span>Verifying &amp; Registering Business...</span>
                    ) : (
                      <>
                        <span>Complete Vendor Registration</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              /* Full Vendor Business Workspace */
              <div className="space-y-6">
                
                {/* Vendor Tabs */}
                <div className="bg-white rounded-2xl p-2 border border-[#E5E2D9] shadow-xs flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  {[
                    { id: 'overview', label: 'Business Overview', icon: Layers },
                    { id: 'inquiries', label: `Booking Inquiries (${vendorBookings.length})`, icon: Calendar },
                    { id: 'listings', label: `My Listings (${vendorListings.length})`, icon: Tag },
                    { id: 'rentals', label: `Active Rentals (${vendorRentals.length})`, icon: Repeat },
                    { id: 'sales', label: `Product Sales (${vendorPurchases.length})`, icon: Package },
                    { id: 'financials', label: 'Financial Records', icon: DollarSign },
                    { id: 'add-item', label: '+ Add Listing', icon: Plus },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const isActive = vendorTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setVendorTab(tab.id as any)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shrink-0 ${
                          isActive
                            ? 'bg-amber-700 text-white shadow-xs'
                            : 'text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* VENDOR TAB: OVERVIEW */}
                {vendorTab === 'overview' && (
                  <div className="space-y-6">
                    {/* 4 Metric Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                          Gross Revenue
                        </span>
                        <div className="text-2xl font-bold font-serif text-[#1F2933]">
                          {formatPKR(vendorGrossSales)}
                        </div>
                        <span className="text-[11px] text-emerald-700 font-semibold">
                          Recorded client payments
                        </span>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                          Active Listings
                        </span>
                        <div className="text-2xl font-bold font-serif text-[#1F2933]">
                          <AnimatedCounter value={vendorListings.length} />
                        </div>
                        <span className="text-[11px] text-[#065F46] font-semibold">
                          Published on marketplace
                        </span>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                          Pending Inquiries
                        </span>
                        <div className="text-2xl font-bold font-serif text-[#1F2933]">
                          <AnimatedCounter value={vendorBookings.filter((b) => b.status === 'inquiry_submitted').length} />
                        </div>
                        <span className="text-[11px] text-amber-700 font-semibold">
                          Requires quotation response
                        </span>
                      </div>

                      <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                          Active Rentals
                        </span>
                        <div className="text-2xl font-bold font-serif text-[#1F2933]">
                          <AnimatedCounter value={vendorRentals.length} />
                        </div>
                        <span className="text-[11px] text-blue-700 font-semibold">
                          Equipment &amp; apparel out
                        </span>
                      </div>
                    </div>

                    {/* Quick action bar */}
                    <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <h3 className="font-bold text-sm text-[#1F2933]">Expand Your Offerings</h3>
                        <p className="text-xs text-[#667085]">Add new catering menus, marquee packages, or stage decor</p>
                      </div>
                      <button
                        onClick={() => setVendorTab('add-item')}
                        className="btn-primary text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Publish New Listing</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* VENDOR TAB: INQUIRIES & BOOKING REQUESTS */}
                {vendorTab === 'inquiries' && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                    <h2 className="text-lg font-bold font-serif text-[#1F2933]">Customer Booking Requests &amp; Inquiries</h2>
                    
                    <div className="space-y-4">
                      {vendorBookings.length === 0 ? (
                        <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                          <MessageCircle className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                          <h3 className="text-base font-bold text-[#1F2933]">No inquiries yet</h3>
                          <p className="text-xs text-[#667085] max-w-md mx-auto">
                            Customer booking requests and quote inquiries will appear here once your listings are live on the Mehfilo marketplace.
                          </p>
                          <button
                            onClick={() => setVendorTab('add-item')}
                            className="inline-flex items-center gap-2 btn-primary text-xs px-5 py-2.5 rounded-xl mt-2"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Publish Your First Listing</span>
                          </button>
                        </div>
                      ) : vendorBookings.map((b) => (
                        <div key={b.id} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-3">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                                Request ID: {b.id.toUpperCase()} • Customer: {b.customerName}
                              </span>
                              <h3 className="text-base font-bold text-[#1F2933]">{b.itemTitle}</h3>
                              <span className="text-xs text-[#667085]">
                                Event Date: {b.eventDate} • Guests: {b.guestsCount || 100} • Customer Phone: {b.customerPhone}
                              </span>
                            </div>

                            <span className="text-xs font-bold px-3 py-1 rounded-full uppercase bg-white border border-[#E5E2D9]">
                              {b.status.replace('_', ' ')}
                            </span>
                          </div>

                          {/* Respond to Quotation form modal/inline */}
                          {quotationBookingId === b.id ? (
                            <div className="p-4 bg-white rounded-2xl border border-amber-300 space-y-3">
                              <span className="text-xs font-bold text-amber-900 block">Issue Custom Quotation &amp; Offer:</span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[11px] text-[#667085] mb-1">Quoted Price (PKR)</label>
                                  <input
                                    type="number"
                                    value={quotationAmount}
                                    onChange={(e) => setQuotationAmount(Number(e.target.value))}
                                    className="w-full p-2 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#667085] mb-1">Quotation Notes / Perks</label>
                                  <input
                                    type="text"
                                    value={quotationNotes}
                                    onChange={(e) => setQuotationNotes(e.target.value)}
                                    className="w-full p-2 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs"
                                  />
                                </div>
                              </div>
                              <div className="flex justify-end gap-2">
                                <button onClick={() => setQuotationBookingId(null)} className="btn-outline text-xs px-3 py-1.5 rounded-xl">Cancel</button>
                                <button
                                  onClick={async () => {
                                    await respondQuotation(b.id, quotationAmount, quotationNotes);
                                    setQuotationBookingId(null);
                                    setActionSuccess(`Quotation sent to ${b.customerName}!`);
                                  }}
                                  className="btn-primary text-xs px-4 py-1.5 rounded-xl"
                                >
                                  Submit Quotation
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="pt-2 border-t border-[#E5E2D9] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                              <div className="flex flex-wrap gap-3 text-[#667085]">
                                <span>Total: <strong className="text-[#1F2933]">{formatPKR(b.quotationAmount || b.totalAmount)}</strong></span>
                                <span>Advance Req: <strong className="text-amber-700">{formatPKR(b.advanceRequired || Math.round((b.quotationAmount || b.totalAmount) * 0.3))}</strong></span>
                                <span>Verified Paid: <strong className="text-emerald-700">{formatPKR(b.paidAmount || 0)}</strong></span>
                              </div>

                              <div className="flex items-center gap-2">
                                {b.status === 'inquiry_submitted' && (
                                  <button
                                    onClick={() => {
                                      setQuotationBookingId(b.id);
                                      setQuotationAmount(b.totalAmount);
                                    }}
                                    className="btn-primary text-xs px-3.5 py-1.5 rounded-xl"
                                  >
                                    Respond With Quote
                                  </button>
                                )}

                                {b.status === 'confirmed' && (b.paidAmount || 0) < (b.quotationAmount || b.totalAmount) && (
                                  <button
                                    onClick={() => {
                                      const totalCost = b.quotationAmount || b.totalAmount;
                                      const reqAdvance = b.advanceRequired || Math.round(totalCost * 0.3);
                                      setPaymentModal({
                                        orderType: 'booking',
                                        orderId: b.id,
                                        itemTitle: b.itemTitle,
                                        totalAmount: totalCost,
                                        balanceDue: totalCost - (b.paidAmount || 0),
                                        advanceRequired: reqAdvance,
                                        isVendor: true,
                                      });
                                      setPayAmountInput(b.paidAmount === 0 ? reqAdvance : totalCost - (b.paidAmount || 0));
                                      setPayRefInput(`VERIFIED-${Date.now().toString().slice(-5)}`);
                                    }}
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Verify &amp; Credit Funds</span>
                                  </button>
                                )}

                                {b.status === 'confirmed' && (
                                  <button
                                    onClick={async () => {
                                      await completeBooking(b.id);
                                      setActionSuccess('Event marked completed!');
                                    }}
                                    className="btn-outline text-xs px-3 py-1.5 rounded-xl text-[#065F46]"
                                  >
                                    Mark Completed
                                  </button>
                                )}

                                <button
                                  onClick={async () => {
                                    const res = await generateBookingInvoice(b.id);
                                    if (res?.invoiceId) router.push(`/invoices/${res.invoiceId}`);
                                  }}
                                  className="btn-outline text-xs px-3 py-1.5 rounded-xl flex items-center gap-1"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                  <span>Issue Invoice</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* VENDOR TAB: MY LISTINGS */}
                {vendorTab === 'listings' && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-lg font-bold font-serif text-[#1F2933]">My Published Listings</h2>
                        <p className="text-xs text-[#667085]">Manage product prices, availability, and marketplace visibility</p>
                      </div>
                      <button onClick={() => setVendorTab('add-item')} className="btn-primary text-xs px-4 py-2 rounded-xl flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Listing</span>
                      </button>
                    </div>

                    {vendorListings.length === 0 ? (
                      <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                        <Store className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                        <h3 className="text-base font-bold text-[#1F2933]">No listings published yet</h3>
                        <p className="text-xs text-[#667085] max-w-md mx-auto">
                          Your marquee hall, catering packages, stage decor, or bridal attire will appear here once published. Start listing to reach thousands of Pakistani families.
                        </p>
                        <button
                          onClick={() => setVendorTab('add-item')}
                          className="inline-flex items-center gap-2 btn-primary text-xs px-5 py-2.5 rounded-xl mt-2"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add Your First Listing</span>
                        </button>
                      </div>
                    ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {vendorListings.map((item) => (
                        <div key={item.id} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] flex flex-col justify-between space-y-3">
                          <div className="space-y-2">
                            <img src={item.images[0] || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'} alt={item.title} className="w-full h-36 object-cover rounded-xl" />
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-white border border-[#E5E2D9]">
                                {item.pricingType}
                              </span>
                              <span className="text-xs font-bold text-[#065F46]">{formatPKR(item.price)} <span className="text-[10px] text-[#667085]">/{item.priceUnit}</span></span>
                            </div>
                            <h4 className="font-bold text-sm text-[#1F2933] line-clamp-1">{item.title}</h4>
                            <p className="text-xs text-[#667085] line-clamp-2">{item.description}</p>
                          </div>

                          <div className="pt-2 border-t border-[#E5E2D9] flex justify-between items-center text-xs">
                            <span className="text-[11px] text-[#667085]">City: {item.city}</span>
                            <button onClick={() => deleteItem(item.id)} className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    )}
                  </div>
                )}

                {/* VENDOR TAB: RENTALS */}
                {vendorTab === 'rentals' && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                    <div>
                      <h2 className="text-lg font-bold font-serif text-[#1F2933]">Rental Equipment &amp; Apparel Operations</h2>
                      <p className="text-xs text-[#667085]">Manage ongoing item rentals, security deposits, and return inspections</p>
                    </div>

                    <div className="space-y-4">
                      {vendorRentals.length === 0 ? (
                        <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                          <Repeat className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                          <h3 className="text-base font-bold text-[#1F2933]">No active rentals</h3>
                          <p className="text-xs text-[#667085] max-w-md mx-auto">
                            When customers rent your shamiana tents, sound systems, DJ lighting, or bridal jewelry, their rental orders with deposit tracking will appear here.
                          </p>
                        </div>
                      ) : vendorRentals.map((r) => (
                        <div key={r.id} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Rental #{r.rentalNumber}</span>
                              <h3 className="font-bold text-base text-[#1F2933]">{r.itemTitle}</h3>
                              <span className="text-xs text-[#667085]">Customer: {r.customerName} • {r.customerPhone}</span>
                            </div>
                            <span className="text-xs font-bold px-3 py-1 rounded-full uppercase bg-blue-100 text-blue-800">
                              {r.rentalStatus}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-[#E5E2D9] flex justify-between items-center text-xs text-[#667085]">
                            <span>Duration: {r.startDate} to {r.endDate} • Return: {r.returnDeadline}</span>
                            <span className="font-bold text-[#1F2933]">Deposit: {formatPKR(r.securityDeposit)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* VENDOR TAB: SALES */}
                {vendorTab === 'sales' && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                    <div>
                      <h2 className="text-lg font-bold font-serif text-[#1F2933]">Customer Purchase Orders</h2>
                      <p className="text-xs text-[#667085]">Process deliveries and manage bridal couture and wedding item shipments</p>
                    </div>

                    <div className="space-y-4">
                      {vendorPurchases.length === 0 ? (
                        <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                          <ShoppingBag className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                          <h3 className="text-base font-bold text-[#1F2933]">No sales orders yet</h3>
                          <p className="text-xs text-[#667085] max-w-md mx-auto">
                            Customer purchases of your bridal couture, wedding stationery, or event products will appear here with delivery tracking.
                          </p>
                        </div>
                      ) : vendorPurchases.map((p) => (
                        <div key={p.id} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Order #{p.orderNumber}</span>
                              <h3 className="font-bold text-base text-[#1F2933]">{p.itemTitle}</h3>
                              <span className="text-xs text-[#667085]">Customer: {p.customerName} • Qty {p.quantity}</span>
                            </div>
                            <span className="text-xs font-bold px-3 py-1 rounded-full uppercase bg-emerald-100 text-emerald-800">
                              {p.orderStatus}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-[#E5E2D9] flex justify-between items-center text-xs text-[#667085]">
                            <span>Address: {p.deliveryAddress}, {p.city}</span>
                            <span className="font-bold text-[#1F2933]">{formatPKR(p.totalPrice)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* VENDOR TAB: FINANCIAL RECORDS */}
                {vendorTab === 'financials' && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
                    <div>
                      <h2 className="text-lg font-bold font-serif text-[#1F2933]">Financial Records &amp; Net Settlements</h2>
                      <p className="text-xs text-[#667085]">Transparent platform earnings, verified collections, and payout records</p>
                    </div>

                    {vendorGrossSales === 0 ? (
                      <div className="py-16 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-3">
                        <TrendingUp className="w-12 h-12 text-[#A0AEC0] mx-auto stroke-1" />
                        <h3 className="text-base font-bold text-[#1F2933]">No earnings recorded yet</h3>
                        <p className="text-xs text-[#667085] max-w-md mx-auto">
                          Your gross revenue, platform commission (5%), and net earnings will be displayed here once your first payment is received and verified.
                        </p>
                        <button
                          onClick={() => setVendorTab('add-item')}
                          className="inline-flex items-center gap-2 btn-primary text-xs px-5 py-2.5 rounded-xl mt-2"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Start by Publishing a Listing</span>
                        </button>
                      </div>
                    ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                        <span className="text-[11px] font-bold uppercase text-[#667085]">Gross Sales Volume</span>
                        <div className="text-xl font-bold font-serif text-[#1F2933] mt-1">{formatPKR(vendorGrossSales)}</div>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                        <span className="text-[11px] font-bold uppercase text-[#667085]">Platform Fee (5%)</span>
                        <div className="text-xl font-bold font-serif text-[#065F46] mt-1">{formatPKR(vendorGrossSales * 0.05)}</div>
                      </div>
                      <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                        <span className="text-[11px] font-bold uppercase text-[#667085]">Vendor Net Earnings</span>
                        <div className="text-xl font-bold font-serif text-emerald-700 mt-1">{formatPKR(vendorGrossSales * 0.95)}</div>
                      </div>
                    </div>
                    )}
                  </div>
                )}

                {/* VENDOR TAB: ADD ITEM */}
                {vendorTab === 'add-item' && (
                  <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6 max-w-2xl">
                    <h2 className="text-lg font-bold font-serif text-[#1F2933]">Publish New Marketplace Listing</h2>
                    
                    <form onSubmit={handleCreateListing} className="space-y-4 text-xs">
                      <div>
                        <label className="block text-[#667085] mb-1 font-bold">Listing Title *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Royal Banquet Hall with Chandeliers"
                          value={newListingTitle}
                          onChange={(e) => setNewListingTitle(e.target.value)}
                          className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[#667085] mb-1 font-bold">Category</label>
                          <select
                            value={newListingCategory}
                            onChange={(e) => setNewListingCategory(e.target.value as any)}
                            className="select-form"
                          >
                            {SERVICE_CATEGORIES.map((c) => (
                              <option key={c.id} value={c.id}>{c.label}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[#667085] mb-1 font-bold">Commerce Model</label>
                          <select
                            value={newListingPricingType}
                            onChange={(e) => setNewListingPricingType(e.target.value as any)}
                            className="select-form"
                          >
                            <option value="book">Book (Reservation / Services)</option>
                            <option value="rent">Rent (Daily / Equipment Rental)</option>
                            <option value="buy">Buy (Physical Products / Attire)</option>
                            <option value="quote">Quote (Custom Requests)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[#667085] mb-1 font-bold">Price (PKR)</label>
                          <input
                            type="number"
                            value={newListingPrice}
                            onChange={(e) => setNewListingPrice(Number(e.target.value))}
                            className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[#667085] mb-1 font-bold">Pricing Unit</label>
                          <input
                            type="text"
                            value={newListingUnit}
                            onChange={(e) => setNewListingUnit(e.target.value)}
                            placeholder="per day, per head, fixed"
                            className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[#667085] mb-1 font-bold">Description</label>
                        <textarea
                          rows={3}
                          value={newListingDesc}
                          onChange={(e) => setNewListingDesc(e.target.value)}
                          placeholder="Highlight venue features, catering menu selections, or rental terms..."
                          className="w-full p-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl outline-none"
                        />
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setVendorTab('listings')} className="btn-outline text-xs px-4 py-2 rounded-xl">Cancel</button>
                        <button type="submit" className="btn-primary text-xs px-5 py-2 rounded-xl">Publish Listing</button>
                      </div>
                    </form>
                  </div>
                )}

              </div>
            )}

          </div>
        )}

    </div>
  );
}
