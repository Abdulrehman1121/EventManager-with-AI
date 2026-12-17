'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import { formatPKR } from '@/lib/format';
import {
  Repeat, Search, ChevronLeft, ChevronRight, Filter, Loader2, CheckCircle2,
  Calendar, Shield, AlertTriangle, User, Hash, Clock
} from 'lucide-react';

const RENTAL_STATUSES = ['pending', 'confirmed', 'active', 'returned', 'cancelled'];

function statusBadge(s: string) {
  switch (s) {
    case 'active':
      return { bg: 'bg-blue-50 text-blue-700 border-blue-200', label: 'Active In-Field' };
    case 'returned':
      return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Returned & Inspected' };
    case 'confirmed':
      return { bg: 'bg-purple-50 text-purple-700 border-purple-200', label: 'Confirmed' };
    case 'pending':
      return { bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Pending Dispatch' };
    case 'cancelled':
      return { bg: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Cancelled' };
    default:
      return { bg: 'bg-gray-50 text-gray-700 border-gray-200', label: s };
  }
}

export default function AdminRentalsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchRentals = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20', type: 'rentals' });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (status) params.set('status', status);
      const res = await fetch(`/api/admin/transactions?${params.toString()}`);
      const json = await res.json();
      if (json.success) setData(json);
    } catch (err) {
      console.error('Failed to load rentals:', err);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status]);

  useEffect(() => {
    fetchRentals();
  }, [fetchRentals]);

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/admin/transactions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type: 'rental', status: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback(`Rental status updated to ${newStatus}`);
        setTimeout(() => setFeedback(null), 3000);
        fetchRentals();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const stats = data?.stats || {};
  const rows = data?.rows || [];
  const totalPages = data ? Math.ceil(data.total / 20) : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Equipment & Wardrobe Rentals
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Full Lifecycle
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Bridal dresses, stage equipment, sound systems, sound staging, and security deposit management.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Rentals</p>
          <p className="text-2xl font-bold font-serif text-gray-900 mt-1">{stats.total || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Active In-Field</p>
          <p className="text-2xl font-bold font-serif text-blue-700 mt-1">{stats.active || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Total GMV</p>
          <p className="text-2xl font-bold font-serif text-emerald-700 mt-1">{formatPKR(stats.gmv || 0)}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-[#065F46] uppercase tracking-wider">Est. Commissions</p>
          <p className="text-2xl font-bold font-serif text-[#065F46] mt-1">{formatPKR(Math.round((stats.gmv || 0) * 0.05))}</p>
        </div>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by rental #, customer, item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          >
            <option value="">All Statuses</option>
            {RENTAL_STATUSES.map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
            <p className="text-xs text-gray-500">Loading rentals...</p>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center">
            <Repeat className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No rental records found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-700">
              <thead className="bg-[#FAF9F6] text-gray-600 font-semibold uppercase text-[10px] tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Rental #</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Rental Item & Vendor</th>
                  <th className="px-4 py-3">Duration & Dates</th>
                  <th className="px-4 py-3">Financials & Deposit</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row: any) => {
                  const badge = statusBadge(row.rentalStatus || 'pending');
                  return (
                    <tr key={row.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-mono font-bold text-gray-900 flex items-center gap-1">
                          <Hash className="w-3.5 h-3.5 text-[#065F46]" />
                          <span>{row.rentalNumber || row.id}</span>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          {row.createdAt ? new Date(row.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-semibold text-gray-900 flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-gray-400" />
                          <span>{row.customerName || 'Anonymous Customer'}</span>
                        </div>
                        <p className="text-[11px] text-gray-500">{row.customerPhone}</p>
                      </td>

                      <td className="px-4 py-3.5 align-top max-w-[200px]">
                        <div className="font-semibold text-gray-900 truncate">{row.itemTitle}</div>
                        <p className="text-[11px] text-[#065F46] font-medium">{row.vendorName}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">Qty: {row.quantity || 1} &bull; {row.category}</p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-semibold text-gray-800 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          <span>{row.durationDays || 1} Days</span>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {row.startDate ? new Date(row.startDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' }) : '—'} &rarr;{' '}
                          {row.endDate ? new Date(row.endDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' }) : '—'}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-bold text-[#1F2933] text-sm">
                          {formatPKR(row.totalAmount || 0)}
                        </div>
                        <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                          Deposit: {formatPKR(row.securityDeposit || 0)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.bg}`}>
                          {badge.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <select
                          disabled={updatingId === row.id}
                          value={row.rentalStatus || 'pending'}
                          onChange={(e) => handleStatusUpdate(row.id, e.target.value)}
                          className="text-xs px-2 py-1 border border-gray-200 rounded-md bg-white hover:border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#065F46]"
                        >
                          {RENTAL_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st.charAt(0).toUpperCase() + st.slice(1)}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600 bg-[#FAF9F6]">
            <span>Page {page} of {totalPages} ({data.total} total rentals)</span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border rounded bg-white hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 border rounded bg-white hover:bg-gray-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
