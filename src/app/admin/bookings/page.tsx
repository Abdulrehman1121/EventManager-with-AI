'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import { formatPKR } from '@/lib/format';
import {
  Calendar, ShoppingBag, Repeat, Search, ChevronLeft, ChevronRight, Filter, Loader2, CheckCircle2,
} from 'lucide-react';

const SUB_TYPES = [
  { id: 'bookings', label: 'Bookings', icon: Calendar },
  { id: 'purchases', label: 'Product Orders', icon: ShoppingBag },
  { id: 'rentals', label: 'Rentals', icon: Repeat },
];

const BOOKING_STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
const PURCHASE_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'];
const RENTAL_STATUSES = ['pending', 'confirmed', 'active', 'returned', 'cancelled'];

function statusColor(s: string) {
  if (['confirmed', 'delivered', 'returned', 'completed'].includes(s)) return 'bg-emerald-100 text-emerald-800';
  if (['pending', 'processing'].includes(s)) return 'bg-amber-100 text-amber-800';
  if (['cancelled', 'returned'].includes(s)) return 'bg-rose-100 text-rose-800';
  if (['in_progress', 'active', 'shipped'].includes(s)) return 'bg-blue-100 text-blue-800';
  return 'bg-gray-100 text-gray-700';
}

export default function AdminBookingsPage() {
  const [type, setType] = useState<'bookings' | 'purchases' | 'rentals'>('bookings');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20', type });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (status) params.set('status', status);
      const res = await fetch(`/api/admin/transactions?${params.toString()}`);
      const json = await res.json();
      if (json.success) setData(json);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [type, page, debouncedSearch, status]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const entityType = type === 'bookings' ? 'booking' : type === 'purchases' ? 'purchase' : 'rental';
      const res = await fetch('/api/admin/transactions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, type: entityType, status: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback(json.message);
        setTimeout(() => setFeedback(null), 3000);
        fetchData();
      }
    } catch (err) { console.error(err); }
  };

  const totalPages = data ? Math.ceil(data.total / 20) : 1;
  const statusOptions = type === 'bookings' ? BOOKING_STATUSES : type === 'purchases' ? PURCHASE_STATUSES : RENTAL_STATUSES;

  const switchType = (t: typeof type) => {
    setType(t);
    setStatus('');
    setSearch('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif text-[#1F2933] flex items-center gap-2">
          <Calendar className="w-6 h-6 text-[#065F46]" />
          Bookings & Orders
        </h1>
        <p className="text-xs text-[#667085] mt-0.5">Manage all marketplace transactions</p>
      </div>

      {/* Type Tabs */}
      <div className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-[#E5E2D9] shadow-xs w-fit">
        {SUB_TYPES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => switchType(id as typeof type)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              type === id ? 'bg-[#065F46] text-white shadow-xs' : 'text-[#667085] hover:bg-[#FAF9F6]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Stats */}
      {data?.stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {type === 'bookings' && [
            { label: 'Total Bookings', value: data.stats.total },
            { label: 'Pending', value: data.stats.pending },
            { label: 'Confirmed', value: data.stats.confirmed },
            { label: 'GMV', value: formatPKR(data.stats.gmv || 0) },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs text-center">
              <span className="text-xl font-bold font-serif text-[#065F46] block">{value}</span>
              <span className="text-[10px] text-[#667085] font-bold uppercase tracking-wider">{label}</span>
            </div>
          ))}
          {type === 'purchases' && [
            { label: 'Total Orders', value: data.stats.total },
            { label: 'Pending', value: data.stats.pending },
            { label: 'Delivered', value: data.stats.completed },
            { label: 'Revenue', value: formatPKR(data.stats.gmv || 0) },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs text-center">
              <span className="text-xl font-bold font-serif text-[#065F46] block">{value}</span>
              <span className="text-[10px] text-[#667085] font-bold uppercase tracking-wider">{label}</span>
            </div>
          ))}
          {type === 'rentals' && [
            { label: 'Total Rentals', value: data.stats.total },
            { label: 'Active', value: data.stats.active },
            { label: 'Revenue', value: formatPKR(data.stats.gmv || 0) },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs text-center">
              <span className="text-xl font-bold font-serif text-[#065F46] block">{value}</span>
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
            placeholder="Search customer, vendor, ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5E2D9] text-xs outline-none focus:border-[#065F46]"
          />
        </div>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="px-3 py-2.5 rounded-xl border border-[#E5E2D9] text-xs outline-none focus:border-[#065F46] bg-white text-[#667085]"
        >
          <option value="">All Statuses</option>
          {statusOptions.map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
          ))}
        </select>
        <span className="text-xs text-[#667085] font-semibold">
          <Filter className="w-3.5 h-3.5 inline mr-1" />{data?.total ?? '—'} results
        </span>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          {feedback}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-[#065F46]" />
        </div>
      ) : data?.rows?.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-[#E5E2D9] text-center text-xs text-[#667085]">
          No {type} found matching your filters.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                  <th className="py-3 px-4 text-left">ID / Number</th>
                  <th className="py-3 px-4 text-left">Customer</th>
                  <th className="py-3 px-4 text-left">Vendor</th>
                  {type !== 'bookings' && <th className="py-3 px-4 text-left">Item</th>}
                  {type === 'bookings' && <th className="py-3 px-4 text-left">Event Date</th>}
                  {type === 'rentals' && <th className="py-3 px-4 text-left">Period</th>}
                  <th className="py-3 px-4 text-left">Amount</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-left">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EB]">
                {data?.rows?.map((row: any) => {
                  const amount = type === 'bookings' ? row.total_amount : type === 'purchases' ? row.total_price : row.total_amount;
                  const currentStatus = type === 'bookings' ? row.status : type === 'purchases' ? row.order_status : row.rental_status;
                  const entityId = type === 'bookings' ? row.id : type === 'purchases' ? row.order_number : row.rental_number;
                  return (
                    <tr key={row.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-3 px-4 font-mono text-[10px] text-[#667085]">{entityId?.toString().slice(-10)}</td>
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{row.customerName}</td>
                      <td className="py-3 px-4 text-[#667085]">{row.vendorName}</td>
                      {type !== 'bookings' && (
                        <td className="py-3 px-4 text-[#667085] max-w-[140px] truncate">{row.itemTitle}</td>
                      )}
                      {type === 'bookings' && (
                        <td className="py-3 px-4 text-[#667085]">{row.event_date}</td>
                      )}
                      {type === 'rentals' && (
                        <td className="py-3 px-4 text-[#667085]">{row.start_date} → {row.end_date}</td>
                      )}
                      <td className="py-3 px-4 font-bold font-serif">{formatPKR(amount)}</td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusColor(currentStatus)}`}>
                          {currentStatus?.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={currentStatus}
                          onChange={(e) => handleStatusChange(row.id, e.target.value)}
                          className="text-[11px] px-2 py-1 rounded-lg border border-[#E5E2D9] bg-white text-[#667085] outline-none"
                        >
                          {statusOptions.map((s) => (
                            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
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
    </div>
  );
}
