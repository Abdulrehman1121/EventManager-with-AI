'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import { formatPKR } from '@/lib/format';
import {
  FileText, Search, ChevronLeft, ChevronRight, Filter, Loader2,
} from 'lucide-react';

function statusBadge(s: string) {
  if (s === 'paid') return 'bg-emerald-100 text-emerald-800';
  if (s === 'partial') return 'bg-amber-100 text-amber-800';
  return 'bg-rose-100 text-rose-800';
}

export default function AdminInvoicesPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (status) params.set('status', status);
      const res = await fetch(`/api/admin/invoices?${params.toString()}`);
      const json = await res.json();
      if (json.success) setData(json);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [page, debouncedSearch, status]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totalPages = data ? Math.ceil(data.total / 20) : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif text-[#1F2933] flex items-center gap-2">
          <FileText className="w-6 h-6 text-[#065F46]" />
          Invoices & Payments
        </h1>
        <p className="text-xs text-[#667085] mt-0.5">Platform-wide invoice ledger and financial tracking</p>
      </div>

      {/* Financial Stats */}
      {data?.stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Invoices', value: data.stats.total, accent: 'text-[#1F2933]' },
            { label: 'Total Revenue', value: formatPKR(data.stats.totalRevenue || 0), accent: 'text-[#065F46]' },
            { label: 'Collected', value: formatPKR(data.stats.totalCollected || 0), accent: 'text-emerald-700' },
            { label: 'Outstanding', value: formatPKR(data.stats.totalOutstanding || 0), accent: 'text-rose-700' },
            { label: 'Paid', value: data.stats.paid, accent: 'text-emerald-700' },
            { label: 'Partial / Unpaid', value: `${data.stats.partial} / ${data.stats.unpaid}`, accent: 'text-amber-700' },
          ].map(({ label, value, accent }) => (
            <div key={label} className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs text-center">
              <span className={`text-lg font-bold font-serif block ${accent}`}>{value}</span>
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
            placeholder="Invoice number, customer, vendor…"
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
          <option value="">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <span className="text-xs text-[#667085] font-semibold">
          <Filter className="w-3.5 h-3.5 inline mr-1" />{data?.total ?? '—'} results
        </span>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-[#065F46]" />
        </div>
      ) : data?.invoices?.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-[#E5E2D9] text-center text-xs text-[#667085]">
          No invoices found matching your filters.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                  <th className="py-3 px-4 text-left">Invoice No.</th>
                  <th className="py-3 px-4 text-left">Type</th>
                  <th className="py-3 px-4 text-left">Customer</th>
                  <th className="py-3 px-4 text-left">Vendor</th>
                  <th className="py-3 px-4 text-left">Total</th>
                  <th className="py-3 px-4 text-left">Paid</th>
                  <th className="py-3 px-4 text-left">Balance</th>
                  <th className="py-3 px-4 text-left">Status</th>
                  <th className="py-3 px-4 text-left">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1EB]">
                {data?.invoices?.map((inv: any) => (
                  <tr key={inv.id} className="hover:bg-[#FAF9F6]/60">
                    <td className="py-3 px-4 font-mono text-[10px] text-[#065F46] font-bold">{inv.invoice_number}</td>
                    <td className="py-3 px-4 text-[#667085] capitalize">{inv.order_type}</td>
                    <td className="py-3 px-4 font-semibold text-[#1F2933]">{inv.customerName}</td>
                    <td className="py-3 px-4 text-[#667085]">{inv.vendorName}</td>
                    <td className="py-3 px-4 font-bold font-serif">{formatPKR(inv.total_amount)}</td>
                    <td className="py-3 px-4 text-emerald-700 font-semibold">{formatPKR(inv.paid_amount)}</td>
                    <td className="py-3 px-4 text-rose-700 font-semibold">{formatPKR(inv.balance_due)}</td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBadge(inv.payment_status)}`}>
                        {inv.payment_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#667085]">{new Date(inv.created_at).toLocaleDateString()}</td>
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
    </div>
  );
}
