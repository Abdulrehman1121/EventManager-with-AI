'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Store,
  Search,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Eye,
  Shield,
  ShieldOff,
  Filter,
  Star,
  MapPin,
  Phone,
  Loader2,
} from 'lucide-react';
import { formatPKR } from '@/lib/format';

const CATEGORIES = [
  'All Categories',
  'Photography',
  'Videography',
  'Catering',
  'Decor',
  'Venue',
  'Music & Entertainment',
  'Makeup & Beauty',
  'Event Planning',
  'Bridal Wear',
  'Invitation & Printing',
  'Lighting',
  'Rental',
];

export default function AdminVendorsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [verified, setVerified] = useState<string>('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ id: string; msg: string } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (category) params.set('category', category);
      if (verified !== '') params.set('verified', verified);
      const res = await fetch(`/api/admin/vendors?${params.toString()}`);
      const json = await res.json();
      if (json.success) setData(json);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page, debouncedSearch, category, verified]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleVerify = async (vendorId: string, currentVerified: boolean) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_vendor', vendorId, verified: !currentVerified }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback({ id: vendorId, msg: json.message });
        setTimeout(() => setFeedback(null), 3000);
        fetchData();
      }
    } catch (err) { console.error(err); }
  };

  const handleSuspend = async (vendorId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'suspend_vendor', vendorId, status: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback({ id: vendorId, msg: json.message });
        setTimeout(() => setFeedback(null), 3000);
        fetchData();
      }
    } catch (err) { console.error(err); }
  };

  const totalPages = data ? Math.ceil(data.total / 15) : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#1F2933] flex items-center gap-2">
            <Store className="w-6 h-6 text-[#065F46]" />
            Vendor Directory
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            {data ? `${data.total} vendors registered on Mehfilo` : 'Loading vendor data…'}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      {data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Vendors', value: data.total, accent: 'text-[#1F2933]' },
            { label: 'Verified', value: data.stats?.verified || 0, accent: 'text-emerald-700' },
            { label: 'Pending Review', value: data.stats?.pending || 0, accent: 'text-amber-700' },
            { label: 'Suspended', value: data.stats?.suspended || 0, accent: 'text-rose-700' },
          ].map(({ label, value, accent }) => (
            <div key={label} className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs text-center">
              <span className={`text-2xl font-bold font-serif block ${accent}`}>{value}</span>
              <span className="text-[11px] text-[#667085] font-bold uppercase tracking-wider">{label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A0AEC0]" />
          <input
            type="text"
            placeholder="Search by name, email, city…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5E2D9] text-xs outline-none focus:border-[#065F46]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          className="px-3 py-2.5 rounded-xl border border-[#E5E2D9] text-xs outline-none focus:border-[#065F46] bg-white text-[#667085]"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c === 'All Categories' ? '' : c}>{c}</option>
          ))}
        </select>
        <select
          value={verified}
          onChange={(e) => { setVerified(e.target.value); setPage(1); }}
          className="px-3 py-2.5 rounded-xl border border-[#E5E2D9] text-xs outline-none focus:border-[#065F46] bg-white text-[#667085]"
        >
          <option value="">All Status</option>
          <option value="1">Verified Only</option>
          <option value="0">Pending Review</option>
        </select>
        <div className="flex items-center gap-1 text-xs text-[#667085]">
          <Filter className="w-3.5 h-3.5" />
          <span>{data?.total ?? '—'} results</span>
        </div>
      </div>

      {/* Vendor Grid / Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-[#065F46]" />
        </div>
      ) : data?.vendors?.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-[#E5E2D9] text-center">
          <Store className="w-10 h-10 text-[#A0AEC0] mx-auto mb-3" />
          <p className="text-sm text-[#667085]">No vendors match your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data?.vendors?.map((v: any) => (
            <div
              key={v.id}
              className={`bg-white rounded-2xl border shadow-xs overflow-hidden transition hover:shadow-md ${
                v.status === 'suspended' ? 'border-rose-200 opacity-80' : 'border-[#E5E2D9]'
              }`}
            >
              <div className="p-4 flex items-start gap-4">
                {/* Avatar */}
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#065F46] to-[#10B981] flex items-center justify-center text-white font-bold text-lg shrink-0">
                  {v.businessName?.charAt(0)}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-[#1F2933] truncate">{v.businessName}</h3>
                      <p className="text-xs text-[#667085]">{v.ownerName || v.name}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {v.verified ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                          <XCircle className="w-3 h-3" />
                          Pending
                        </span>
                      )}
                      {v.status === 'suspended' && (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                          Suspended
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-[#667085]">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{v.city}</span>
                    <span>{v.category}</span>
                    {v.rating && (
                      <span className="flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {parseFloat(v.rating).toFixed(1)}
                      </span>
                    )}
                  </div>
                  {v.phone && (
                    <div className="flex items-center gap-1 mt-0.5 text-[11px] text-[#667085]">
                      <Phone className="w-3 h-3" />
                      {v.phone}
                    </div>
                  )}
                </div>
              </div>

              {/* Stats row */}
              <div className="border-t border-[#F3F1EB] px-4 py-2.5 flex items-center gap-4 text-[11px] text-[#667085] bg-[#FAF9F6]/50">
                <span><strong className="text-[#1F2933]">{v.listingCount ?? 0}</strong> listings</span>
                <span><strong className="text-[#1F2933]">{v.bookingCount ?? 0}</strong> bookings</span>
                <span><strong className="text-[#1F2933] font-serif">{formatPKR(v.revenue ?? 0)}</strong> revenue</span>
              </div>

              {/* Action bar */}
              <div className="border-t border-[#F3F1EB] px-4 py-2.5 flex items-center justify-between">
                <Link
                  href={`/admin/vendors/${v.id}`}
                  className="flex items-center gap-1 text-[11px] font-bold text-[#065F46] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>360° Profile</span>
                </Link>
                <div className="flex items-center gap-2">
                  {!v.verified && (
                    <button
                      onClick={() => handleVerify(v.id, false)}
                      className="text-[11px] px-2.5 py-1 rounded-lg font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100"
                    >
                      <Shield className="w-3 h-3 inline mr-1" />
                      Verify
                    </button>
                  )}
                  {v.verified && (
                    <button
                      onClick={() => handleVerify(v.id, true)}
                      className="text-[11px] px-2.5 py-1 rounded-lg font-bold text-amber-700 bg-amber-50 border border-amber-200 hover:bg-amber-100"
                    >
                      <ShieldOff className="w-3 h-3 inline mr-1" />
                      Unverify
                    </button>
                  )}
                  <button
                    onClick={() => handleSuspend(v.id, v.status || 'active')}
                    className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border ${
                      v.status === 'suspended'
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                        : 'text-rose-700 bg-rose-50 border-rose-200 hover:bg-rose-100'
                    }`}
                  >
                    {v.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                  </button>
                </div>
              </div>

              {feedback && feedback.id === v.id && (
                <div className="px-4 py-2 bg-emerald-50 border-t border-emerald-200 text-[11px] text-emerald-900 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {feedback.msg}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-2 rounded-xl border border-[#E5E2D9] disabled:opacity-40 hover:bg-[#FAF9F6]"
          >
            <ChevronLeft className="w-4 h-4 text-[#667085]" />
          </button>
          <span className="text-xs text-[#667085] font-semibold">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="p-2 rounded-xl border border-[#E5E2D9] disabled:opacity-40 hover:bg-[#FAF9F6]"
          >
            <ChevronRight className="w-4 h-4 text-[#667085]" />
          </button>
        </div>
      )}
    </div>
  );
}
