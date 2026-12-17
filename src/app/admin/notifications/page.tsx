'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Bell, CheckCircle2, Clock, ShieldCheck, AlertCircle, ShoppingBag, Store,
  ArrowRight, RefreshCw, Loader2
} from 'lucide-react';

export default function AdminNotificationsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=overview');
      const json = await res.json();
      if (json.success) setData(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const pendingVendors = data?.widgets?.pendingVendors || [];
  const recentBookings = data?.widgets?.recentBookings || [];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Operational Alerts & Notifications
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Live Feed
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Real-time action items requiring Super Administrator review and approval.
          </p>
        </div>

        <button
          onClick={fetchOverview}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center space-y-2">
          <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
          <p className="text-xs text-gray-500">Checking pending operational queues...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Vendor Approvals Alert */}
          {pendingVendors.length > 0 ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 shadow-xs">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-100 rounded-xl text-amber-800">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-amber-900">
                      {pendingVendors.length} Vendor Registration{pendingVendors.length > 1 ? 's' : ''} Awaiting Review
                    </h3>
                    <p className="text-xs text-amber-700 mt-0.5">
                      New businesses have registered and are requesting public marketplace listing verification.
                    </p>
                  </div>
                </div>
                <Link
                  href="/admin/vendors?status=pending"
                  className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-colors shrink-0"
                >
                  Review Vendors
                </Link>
              </div>

              <div className="mt-4 pt-3 border-t border-amber-200/60 divide-y divide-amber-200/40 text-xs">
                {pendingVendors.map((v: any) => (
                  <div key={v.id} className="py-2 flex items-center justify-between text-amber-900">
                    <span className="font-semibold">{v.businessName} &bull; {v.category} ({v.city})</span>
                    <span className="text-[11px] text-amber-700">{v.phone}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-emerald-800 text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>All registered vendors have been reviewed! No pending verification backlog.</span>
            </div>
          )}

          {/* Bookings & Dispatch */}
          <div className="bg-white border border-gray-200/80 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#065F46]" />
                <span>Recent Platform Transactions</span>
              </h3>
              <Link href="/admin/bookings" className="text-xs font-bold text-[#065F46] hover:underline flex items-center gap-1">
                <span>View All Bookings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-gray-100 text-xs">
              {recentBookings.map((b: any) => (
                <div key={b.id} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-gray-900">{b.customerName}</span>
                    <span className="text-gray-500"> booked </span>
                    <span className="font-semibold text-gray-800">{b.itemTitle}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-gray-100 text-gray-700">
                    {b.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
