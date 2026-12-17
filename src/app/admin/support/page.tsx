'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Headphones, Search, Filter, Loader2, CheckCircle2, AlertCircle, Clock,
  MessageSquare, User, Mail, Phone, ExternalLink, ShieldCheck, X, FileText
} from 'lucide-react';

interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  inquiryType: string;
  subject: string;
  message: string;
  status: 'new' | 'in_progress' | 'resolved' | 'closed';
  referenceNumber: string;
  assignedAdmin?: string;
  internalNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

export default function AdminSupportPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState<Inquiry | null>(null);
  const [internalNotesInput, setInternalNotesInput] = useState('');
  const [assignedAdminInput, setAssignedAdminInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchInquiries = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin?view=support');
      const json = await res.json();
      if (json.success && json.inquiries) {
        setInquiries(json.inquiries);
      }
    } catch (err) {
      console.error('Failed to load support inquiries:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  const handleUpdateTicket = async (ticketId: string, newStatus: string, notes?: string, admin?: string) => {
    try {
      setSaving(true);
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_support_ticket',
          ticketId,
          status: newStatus,
          internalNotes: notes !== undefined ? notes : internalNotesInput,
          assignedAdmin: admin !== undefined ? admin : assignedAdminInput,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback(json.message || 'Support ticket updated');
        setTimeout(() => setFeedback(null), 3500);
        await fetchInquiries();
        if (selectedTicket && selectedTicket.id === ticketId) {
          setSelectedTicket((prev) => prev ? {
            ...prev,
            status: newStatus as any,
            internalNotes: notes !== undefined ? notes : internalNotesInput,
            assignedAdmin: admin !== undefined ? admin : assignedAdminInput,
          } : null);
        }
      }
    } catch (err) {
      console.error('Failed to update ticket:', err);
    } finally {
      setSaving(false);
    }
  };

  const openTicketModal = (ticket: Inquiry) => {
    setSelectedTicket(ticket);
    setInternalNotesInput(ticket.internalNotes || '');
    setAssignedAdminInput(ticket.assignedAdmin || '');
  };

  const filteredInquiries = inquiries.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.email.toLowerCase().includes(search.toLowerCase()) ||
      t.phone.includes(search) ||
      t.subject.toLowerCase().includes(search.toLowerCase()) ||
      t.referenceNumber.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalCount = inquiries.length;
  const newCount = inquiries.filter((t) => t.status === 'new').length;
  const inProgressCount = inquiries.filter((t) => t.status === 'in_progress').length;
  const resolvedCount = inquiries.filter((t) => t.status === 'resolved' || t.status === 'closed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Support CRM & Customer Relations
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Live Desk
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Inquiries, dispute resolutions, customer assistance, and platform helpline escalations.
          </p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Tickets</p>
          <p className="text-2xl font-bold font-serif text-gray-900 mt-1">{totalCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-rose-600 uppercase tracking-wider">New / Awaiting Review</p>
          <p className="text-2xl font-bold font-serif text-rose-700 mt-1">{newCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">In Progress</p>
          <p className="text-2xl font-bold font-serif text-amber-700 mt-1">{inProgressCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs">
          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Resolved / Closed</p>
          <p className="text-2xl font-bold font-serif text-emerald-700 mt-1">{resolvedCount}</p>
        </div>
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tickets by name, phone, ref #..."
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
            <option value="all">All Statuses ({totalCount})</option>
            <option value="new">New ({newCount})</option>
            <option value="in_progress">In Progress ({inProgressCount})</option>
            <option value="resolved">Resolved ({resolvedCount})</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {/* Tickets List */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="w-6 h-6 text-[#065F46] animate-spin" />
            <p className="text-xs text-gray-500">Loading support inquiries...</p>
          </div>
        ) : filteredInquiries.length === 0 ? (
          <div className="p-12 text-center">
            <Headphones className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-gray-700">No support tickets found</p>
            <p className="text-xs text-gray-400 mt-1">There are no inquiries matching your filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-700">
              <thead className="bg-[#FAF9F6] text-gray-600 font-semibold uppercase text-[10px] tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Reference & Date</th>
                  <th className="px-4 py-3">Customer Details</th>
                  <th className="px-4 py-3">Subject & Preview</th>
                  <th className="px-4 py-3">Inquiry Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredInquiries.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-mono font-bold text-gray-900">{t.referenceNumber}</div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {new Date(t.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-gray-900 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-gray-400" />
                        <span>{t.name}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3 text-gray-400" />
                        <span>{t.email}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-gray-400" />
                        <span>{t.phone}</span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 align-top max-w-xs">
                      <div className="font-semibold text-gray-900 truncate">{t.subject}</div>
                      <p className="text-[11px] text-gray-500 line-clamp-2 mt-0.5">{t.message}</p>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-700 capitalize">
                        {t.inquiryType.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        t.status === 'new'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : t.status === 'in_progress'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        {t.status === 'new' && <AlertCircle className="w-3 h-3" />}
                        {t.status === 'in_progress' && <Clock className="w-3 h-3" />}
                        {(t.status === 'resolved' || t.status === 'closed') && <CheckCircle2 className="w-3 h-3" />}
                        <span className="capitalize">{t.status.replace('_', ' ')}</span>
                      </span>
                      {t.assignedAdmin && (
                        <p className="text-[10px] text-gray-400 mt-1">Assigned: {t.assignedAdmin}</p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top text-right">
                      <button
                        onClick={() => openTicketModal(t)}
                        className="px-3 py-1.5 bg-[#065F46] hover:bg-[#044E39] text-white rounded-md text-xs font-medium transition-colors"
                      >
                        Manage Ticket
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ticket Details & Resolution Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-[#FAF9F6]">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#065F46] bg-[#065F46]/10 px-2 py-0.5 rounded">
                  Ref #{selectedTicket.referenceNumber}
                </span>
                <h3 className="font-serif font-bold text-lg text-gray-900 mt-1">
                  {selectedTicket.subject}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Customer Box */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-bold text-gray-900 text-sm">{selectedTicket.name}</p>
                  <p className="text-gray-500 mt-0.5">{selectedTicket.email} &bull; {selectedTicket.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://wa.me/${selectedTicket.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 bg-[#25D366] text-white rounded-lg text-xs font-semibold hover:bg-[#20ba59] transition-colors flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={`mailto:${selectedTicket.email}?subject=Re:%20${encodeURIComponent(selectedTicket.subject)}`}
                    className="px-2.5 py-1.5 bg-gray-200 text-gray-800 rounded-lg text-xs font-semibold hover:bg-gray-300 transition-colors flex items-center gap-1"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </a>
                </div>
              </div>

              {/* Message Body */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Customer Message:
                </label>
                <div className="mt-1 p-3.5 bg-white rounded-xl border border-gray-200 text-xs text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {selectedTicket.message}
                </div>
              </div>

              {/* Status Selector */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Resolution Status:
                </label>
                <div className="mt-1.5 grid grid-cols-4 gap-2 text-xs">
                  {(['new', 'in_progress', 'resolved', 'closed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleUpdateTicket(selectedTicket.id, st)}
                      className={`py-2 px-3 rounded-lg border font-semibold text-center transition-all ${
                        selectedTicket.status === st
                          ? 'border-[#065F46] bg-[#065F46] text-white shadow-xs'
                          : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {st === 'new' && 'New'}
                      {st === 'in_progress' && 'In Progress'}
                      {st === 'resolved' && 'Resolved'}
                      {st === 'closed' && 'Closed'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Assigned Staff */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Assigned Administrator:
                </label>
                <input
                  type="text"
                  placeholder="e.g. Super Admin Mehfilo"
                  value={assignedAdminInput}
                  onChange={(e) => setAssignedAdminInput(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                />
              </div>

              {/* Internal Notes */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Internal Escalation & Resolution Notes:
                </label>
                <textarea
                  rows={3}
                  placeholder="Record resolution summary, refund references, vendor contact dates..."
                  value={internalNotesInput}
                  onChange={(e) => setInternalNotesInput(e.target.value)}
                  className="mt-1 w-full p-3 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#065F46]"
                />
              </div>
            </div>

            <div className="p-4 bg-[#FAF9F6] border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleUpdateTicket(selectedTicket.id, selectedTicket.status)}
                className="px-5 py-2 bg-[#065F46] hover:bg-[#044E39] text-white rounded-lg text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Notes</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
