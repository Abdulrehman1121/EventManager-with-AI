'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { formatPKR } from '@/lib/format';
import AnimatedCounter from '@/components/AnimatedCounter';
import {
  Users,
  Store,
  Building,
  Calendar,
  ShoppingBag,
  Repeat,
  DollarSign,
  TrendingUp,
  Headphones,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  FileCheck2,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';

export default function AdminOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=overview');
      const json = await res.json();
      if (json.success) {
        setData(json);
      }
    } catch (err) {
      console.error('Failed to load admin overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleQuickVerifyVendor = async (vendorId: string, verified: boolean) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify_vendor',
          vendorId,
          verified: verified ? 1 : 0,
        }),
      });
      const resJson = await res.json();
      if (resJson.success) {
        setActionFeedback(resJson.message);
        setTimeout(() => setActionFeedback(null), 3500);
        fetchOverview();
      }
    } catch (err) {
      console.error('Failed to update vendor verification:', err);
    }
  };

  const metrics = data?.metrics || {};
  const widgets = data?.widgets || {};

  return (
    <div className="space-y-8">
      
      {/* 1. Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Super Admin Command Center
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Live Governance
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Real-time persisted metrics, customer CRM, vendor catalog moderation, and financial ledger.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchOverview}
            disabled={loading}
            className="p-2 rounded-xl border border-[#E5E2D9] text-[#1F2933] hover:bg-white bg-[#FAF9F6] transition shadow-2xs"
            title="Refresh database metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#065F46]' : ''}`} />
          </button>
          <Link
            href="/admin/listings"
            className="btn-primary text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Manage Listings</span>
          </Link>
        </div>
      </div>

      {actionFeedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{actionFeedback}</span>
        </div>
      )}

      {/* 2. Key Operational Metrics Grid (12 Live Cards) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        
        {/* Total GMV */}
        <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#667085]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Gross Merch. Value</span>
            <DollarSign className="w-4 h-4 text-[#065F46]" />
          </div>
          <div className="text-2xl font-bold font-serif text-[#1F2933]">
            {formatPKR(metrics.totalGMV || 0)}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold block">
            Across bookings, sales &amp; rentals
          </span>
        </div>

        {/* Platform Commissions */}
        <div className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[#667085]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Platform Earnings</span>
            <TrendingUp className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-2xl font-bold font-serif text-amber-900">
            {formatPKR(metrics.platformCommissions || 0)}
          </div>
          <span className="text-[11px] text-[#667085] font-semibold block">
            5% estimated platform commission
          </span>
        </div>

        {/* Total Customers */}
        <Link href="/admin/users" className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1 hover:border-[#065F46] transition group">
          <div className="flex items-center justify-between text-[#667085]">
            <span className="text-[11px] font-bold uppercase tracking-wider group-hover:text-[#065F46]">Registered Customers</span>
            <Users className="w-4 h-4 text-[#065F46]" />
          </div>
          <div className="text-2xl font-bold font-serif text-[#1F2933]">
            <AnimatedCounter value={metrics.customerCount || 0} />
          </div>
          <span className="text-[11px] text-[#065F46] font-semibold block">
            {metrics.userCount || 0} total platform accounts
          </span>
        </Link>

        {/* Total Vendors */}
        <Link href="/admin/vendors" className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1 hover:border-amber-700 transition group">
          <div className="flex items-center justify-between text-[#667085]">
            <span className="text-[11px] font-bold uppercase tracking-wider group-hover:text-amber-800">Total Vendors</span>
            <Store className="w-4 h-4 text-amber-700" />
          </div>
          <div className="text-2xl font-bold font-serif text-[#1F2933]">
            <AnimatedCounter value={metrics.vendorCount || 0} />
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-emerald-700 font-semibold">{metrics.verifiedVendors || 0} verified</span>
            <span>•</span>
            <span className="text-amber-700 font-semibold">{metrics.pendingVerifications || 0} pending</span>
          </div>
        </Link>

        {/* Active Listings */}
        <Link href="/admin/listings" className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1 hover:border-[#065F46] transition group">
          <div className="flex items-center justify-between text-[#667085]">
            <span className="text-[11px] font-bold uppercase tracking-wider group-hover:text-[#065F46]">Live Listings</span>
            <Building className="w-4 h-4 text-[#065F46]" />
          </div>
          <div className="text-2xl font-bold font-serif text-[#1F2933]">
            <AnimatedCounter value={metrics.activeListings || 0} />
          </div>
          <span className="text-[11px] text-[#667085] block">
            {metrics.listingCount || 0} total catalog entries
          </span>
        </Link>

        {/* Total Bookings */}
        <Link href="/admin/bookings" className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1 hover:border-purple-700 transition group">
          <div className="flex items-center justify-between text-[#667085]">
            <span className="text-[11px] font-bold uppercase tracking-wider group-hover:text-purple-800">Event Bookings</span>
            <Calendar className="w-4 h-4 text-purple-700" />
          </div>
          <div className="text-2xl font-bold font-serif text-[#1F2933]">
            <AnimatedCounter value={metrics.bookingCount || 0} />
          </div>
          <span className="text-[11px] text-purple-700 font-semibold block">
            {metrics.pendingQuotations || 0} pending quotes
          </span>
        </Link>

        {/* Product Orders & Rentals */}
        <Link href="/admin/orders" className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1 hover:border-blue-700 transition group">
          <div className="flex items-center justify-between text-[#667085]">
            <span className="text-[11px] font-bold uppercase tracking-wider group-hover:text-blue-800">Purchases &amp; Rentals</span>
            <ShoppingBag className="w-4 h-4 text-blue-700" />
          </div>
          <div className="text-2xl font-bold font-serif text-[#1F2933]">
            {(metrics.purchaseCount || 0) + (metrics.rentalCount || 0)}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#667085]">
            <span>{metrics.purchaseCount || 0} sales</span>
            <span>•</span>
            <span>{metrics.activeRentals || 0} active rentals</span>
          </div>
        </Link>

        {/* Outstanding Receivables */}
        <Link href="/admin/invoices" className="bg-white p-5 rounded-2xl border border-[#E5E2D9] shadow-xs space-y-1 hover:border-rose-700 transition group">
          <div className="flex items-center justify-between text-[#667085]">
            <span className="text-[11px] font-bold uppercase tracking-wider group-hover:text-rose-800">Unpaid Invoices</span>
            <AlertCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold font-serif text-rose-900">
            {formatPKR(metrics.outstandingBalance || 0)}
          </div>
          <span className="text-[11px] text-[#667085] block">
            {metrics.invoiceCount || 0} invoices issued total
          </span>
        </Link>

      </div>

      {/* 3. Operational Two-Column Workspaces */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* WIDGET A: Vendor Verification Queue */}
        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-amber-700" />
              <h2 className="text-base font-bold text-[#1F2933] font-serif">
                Vendor Verification Queue
              </h2>
            </div>
            <Link href="/admin/vendors/verification" className="text-xs font-semibold text-[#065F46] hover:underline flex items-center gap-1">
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {(!widgets.pendingVendors || widgets.pendingVendors.length === 0) ? (
            <div className="py-12 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-1.5">
              <ShieldCheck className="w-8 h-8 text-[#065F46] mx-auto stroke-1" />
              <p className="text-xs font-bold text-[#1F2933]">No pending vendor verifications</p>
              <p className="text-[11px] text-[#667085]">All registered businesses on Mehfilo have been audited.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {widgets.pendingVendors.map((v: any) => (
                <div
                  key={v.id}
                  className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#1F2933]">{v.businessName}</span>
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {v.category}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#667085] mt-0.5 block">
                      {v.city} • Phone: {v.phone}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleQuickVerifyVendor(v.id, true)}
                      className="px-3 py-1.5 rounded-xl bg-[#065F46] text-white text-xs font-bold hover:bg-[#044E39] transition shadow-2xs flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickVerifyVendor(v.id, false)}
                      className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-50 transition"
                    >
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* WIDGET B: Recent Bookings Operations */}
        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-700" />
              <h2 className="text-base font-bold text-[#1F2933] font-serif">
                Recent Bookings
              </h2>
            </div>
            <Link href="/admin/bookings" className="text-xs font-semibold text-[#065F46] hover:underline flex items-center gap-1">
              <span>All Bookings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {(!widgets.recentBookings || widgets.recentBookings.length === 0) ? (
            <div className="py-12 text-center rounded-2xl bg-[#FAF9F6] border border-dashed border-[#E5E2D9] space-y-1.5">
              <Calendar className="w-8 h-8 text-[#667085] mx-auto stroke-1" />
              <p className="text-xs font-bold text-[#1F2933]">No recent bookings recorded</p>
              <p className="text-[11px] text-[#667085]">When customers submit event requests, they will populate here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {widgets.recentBookings.map((b: any) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] flex items-center justify-between gap-3 text-xs"
                >
                  <div className="truncate mr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1F2933] truncate">{b.customerName}</span>
                      <span className="text-[10px] text-[#667085]">Ref: {b.id.slice(-6)}</span>
                    </div>
                    <span className="text-[11px] text-[#667085] block truncate mt-0.5">
                      {b.itemTitle} • Date: {b.eventDate} ({b.guestsCount} guests)
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-bold text-[#1F2933] font-serif block">
                      {formatPKR(b.totalAmount)}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-purple-50 text-purple-700 border border-purple-200 mt-0.5 inline-block">
                      {b.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* 4. Live Platform Activity (Persisted Audit Logs) */}
      <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="text-base font-bold text-[#1F2933] font-serif">
              Live Persisted Platform Activity
            </h2>
          </div>
          <Link href="/admin/audit-logs" className="text-xs font-semibold text-[#065F46] hover:underline flex items-center gap-1">
            <span>Complete Audit Trail</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {(!widgets.recentActivity || widgets.recentActivity.length === 0) ? (
          <div className="py-8 text-center text-xs text-[#667085]">
            No activity logs recorded yet.
          </div>
        ) : (
          <div className="divide-y divide-[#F3F1EB]">
            {widgets.recentActivity.map((log: any) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#1F2933]">{log.action}</span>
                    <span className="text-[10px] text-[#A0AEC0] uppercase tracking-wider font-semibold">
                      target: {log.targetType} ({log.targetId})
                    </span>
                  </div>
                  <p className="text-[11px] text-[#667085]">{log.details}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] text-[#A0AEC0] block">
                    by <strong className="text-[#1F2933]">{log.userName}</strong>
                  </span>
                  <span className="text-[10px] text-[#667085]">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
