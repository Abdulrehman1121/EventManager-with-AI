'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { formatPKR } from '@/lib/format';
import {
  List, Search, ChevronLeft, ChevronRight, Filter,
  Eye, Trash2, CheckCircle2, XCircle, Loader2, Globe, EyeOff, AlertTriangle,
} from 'lucide-react';

const TYPE_OPTIONS = ['All Types', 'service', 'product', 'rental'];
const STATUS_OPTIONS = ['All Statuses', 'published', 'draft', 'suspended'];

export default function AdminListingsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ id: string; msg: string; ok: boolean } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (type) params.set('type', type);
      if (status) params.set('status', status);
      const res = await fetch(`/api/admin/listings?${params.toString()}`);
      const json = await res.json();
      if (json.success) setData(json);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page, debouncedSearch, type, status]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch('/api/admin/listings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      const json = await res.json();
      setFeedback({ id, msg: json.message, ok: json.success });
      setTimeout(() => setFeedback(null), 3000);
      if (json.success) fetchData();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/listings?id=${id}`, { method: 'DELETE' });
      const json = await res.json();
      setFeedback({ id, msg: json.message, ok: json.success });
      setConfirmDelete(null);
      setTimeout(() => setFeedback(null), 3000);
      if (json.success) fetchData();
    } catch (err) { console.error(err); }
  };

  const totalPages = data ? Math.ceil(data.total / 20) : 1;

  const typeColor = (t: string) => {
    switch (t) {
      case 'service': return 'bg-blue-50 text-blue-700';
      case 'product': return 'bg-purple-50 text-purple-700';
      case 'rental': return 'bg-amber-50 text-amber-700';
      default: return 'bg-[#FAF9F6] text-[#667085]';
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case 'published': return 'bg-emerald-100 text-emerald-800';
      case 'draft': return 'bg-gray-100 text-gray-700';
      case 'suspended': return 'bg-rose-100 text-rose-800';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#1F2933] flex items-center gap-2">
            <List className="w-6 h-6 text-[#065F46]" />
            Marketplace Listings
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            {data ? `${data.total} listings across all vendors` : 'Loading listings…'}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      {data?.stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: 'Total', value: data.stats.total, accent: 'text-[#1F2933]' },
            { label: 'Published', value: data.stats.published, accent: 'text-emerald-700' },
            { label: 'Drafts', value: data.stats.draft, accent: 'text-gray-700' },
            { label: 'Suspended', value: data.stats.suspended, accent: 'text-rose-700' },
            { label: 'Services', value: data.stats.services, accent: 'text-blue-700' },
            { label: 'Products', value: data.stats.products, accent: 'text-purple-700' },
            { label: 'Rentals', value: data.stats.rentals, accent: 'text-amber-700' },
          ].map(({ label, value, accent }) => (
            <div key={label} className="bg-white p-3 rounded-2xl border border-[#E5E2D9] shadow-xs text-center">
              <span className={`text-xl font-bold font-serif block ${accent}`}>{value}</span>
              <span className="text-[10px] text-[#667085] font-bold uppercase tracking-wider">{label}</span>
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
            placeholder="Search listings, vendors, cities…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5E2D9] text-xs outline-none focus:border-[#065F46]"
          />
        </div>
        <select
          value={type}
          onChange={(e) => { setType(e.target.value); setPage(1); }}
          className="px-3 py-2.5 rounded-xl border border-[#E5E2D9] text-xs outline-none focus:border-[#065F46] bg-white text-[#667085]"
        >
          {TYPE_OPTIONS.map((t) => (
            <option key={t} value={t === 'All Types' ? '' : t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="px-3 py-2.5 rounded-xl border border-[#E5E2D9] text-xs outline-none focus:border-[#065F46] bg-white text-[#667085]"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s === 'All Statuses' ? '' : s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <div className="flex items-center gap-1 text-xs text-[#667085]">
          <Filter className="w-3.5 h-3.5" />
          <span>{data?.total ?? '—'} results</span>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-[#065F46]" />
        </div>
      ) : data?.listings?.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-[#E5E2D9] text-center">
          <List className="w-10 h-10 text-[#A0AEC0] mx-auto mb-3" />
          <p className="text-sm text-[#667085]">No listings match your filters.</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                  <th className="py-3 px-4 text-left">Listing</th>
                  <th className="py-3 px-4 text-left">Vendor</th>
                  <th className="py-3 px-4 text-left">Type</th>
                  <th className="py-3 px-4 text-left">Price</th>
                  <th className="py-3 px-4 text-left">City</th>
                  <th className="py-3 px-4 text-left">Bookings</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-left">Added</th>
                  <th className="py-3 px-4 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EB]">
                {data?.listings?.map((l: any) => (
                  <tr key={l.id} className="hover:bg-[#FAF9F6]/60 group">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {l.images?.[0] ? (
                          <img src={l.images[0]} alt="" className="w-9 h-9 rounded-lg object-cover border border-[#E5E2D9]" />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-[#FAF9F6] border border-[#E5E2D9] flex items-center justify-center">
                            <List className="w-4 h-4 text-[#A0AEC0]" />
                          </div>
                        )}
                        <span className="font-bold text-[#1F2933] max-w-[160px] truncate">{l.title}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Link href={`/admin/vendors/${l.vendorId}`} className="text-[#065F46] font-semibold hover:underline truncate max-w-[100px] block">
                        {l.vendorName}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${typeColor(l.listing_type)}`}>
                        {l.listing_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold font-serif text-[#1F2933]">{formatPKR(l.price)}</td>
                    <td className="py-3 px-4 text-[#667085]">{l.city}</td>
                    <td className="py-3 px-4 text-[#667085]">{l.bookingCount + l.orderCount}</td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusColor(l.status)}`}>
                        {l.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#667085]">{new Date(l.created_at).toLocaleDateString()}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        {/* Publish / Unpublish */}
                        {l.status !== 'published' && (
                          <button
                            onClick={() => handleStatusChange(l.id, 'published')}
                            title="Publish"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 border border-transparent hover:border-emerald-200"
                          >
                            <Globe className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {l.status === 'published' && (
                          <button
                            onClick={() => handleStatusChange(l.id, 'suspended')}
                            title="Suspend"
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => setConfirmDelete(l.id)}
                          title="Delete"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {feedback && feedback.id === l.id && (
                        <span className={`text-[10px] font-bold mt-1 block ${feedback.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {feedback.msg}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-xl border border-[#E5E2D9] disabled:opacity-40 hover:bg-[#FAF9F6]">
            <ChevronLeft className="w-4 h-4 text-[#667085]" />
          </button>
          <span className="text-xs text-[#667085] font-semibold">Page {page} of {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-xl border border-[#E5E2D9] disabled:opacity-40 hover:bg-[#FAF9F6]">
            <ChevronRight className="w-4 h-4 text-[#667085]" />
          </button>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-rose-200 shadow-2xl text-center space-y-4">
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
            <h3 className="text-base font-bold font-serif text-[#1F2933]">Delete Listing?</h3>
            <p className="text-xs text-[#667085]">This action is permanent and cannot be undone. All associated bookings and orders will remain in the system.</p>
            <div className="flex items-center gap-3 justify-center">
              <button onClick={() => setConfirmDelete(null)} className="px-5 py-2 rounded-xl border border-[#E5E2D9] text-xs font-bold text-[#667085]">
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
