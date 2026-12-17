'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import { formatPKR } from '@/lib/format';
import {
  FileText, Search, ChevronLeft, ChevronRight, Filter, Loader2, CheckCircle2,
  Calendar, User, DollarSign, Clock, MessageSquare, Phone
} from 'lucide-react';

export default function AdminQuotesPage() {
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedQuote, setSelectedQuote] = useState<any | null>(null);
  const [quotationAmountInput, setQuotationAmountInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchQuotes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=bookings');
      const json = await res.json();
      if (json.success && json.bookings) {
        // Filter for quotes or bookings with quotation requests
        const filtered = json.bookings.filter((b: any) =>
          b.type === 'quotation' ||
          b.status === 'inquiry_submitted' ||
          b.status === 'vendor_responded' ||
          b.quotationAmount > 0
        );
        setQuotes(filtered);
      }
    } catch (err) {
      console.error('Failed to load quotes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuotes();
  }, [fetchQuotes]);

  const handleUpdateQuote = async (bookingId: string, status: string) => {
    try {
      setSaving(true);
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_booking',
          bookingId,
          status,
          quotationAmount: quotationAmountInput ? Number(quotationAmountInput) : undefined,
          notes: notesInput || undefined,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback(json.message || 'Quotation updated successfully');
        setTimeout(() => setFeedback(null), 3000);
        setSelectedQuote(null);
        fetchQuotes();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const openQuoteModal = (quote: any) => {
    setSelectedQuote(quote);
    setQuotationAmountInput(quote.quotationAmount ? String(quote.quotationAmount) : String(quote.totalAmount || ''));
    setNotesInput(quote.notes || quote.quotationNotes || '');
  };

  const filteredQuotes = quotes.filter((q) =>
    (q.customerName && q.customerName.toLowerCase().includes(search.toLowerCase())) ||
    (q.itemTitle && q.itemTitle.toLowerCase().includes(search.toLowerCase())) ||
    (q.id && q.id.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Bespoke Quotations & Inquiries
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Deal Desk
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Custom wedding packages, corporate catering requests, and vendor negotiation moderation.
          </p>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Quotations</p>
          <p className="text-2xl font-bold font-serif text-gray-900 mt-1">{quotes.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Awaiting Vendor</p>
          <p className="text-2xl font-bold font-serif text-amber-700 mt-1">
            {quotes.filter((q) => q.status === 'inquiry_submitted').length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Vendor Quoted</p>
          <p className="text-2xl font-bold font-serif text-blue-700 mt-1">
            {quotes.filter((q) => q.status === 'vendor_responded').length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Accepted / Booked</p>
          <p className="text-2xl font-bold font-serif text-emerald-700 mt-1">
            {quotes.filter((q) => q.status === 'confirmed' || q.status === 'completed').length}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Search */}
      <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by customer, service or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
            <p className="text-xs text-gray-500">Loading custom quotation requests...</p>
          </div>
        ) : filteredQuotes.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No quotation requests found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-700">
              <thead className="bg-[#FAF9F6] text-gray-600 font-semibold uppercase text-[10px] tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Quote ID & Date</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Service & Event Details</th>
                  <th className="px-4 py-3">Proposed Value</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredQuotes.map((q) => (
                  <tr key={q.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-mono font-bold text-gray-900">{q.id}</div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {q.createdAt ? new Date(q.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-gray-900 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-gray-400" />
                        <span>{q.customerName || 'Customer'}</span>
                      </div>
                      <p className="text-[11px] text-gray-500">{q.customerPhone}</p>
                    </td>

                    <td className="px-4 py-3.5 align-top max-w-xs">
                      <div className="font-semibold text-gray-900 truncate">{q.itemTitle}</div>
                      <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-0.5">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        <span>Event: {q.eventDate || 'TBD'} &bull; {q.guestsCount || 0} Guests</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-bold text-[#065F46] text-sm">
                        {q.quotationAmount ? formatPKR(q.quotationAmount) : formatPKR(q.totalAmount || 0)}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 capitalize">
                        {q.status.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <button
                        onClick={() => openQuoteModal(q)}
                        className="px-3 py-1.5 bg-[#065F46] hover:bg-[#044E39] text-white rounded-md text-xs font-semibold transition-colors"
                      >
                        Review & Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quote Adjustment Modal */}
      {selectedQuote && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-200 overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-[#FAF9F6]">
              <h3 className="font-serif font-bold text-lg text-gray-900">
                Manage Quotation #{selectedQuote.id}
              </h3>
              <button
                onClick={() => setSelectedQuote(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-700"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <p className="font-bold text-gray-700">Service: {selectedQuote.itemTitle}</p>
                <p className="text-gray-500 mt-0.5">Customer: {selectedQuote.customerName} ({selectedQuote.customerPhone})</p>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Approved Quotation Amount (PKR)</label>
                <input
                  type="number"
                  value={quotationAmountInput}
                  onChange={(e) => setQuotationAmountInput(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Negotiation Notes & Scope Breakdown</label>
                <textarea
                  rows={3}
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="Items included, payment terms, hall setup time..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                />
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateQuote(selectedQuote.id, 'vendor_responded')}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold"
                >
                  Send Quote to Customer
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleUpdateQuote(selectedQuote.id, 'confirmed')}
                  className="flex-1 py-2 bg-[#065F46] hover:bg-[#044E39] text-white rounded-lg font-bold"
                >
                  Confirm & Book Deal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
