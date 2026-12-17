'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { formatPKR } from '@/lib/format';
import {
  ArrowLeft, Store, Star, MapPin, Phone, Mail, CheckCircle2,
  XCircle, Shield, ShieldOff, List, Calendar, ShoppingBag, Repeat,
  FileText, MessageSquare, History, UserX, UserCheck, Loader2, TrendingUp,
} from 'lucide-react';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Store },
  { id: 'listings', label: 'Listings', icon: List },
  { id: 'bookings', label: 'Bookings', icon: Calendar },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'rentals', label: 'Rentals', icon: Repeat },
  { id: 'invoices', label: 'Invoices', icon: FileText },
  { id: 'reviews', label: 'Reviews', icon: MessageSquare },
  { id: 'activity', label: 'Activity', icon: History },
];

export default function AdminVendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/vendors/${id}`);
      const json = await res.json();
      if (json.success) setData(json);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (id) fetchData(); }, [id]);

  const handleAction = async (action: string, extra?: Record<string, any>) => {
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, vendorId: id, ...extra }),
      });
      const json = await res.json();
      if (json.success) {
        setFeedback(json.message);
        setTimeout(() => setFeedback(null), 3000);
        fetchData();
      }
    } catch (err) { console.error(err); }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <Loader2 className="w-8 h-8 animate-spin text-[#065F46]" />
    </div>
  );

  if (!data?.vendor) return (
    <div className="py-16 text-center">
      <p className="text-xs text-[#667085]">Vendor not found.</p>
      <Link href="/admin/vendors" className="btn-primary text-xs px-4 py-2 rounded-xl mt-4 inline-block">
        Back to Vendors
      </Link>
    </div>
  );

  const { vendor, financials, listings, bookings, purchases, rentals, invoices, reviews, activityLogs } = data;
  const isSuspended = vendor.status === 'suspended';
  const isVerified = vendor.is_verified === 1 || vendor.is_verified === true;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 rounded-xl border border-[#E5E2D9] text-[#667085] hover:text-[#1F2933] hover:bg-white">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#065F46] to-[#10B981] flex items-center justify-center text-white font-bold text-lg">
            {vendor.business_name?.charAt(0)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold font-serif text-[#1F2933]">{vendor.business_name}</h1>
              {isVerified ? (
                <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" /> Verified
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                  <XCircle className="w-3 h-3" /> Unverified
                </span>
              )}
              {isSuspended && (
                <span className="text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">Suspended</span>
              )}
            </div>
            <p className="text-xs text-[#667085]">{vendor.category} • {vendor.city}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleAction(isVerified ? 'verify_vendor' : 'verify_vendor', { verified: !isVerified })}
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              isVerified
                ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            {isVerified ? <ShieldOff className="w-3.5 h-3.5" /> : <Shield className="w-3.5 h-3.5" />}
            <span>{isVerified ? 'Unverify' : 'Verify'}</span>
          </button>
          <button
            onClick={() => handleAction('suspend_vendor', { status: isSuspended ? 'active' : 'suspended' })}
            className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              isSuspended ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' : 'border-rose-200 text-rose-700 hover:bg-rose-50'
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

      {/* Financial KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Gross Sales', value: formatPKR(financials.grossSales), accent: 'text-[#065F46]' },
          { label: 'Platform Commission', value: formatPKR(financials.platformCommission), accent: 'text-rose-700' },
          { label: 'Vendor Net', value: formatPKR(financials.vendorNet), accent: 'text-emerald-700' },
          { label: 'Bookings', value: financials.bookingCount, accent: 'text-blue-700' },
          { label: 'Orders', value: financials.orderCount, accent: 'text-purple-700' },
          { label: 'Active Listings', value: financials.activeListings, accent: 'text-amber-700' },
        ].map(({ label, value, accent }) => (
          <div key={label} className="bg-white rounded-2xl p-4 border border-[#E5E2D9] shadow-xs text-center">
            <span className={`text-lg font-bold font-serif block ${accent}`}>{value}</span>
            <span className="text-[10px] text-[#667085] font-bold uppercase tracking-wider">{label}</span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl p-2 border border-[#E5E2D9] shadow-xs flex items-center gap-1 overflow-x-auto scrollbar-none">
        {TABS.map(({ id: tid, label, icon: Icon }) => {
          const isActive = activeTab === tid;
          return (
            <button
              key={tid}
              onClick={() => setActiveTab(tid)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
                isActive ? 'bg-[#065F46] text-white shadow-xs' : 'text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
            <h2 className="text-sm font-bold font-serif text-[#1F2933] border-b border-[#F3F1EB] pb-3">Business Information</h2>
            <div className="space-y-3 text-xs">
              {[
                { icon: Store, label: 'Business Name', value: vendor.business_name },
                { icon: Mail, label: 'Email', value: vendor.email },
                { icon: Phone, label: 'Phone', value: vendor.phone || vendor.ownerPhone || 'N/A' },
                { icon: MapPin, label: 'City', value: vendor.city },
                { icon: TrendingUp, label: 'Category', value: vendor.category },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-[#FAF9F6] border border-[#E5E2D9] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-[#667085]" />
                  </div>
                  <div>
                    <span className="text-[10px] text-[#667085] uppercase tracking-wider font-bold block">{label}</span>
                    <span className="font-semibold text-[#1F2933]">{value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
            <h2 className="text-sm font-bold font-serif text-[#1F2933] border-b border-[#F3F1EB] pb-3">Performance Metrics</h2>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-2 border-b border-[#F3F1EB]">
                <span className="text-[#667085] font-semibold">Rating</span>
                <span className="font-bold text-[#1F2933] flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {vendor.rating ? parseFloat(vendor.rating).toFixed(1) : 'No ratings yet'}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#F3F1EB]">
                <span className="text-[#667085] font-semibold">Total Listings</span>
                <span className="font-bold text-[#1F2933]">{listings.length}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#F3F1EB]">
                <span className="text-[#667085] font-semibold">Reviews Received</span>
                <span className="font-bold text-[#1F2933]">{reviews.length}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#F3F1EB]">
                <span className="text-[#667085] font-semibold">Owner</span>
                <Link href={`/admin/users/${vendor.userId}`} className="font-bold text-[#065F46] hover:underline">
                  {vendor.ownerName}
                </Link>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#667085] font-semibold">Member Since</span>
                <span className="font-bold text-[#1F2933]">{new Date(vendor.created_at).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LISTINGS */}
      {activeTab === 'listings' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F3F1EB]">
            <h2 className="text-sm font-bold font-serif text-[#1F2933]">Vendor Listings ({listings.length})</h2>
          </div>
          {listings.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#667085]">No listings found for this vendor.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                    <th className="py-3 px-4 text-left">Title</th>
                    <th className="py-3 px-4 text-left">Type</th>
                    <th className="py-3 px-4 text-left">Price</th>
                    <th className="py-3 px-4 text-left">Status</th>
                    <th className="py-3 px-4 text-left">Added</th>
                    <th className="py-3 px-4 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {listings.map((l: any) => (
                    <tr key={l.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{l.title}</td>
                      <td className="py-3 px-4 text-[#667085] capitalize">{l.listing_type || l.listingType}</td>
                      <td className="py-3 px-4 font-bold font-serif">{formatPKR(l.price)}</td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          l.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#667085]">{new Date(l.created_at).toLocaleDateString()}</td>
                      <td className="py-3 px-4">
                        <Link href={`/admin/listings/${l.id}`} className="text-[11px] text-[#065F46] font-bold hover:underline">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F3F1EB]">
            <h2 className="text-sm font-bold font-serif text-[#1F2933]">Bookings Received ({bookings.length})</h2>
          </div>
          {bookings.length === 0 ? <div className="py-12 text-center text-xs text-[#667085]">No bookings yet.</div> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                    <th className="py-3 px-4 text-left">ID</th>
                    <th className="py-3 px-4 text-left">Customer</th>
                    <th className="py-3 px-4 text-left">Service</th>
                    <th className="py-3 px-4 text-left">Event Date</th>
                    <th className="py-3 px-4 text-left">Amount</th>
                    <th className="py-3 px-4 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {bookings.map((b: any) => (
                    <tr key={b.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-3 px-4 font-mono text-[10px] text-[#667085]">{b.id.slice(-8)}</td>
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{b.customerName}</td>
                      <td className="py-3 px-4 text-[#667085]">{b.itemTitle}</td>
                      <td className="py-3 px-4 text-[#667085]">{b.event_date}</td>
                      <td className="py-3 px-4 font-bold font-serif">{formatPKR(b.total_amount)}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-purple-50 text-purple-700">
                          {b.status}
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

      {/* ORDERS */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-3xl border border-[#E5E2D9] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#F3F1EB]">
            <h2 className="text-sm font-bold font-serif text-[#1F2933]">Product Orders ({purchases.length})</h2>
          </div>
          {purchases.length === 0 ? <div className="py-12 text-center text-xs text-[#667085]">No product orders.</div> : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#FAF9F6] border-b border-[#E5E2D9]">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                    <th className="py-3 px-4 text-left">Order No.</th>
                    <th className="py-3 px-4 text-left">Customer</th>
                    <th className="py-3 px-4 text-left">Product</th>
                    <th className="py-3 px-4 text-left">Qty</th>
                    <th className="py-3 px-4 text-left">Total</th>
                    <th className="py-3 px-4 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F1EB]">
                  {purchases.map((p: any) => (
                    <tr key={p.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="py-3 px-4 font-mono text-[10px] text-[#667085]">{p.order_number}</td>
                      <td className="py-3 px-4 font-semibold text-[#1F2933]">{p.customerName}</td>
                      <td className="py-3 px-4 text-[#667085]">{p.itemTitle}</td>
                      <td className="py-3 px-4 text-[#667085]">{p.quantity}</td>
                      <td className="py-3 px-4 font-bold font-serif">{formatPKR(p.total_price)}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-blue-50 text-blue-700">
                          {p.order_status}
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

      {/* REVIEWS */}
      {activeTab === 'reviews' && (
        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
          <h2 className="text-sm font-bold font-serif text-[#1F2933] border-b border-[#F3F1EB] pb-3">Customer Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? <p className="py-8 text-center text-xs text-[#667085]">No reviews yet.</p> : (
            <div className="space-y-3">
              {reviews.map((r: any) => (
                <div key={r.id} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1F2933]">{r.reviewerName}</span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-[#E5E2D9]'}`} />
                      ))}
                    </div>
                  </div>
                  <p className="text-[#667085] leading-relaxed">{r.comment}</p>
                  <p className="text-[10px] text-[#A0AEC0]">{new Date(r.created_at).toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ACTIVITY */}
      {activeTab === 'activity' && (
        <div className="bg-white rounded-3xl p-6 border border-[#E5E2D9] shadow-xs space-y-4">
          <h2 className="text-sm font-bold font-serif text-[#1F2933] border-b border-[#F3F1EB] pb-3">Audit Log ({activityLogs.length})</h2>
          {activityLogs.length === 0 ? <p className="py-8 text-center text-xs text-[#667085]">No activity logged.</p> : (
            <div className="divide-y divide-[#F3F1EB]">
              {activityLogs.map((log: any) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div>
                    <span className="font-bold text-[#1F2933]">{log.action}</span>
                    {log.details && <p className="text-[#667085] text-[11px] mt-0.5">{log.details}</p>}
                  </div>
                  <span className="text-[10px] text-[#A0AEC0] shrink-0">{new Date(log.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
