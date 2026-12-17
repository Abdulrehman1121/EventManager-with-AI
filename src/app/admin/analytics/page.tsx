'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { formatPKR } from '@/lib/format';
import {
  BarChart3, TrendingUp, Users, Store, Loader2, Calendar,
} from 'lucide-react';

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/admin?section=analytics');
        const json = await res.json();
        if (json.success) setData(json);
      } catch (err) { console.error(err); }
      finally { setLoading(false); }
    };
    fetchData();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="w-8 h-8 animate-spin text-[#065F46]" />
    </div>
  );

  const metrics = data?.metrics;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif text-[#1F2933] flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-[#065F46]" />
          Platform Analytics
        </h1>
        <p className="text-xs text-[#667085] mt-0.5">Real-time performance metrics and business intelligence</p>
      </div>

      {/* Revenue Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Platform GMV', value: formatPKR((metrics?.gmv || 0)), icon: TrendingUp, accent: 'text-[#065F46]', bg: 'bg-emerald-50 border-emerald-200' },
          { label: 'Platform Revenue (5%)', value: formatPKR((metrics?.gmv || 0) * 0.05), icon: BarChart3, accent: 'text-purple-700', bg: 'bg-purple-50 border-purple-200' },
          { label: 'Total Users', value: metrics?.totalUsers || 0, icon: Users, accent: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
          { label: 'Active Vendors', value: metrics?.totalVendors || 0, icon: Store, accent: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
        ].map(({ label, value, icon: Icon, accent, bg }) => (
          <div key={label} className={`p-5 rounded-2xl border ${bg} shadow-xs`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${bg}`}>
                <Icon className={`w-5 h-5 ${accent}`} />
              </div>
            </div>
            <span className={`text-2xl font-bold font-serif block ${accent}`}>{value}</span>
            <span className="text-[11px] text-[#667085] font-bold uppercase tracking-wider mt-1 block">{label}</span>
          </div>
        ))}
      </div>

      {/* Booking Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs">
          <h2 className="text-sm font-bold font-serif text-[#1F2933] mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#065F46]" />
            Transaction Breakdown
          </h2>
          <div className="space-y-3">
            {[
              { label: 'Total Bookings', value: metrics?.totalBookings || 0, color: 'bg-purple-500' },
              { label: 'Confirmed Bookings', value: metrics?.confirmedBookings || 0, color: 'bg-emerald-500' },
              { label: 'Total Orders', value: metrics?.totalOrders || 0, color: 'bg-blue-500' },
              { label: 'Active Listings', value: metrics?.publishedListings || 0, color: 'bg-amber-500' },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full ${color} shrink-0`}></div>
                <div className="flex-1 flex items-center justify-between">
                  <span className="text-xs text-[#667085] font-semibold">{label}</span>
                  <span className="text-xs font-bold text-[#1F2933]">{value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs">
          <h2 className="text-sm font-bold font-serif text-[#1F2933] mb-4">User Growth</h2>
          <div className="space-y-3">
            {[
              { label: 'Customers (Buyers)', value: metrics?.totalCustomers || 0, color: 'bg-blue-500' },
              { label: 'Vendors', value: metrics?.totalVendors || 0, color: 'bg-emerald-500' },
              { label: 'Verified Vendors', value: metrics?.verifiedVendors || 0, color: 'bg-purple-500' },
              { label: 'Suspended Accounts', value: metrics?.suspendedUsers || 0, color: 'bg-rose-500' },
            ].map(({ label, value, color }) => (
              <div key={label} className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full ${color} shrink-0`}></div>
                <div className="flex-1 flex items-center justify-between">
                  <span className="text-xs text-[#667085] font-semibold">{label}</span>
                  <span className="text-xs font-bold text-[#1F2933]">{value}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Summary */}
      <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs">
        <h2 className="text-sm font-bold font-serif text-[#1F2933] mb-4">Recent Platform Events (Last 50)</h2>
        {data?.recentLogs?.length === 0 ? (
          <p className="text-xs text-[#667085] py-4 text-center">No recent activity logged.</p>
        ) : (
          <div className="divide-y divide-[#F3F1EB] max-h-64 overflow-y-auto">
            {(data?.recentLogs || []).map((log: any) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between gap-4 text-xs">
                <div>
                  <span className="font-bold text-[#1F2933]">{log.action}</span>
                  <span className="text-[#667085] ml-2">by {log.adminName || 'system'}</span>
                  {log.details && <p className="text-[#A0AEC0] text-[11px]">{log.details}</p>}
                </div>
                <span className="text-[10px] text-[#A0AEC0] shrink-0">{new Date(log.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
