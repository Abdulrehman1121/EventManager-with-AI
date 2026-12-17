'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import { formatPKR } from '@/lib/format';
import {
  RotateCcw, Search, Filter, Loader2, CheckCircle2, AlertCircle, Clock,
  DollarSign, User, FileText, Check, X, ShieldAlert
} from 'lucide-react';

interface Refund {
  id: string;
  orderType: string;
  orderId: string;
  invoiceId?: string;
  customerId: string;
  customerName: string;
  amount: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export default function AdminRefundsPage() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchRefunds = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=refunds');
      const json = await res.json();
      if (json.success && json.refunds) {
        setRefunds(json.refunds);
      }
    } catch (err) {
      console.error('Failed to load refunds:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRefunds();
  }, [fetchRefunds]);

  const handleUpdateRefund = async (refundId: string, status: string, notes?: string) => {
    try {
      setUpdatingId(refundId);
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_refund',
          refundId,
          status,
          notes,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback(json.message || `Refund set to ${status}`);
        setTimeout(() => setFeedback(null), 3000);
        fetchRefunds();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredRefunds = refunds.filter((r) => {
    const matchesSearch =
      r.customerName.toLowerCase().includes(search.toLowerCase()) ||
      r.orderId.toLowerCase().includes(search.toLowerCase()) ||
      r.reason.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const pendingCount = refunds.filter((r) => r.status === 'pending').length;
  const approvedCount = refunds.filter((r) => r.status === 'approved' || r.status === 'processed').length;
  const processedSum = refunds.filter((r) => r.status === 'processed').reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Refunds & Cancellation Disputes
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Financial Escrow
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Arbitrate customer return requests, vendor cancellations, and security deposit returns.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Claims</p>
          <p className="text-2xl font-bold font-serif text-gray-900 mt-1">{refunds.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Pending Review</p>
          <p className="text-2xl font-bold font-serif text-amber-700 mt-1">{pendingCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Approved / Processed</p>
          <p className="text-2xl font-bold font-serif text-emerald-700 mt-1">{approvedCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-[#065F46] uppercase tracking-wider">Refunded GMV</p>
          <p className="text-2xl font-bold font-serif text-[#065F46] mt-1">{formatPKR(processedSum)}</p>
        </div>
      </div>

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
            placeholder="Search by customer, order #, reason..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          >
            <option value="all">All Claims</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="processed">Processed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
            <p className="text-xs text-gray-500">Loading refund claims...</p>
          </div>
        ) : filteredRefunds.length === 0 ? (
          <div className="p-12 text-center">
            <RotateCcw className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No refund claims on file</p>
            <p className="text-xs text-gray-400 mt-1">Buyer return disputes and deposit claims will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-700">
              <thead className="bg-[#FAF9F6] text-gray-600 font-semibold uppercase text-[10px] tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Claim & Date</th>
                  <th className="px-4 py-3">Customer & Order Ref</th>
                  <th className="px-4 py-3">Claim Amount</th>
                  <th className="px-4 py-3">Reason / Details</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Arbitration Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredRefunds.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-mono font-bold text-gray-900">{r.id}</div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {new Date(r.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-bold text-gray-900 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-gray-400" />
                        <span>{r.customerName}</span>
                      </div>
                      <p className="text-[11px] text-[#065F46] font-mono mt-0.5">
                        {r.orderType}: {r.orderId}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-bold text-rose-700 text-sm">
                        {formatPKR(r.amount)}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top max-w-xs">
                      <p className="text-gray-800 leading-relaxed font-medium">{r.reason}</p>
                      {r.notes && (
                        <p className="text-[11px] text-gray-500 mt-1 italic">Admin Note: {r.notes}</p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        r.status === 'pending'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : r.status === 'approved'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : r.status === 'processed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {r.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {r.status === 'pending' && (
                          <>
                            <button
                              disabled={updatingId === r.id}
                              onClick={() => handleUpdateRefund(r.id, 'approved', 'Approved by Super Admin')}
                              className="px-2.5 py-1 text-xs font-semibold rounded bg-blue-50 text-blue-700 hover:bg-blue-100"
                            >
                              Approve
                            </button>
                            <button
                              disabled={updatingId === r.id}
                              onClick={() => handleUpdateRefund(r.id, 'rejected', 'Declined per terms of service')}
                              className="px-2.5 py-1 text-xs font-semibold rounded bg-rose-50 text-rose-700 hover:bg-rose-100"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {r.status === 'approved' && (
                          <button
                            disabled={updatingId === r.id}
                            onClick={() => handleUpdateRefund(r.id, 'processed', 'Funds disbursed via Bank Transfer / JazzCash')}
                            className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          >
                            Mark Disbursed
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
