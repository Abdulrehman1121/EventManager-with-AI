'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { formatPKR } from '@/lib/format';
import {
  ArrowLeft,
  Users,
  Calendar,
  ShoppingBag,
  Repeat,
  FileText,
  Sparkles,
  Headphones,
  History,
  Edit,
  UserX,
  UserCheck,
  Mail,
  Phone,
  MapPin,
  Shield,
  Store,
  Loader2,
  CheckCircle2,
  X,
} from 'lucide-react';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Users },
  { id: 'bookings', label: 'Bookings', icon: Calendar },
  { id: 'purchases', label: 'Purchases', icon: ShoppingBag },
  { id: 'rentals', label: 'Rentals', icon: Repeat },
  { id: 'invoices', label: 'Invoices', icon: FileText },
  { id: 'events', label: 'Events & Plans', icon: Sparkles },
  { id: 'support', label: 'Support', icon: Headphones },
  { id: 'activity', label: 'Activity Log', icon: History },
];

export default function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/users/${id}`);
      const json = await res.json();
      if (json.success) {
        setData(json);
        setEditData({ ...json.user });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchData();
  }, [id]);

  const handleToggleSuspend = async () => {
    if (!data?.user) return;
    const newStatus = data.user.status === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'suspend_user', targetUserId: id, status: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback(json.message);
        setTimeout(() => setFeedback(null), 3000);
        fetchData();
      }
    } catch (err) { console.error(err); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_user',
          targetUserId: id,
          name: editData.name,
          phone: editData.phone,
          city: editData.city,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback('Profile updated successfully');
        setEditMode(false);
        setTimeout(() => setFeedback(null), 3000);
        fetchData();
      }
    } catch (err) { console.error(err); } finally { setSaving(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="w-8 h-8 animate-spin text-[#065F46]" />
    </div>
  );

  if (!data?.user) return (
    <div className="py-16 text-center">
      <p className="text-xs text-[#667085]">User not found.</p>
      <Link href="/admin/users" className="btn-primary text-xs px-4 py-2 rounded-xl mt-4 inline-block">
        Back to Users
      </Link>
    </div>
  );

  const { user, linkedVendor, bookings, purchases, rentals, invoices, projects, inquiries, activityLogs } = data;
  const isSuspended = user.status === 'suspended';
  const totalSpend =
    bookings.filter((b: any) => ['confirmed', 'completed'].includes(b.status)).reduce((s: number, b: any) => s + b.totalAmount, 0) +
    purchases.reduce((s: number, p: any) => s + p.totalPrice, 0) +
    rentals.reduce((s: number, r: any) => s + r.totalAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header breadcrumb */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 rounded-xl border border-[#E5E2D9] text-[#667085] hover:text-[#1F2933] hover:bg-white transition">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold font-serif text-[#1F2933]">{user.name}</h1>
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                isSuspended ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {isSuspended ? 'Suspended' : 'Active'}
              </span>
            </div>
            <p className="text-xs text-[#667085]">User ID: {user.id} • Joined {new Date(user.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setEditMode(true)}
            className="px-3 py-2 rounded-xl border border-[#E5E2D9] text-xs font-semibold text-[#1F2933] hover:bg-[#FAF9F6] flex items-center gap-1.5"
          >
            <Edit className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            onClick={handleToggleSuspend}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
              isSuspended
                ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                : 'border-rose-200 text-rose-700 hover:bg-rose-50'
            }`}
          >
            {isSuspended ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
            <span>{isSuspended ? 'Reactivate' : 'Suspend'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{feedback}</span>
        </div>
      )}

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085] block">Total Spend</span>
          <span className="text-xl font-bold font-serif text-[#1F2933] mt-1 block">{formatPKR(totalSpend)}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085] block">Bookings</span>
          <span className="text-xl font-bold font-serif text-[#1F2933] mt-1 block">{bookings.length}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085] block">Orders</span>
          <span className="text-xl font-bold font-serif text-[#1F2933] mt-1 block">{purchases.length}</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085] block">Invoices</span>
          <span className="text-xl font-bold font-serif text-[#1F2933] mt-1 block">{invoices.length}</span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-2xl p-2 border border-[#E5E2D9] shadow-xs flex items-center gap-1 overflow-x-auto scrollbar-none">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
                isActive ? 'bg-[#065F46] text-white shadow-xs' : 'text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-[#1F2933] font-serif border-b border-[#F3F1EB] pb-3">Account Information</h2>
            <div className="space-y-3 text-xs">
              {[
                { icon: Users, label: 'Full Name', value: user.name },
                { icon: Mail, label: 'Email', value: user.email },
                { icon: Phone, label: 'Phone', value: user.phone || 'Not provided' },
                { icon: MapPin, label: 'City', value: user.city },
                { icon: Shield, label: 'Role', value: user.role.replace('_', ' ') },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#FAF9F6] border border-[#E5E2D9] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-[#667085]" />
                  </div>
                  <div>
                    <span className="text-[10px] text-[#667085] uppercase tracking-wider font-bold block">{label}</span>
                    <span className="font-semibold text-[#1F2933] capitalize">{value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {linkedVendor && (
            <div className="bg-white rounded-3xl p-6 border border-amber-200 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-[#1F2933] font-serif border-b border-[#F3F1EB] pb-3 flex items-center gap-2">
                <Store className="w-4 h-4 text-amber-700" />
                Linked Vendor Business
              </h2>
              <div className="space-y-2 text-xs">
                <p className="font-bold text-base text-[#1F2933]">{linkedVendor.businessName}</p>
                <p className="text-[#667085]">{linkedVendor.category} • {linkedVendor.city}</p>
                <p className="text-[#667085]">{linkedVendor.phone}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    linkedVendor.verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {linkedVendor.verified ? 'Verified Vendor' : 'Pending Verification'}
                  </span>
                </div>
                <Link
                  href={`/admin/vendors/${linkedVendor.id}`}
                  className="btn-primary text-xs px-3 py-1.5 rounded-xl mt-2 inline-flex items-center gap-1"
                >
                  <span>View Vendor Profile</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F3F1EB]">
            <h2 className="text-sm font-bold text-[#1F2933] font-serif">All Bookings ({bookings.length})</h2>
          </div>
          {bookings.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#667085]">No bookings found for this user.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                    <th className="py-3 px-4 text-left">Booking ID</th>
                    <th className="py-3 px-4 text-left">Service</th>
                    <th className="py-3 px-4 text-left">Event Date</th>
                    <th className="py-3 px-4 text-left">Amount</th>
                    <th className="py-3 px-4 text-left">Paid</th>
                    <th className="py-3 px-4 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {bookings.map((b: any) => (
                    <tr key={b.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-3 px-4 text-[#667085] font-mono text-[10px]">{b.id.slice(-8)}</td>
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{b.itemTitle}</td>
                      <td className="py-3 px-4 text-[#667085]">{b.eventDate}</td>
                      <td className="py-3 px-4 font-bold font-serif">{formatPKR(b.totalAmount)}</td>
                      <td className="py-3 px-4 text-emerald-700 font-bold">{formatPKR(b.paidAmount)}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-purple-50 text-purple-700">
                          {b.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: PURCHASES */}
      {activeTab === 'purchases' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F3F1EB]">
            <h2 className="text-sm font-bold text-[#1F2933] font-serif">Product Purchases ({purchases.length})</h2>
          </div>
          {purchases.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#667085]">No product orders placed.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                    <th className="py-3 px-4 text-left">Order No.</th>
                    <th className="py-3 px-4 text-left">Product</th>
                    <th className="py-3 px-4 text-left">Qty</th>
                    <th className="py-3 px-4 text-left">Amount</th>
                    <th className="py-3 px-4 text-left">Delivery</th>
                    <th className="py-3 px-4 text-left">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {purchases.map((p: any) => (
                    <tr key={p.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-3 px-4 font-mono text-[10px] text-[#667085]">{p.orderNumber}</td>
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{p.itemTitle}</td>
                      <td className="py-3 px-4 text-[#667085]">{p.quantity}</td>
                      <td className="py-3 px-4 font-bold font-serif">{formatPKR(p.totalPrice)}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-blue-50 text-blue-700">
                          {p.orderStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          p.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {p.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: RENTALS */}
      {activeTab === 'rentals' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F3F1EB]">
            <h2 className="text-sm font-bold text-[#1F2933] font-serif">Rental History ({rentals.length})</h2>
          </div>
          {rentals.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#667085]">No rental records found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                    <th className="py-3 px-4 text-left">Rental No.</th>
                    <th className="py-3 px-4 text-left">Item</th>
                    <th className="py-3 px-4 text-left">Period</th>
                    <th className="py-3 px-4 text-left">Total</th>
                    <th className="py-3 px-4 text-left">Deposit</th>
                    <th className="py-3 px-4 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {rentals.map((r: any) => (
                    <tr key={r.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-3 px-4 font-mono text-[10px] text-[#667085]">{r.rentalNumber}</td>
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{r.itemTitle}</td>
                      <td className="py-3 px-4 text-[#667085]">{r.startDate} → {r.endDate}</td>
                      <td className="py-3 px-4 font-bold font-serif">{formatPKR(r.totalAmount)}</td>
                      <td className="py-3 px-4 text-[#667085]">{formatPKR(r.securityDeposit)}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-amber-50 text-amber-800">
                          {r.rentalStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: INVOICES */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F3F1EB]">
            <h2 className="text-sm font-bold text-[#1F2933] font-serif">Invoices & Payments ({invoices.length})</h2>
          </div>
          {invoices.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#667085]">No invoices generated yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                    <th className="py-3 px-4 text-left">Invoice No.</th>
                    <th className="py-3 px-4 text-left">Type</th>
                    <th className="py-3 px-4 text-left">Total</th>
                    <th className="py-3 px-4 text-left">Paid</th>
                    <th className="py-3 px-4 text-left">Balance</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    <th className="py-3 px-4 text-left">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {invoices.map((inv: any) => (
                    <tr key={inv.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-3 px-4 font-mono text-[10px] text-[#065F46] font-bold">{inv.invoiceNumber}</td>
                      <td className="py-3 px-4 text-[#667085] capitalize">{inv.orderType}</td>
                      <td className="py-3 px-4 font-bold font-serif">{formatPKR(inv.totalAmount)}</td>
                      <td className="py-3 px-4 text-emerald-700 font-semibold">{formatPKR(inv.paidAmount)}</td>
                      <td className="py-3 px-4 text-rose-700 font-semibold">{formatPKR(inv.balanceDue)}</td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          inv.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800'
                          : inv.paymentStatus === 'partial' ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                        }`}>
                          {inv.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#667085]">{new Date(inv.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: EVENTS & PLANS */}
      {activeTab === 'events' && (
        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#1F2933] font-serif border-b border-[#F3F1EB] pb-3">Events & AI Plans ({projects.length})</h2>
          {projects.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#667085]">No event plans created yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((p: any) => (
                <div key={p.id} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1F2933]">{p.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-white border border-[#E5E2D9] text-[#667085]">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-[#667085]">{p.category} • {p.city} • {p.eventDate}</p>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="text-[#1F2933] font-semibold">Budget: {formatPKR(p.totalBudget)}</span>
                    <span className="text-[#667085]">Guests: {p.guestCount}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: SUPPORT */}
      {activeTab === 'support' && (
        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#1F2933] font-serif border-b border-[#F3F1EB] pb-3">Support Inquiries ({inquiries.length})</h2>
          {inquiries.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#667085]">No support tickets submitted.</p>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq: any) => (
                <div key={inq.id} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1F2933]">{inq.subject}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                      inq.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {inq.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[#667085] leading-relaxed">{inq.message}</p>
                  <p className="text-[10px] text-[#A0AEC0]">Ref: {inq.referenceNumber} • {new Date(inq.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: ACTIVITY LOG */}
      {activeTab === 'activity' && (
        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-[#1F2933] font-serif border-b border-[#F3F1EB] pb-3">Activity Log ({activityLogs.length})</h2>
          {activityLogs.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#667085]">No activity logged for this user.</p>
          ) : (
            <div className="divide-y divide-[#F3F1EB]">
              {activityLogs.map((log: any) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <span className="font-bold text-[#1F2933]">{log.action}</span>
                    {log.details && <p className="text-[#667085] text-[11px] mt-0.5">{log.details}</p>}
                  </div>
                  <span className="text-[10px] text-[#A0AEC0] shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* EDIT MODAL */}
      {editMode && editData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-[#E5E2D9] shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#F3F1EB] pb-3">
              <h3 className="text-base font-bold font-serif text-[#1F2933]">Edit User Profile</h3>
              <button onClick={() => setEditMode(false)}><X className="w-5 h-5 text-[#667085]" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {['name', 'phone', 'city'].map((field) => (
                <div key={field}>
                  <label className="block text-[11px] font-bold text-[#667085] uppercase tracking-wider mb-1 capitalize">{field}</label>
                  <input
                    type="text"
                    value={editData[field] || ''}
                    onChange={(e) => setEditData({ ...editData, [field]: e.target.value })}
                    className="w-full px-3 py-2 border border-[#E5E2D9] rounded-xl outline-none focus:border-[#065F46]"
                  />
                </div>
              ))}
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setEditMode(false)} className="px-4 py-2 rounded-xl border border-[#E5E2D9] text-xs font-semibold">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary px-5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5">
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
