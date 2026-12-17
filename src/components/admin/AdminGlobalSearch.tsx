'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Users,
  Store,
  Building,
  Calendar,
  ShoppingBag,
  FileText,
  X,
  Loader2,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { formatPKR } from '@/lib/format';

export default function AdminGlobalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    users: any[];
    vendors: any[];
    listings: any[];
    bookings: any[];
    orders: any[];
    invoices: any[];
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search debounce
  useEffect(() => {
    if (!query.trim() || query.trim().length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        if (data.success) {
          setResults(data.results);
          setIsOpen(true);
        }
      } catch (err) {
        console.error('Admin search failed:', err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (url: string) => {
    setIsOpen(false);
    setQuery('');
    router.push(url);
  };

  const hasAnyResults = results && (
    results.users.length > 0 ||
    results.vendors.length > 0 ||
    results.listings.length > 0 ||
    results.bookings.length > 0 ||
    results.orders.length > 0 ||
    results.invoices.length > 0
  );

  return (
    <div className="relative w-full max-w-md" ref={containerRef}>
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.length >= 2) setIsOpen(true);
          }}
          onFocus={() => {
            if (query.length >= 2 && results) setIsOpen(true);
          }}
          placeholder="Search customers, vendors, listings, bookings, invoices..."
          className="w-full pl-9 pr-9 py-2 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs text-[#1F2933] outline-none focus:border-[#065F46] focus:bg-white focus:ring-2 focus:ring-[#065F46]/10 transition shadow-2xs placeholder:text-[#A0AEC0]"
        />
        <Search className="w-4 h-4 text-[#667085] absolute left-3 top-2.5" />
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 text-[#065F46] animate-spin absolute right-3 top-2.5" />
        ) : query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults(null);
              setIsOpen(false);
            }}
            className="absolute right-3 top-2.5 text-[#667085] hover:text-[#1F2933]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>

      {/* Results Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-[#E5E2D9] overflow-hidden z-50 max-h-[460px] overflow-y-auto animate-in fade-in zoom-in-95 duration-100 divide-y divide-[#F3F1EB]">
          
          {!hasAnyResults && !loading && (
            <div className="p-6 text-center text-xs text-[#667085]">
              No marketplace records found for &ldquo;<span className="font-semibold text-[#1F2933]">{query}</span>&rdquo;
            </div>
          )}

          {/* 1. USERS */}
          {results && results.users.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#065F46] flex items-center gap-1.5">
                <Users className="w-3 h-3" />
                <span>Customers &amp; Accounts ({results.users.length})</span>
              </div>
              <div className="space-y-0.5">
                {results.users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => handleSelect(`/admin/users/${u.id}`)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FAF9F6] transition flex items-center justify-between text-xs group"
                  >
                    <div>
                      <span className="font-semibold text-[#1F2933] group-hover:text-[#065F46] block">
                        {u.name}
                      </span>
                      <span className="text-[11px] text-[#667085]">{u.email} • {u.phone || 'No phone'}</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-[#F3F1EB] text-[#1F2933]">
                      {u.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 2. VENDORS */}
          {results && results.vendors.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <Store className="w-3 h-3" />
                <span>Vendors &amp; Businesses ({results.vendors.length})</span>
              </div>
              <div className="space-y-0.5">
                {results.vendors.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => handleSelect(`/admin/vendors/${v.id}`)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FAF9F6] transition flex items-center justify-between text-xs group"
                  >
                    <div>
                      <span className="font-semibold text-[#1F2933] group-hover:text-amber-800 block">
                        {v.businessName}
                      </span>
                      <span className="text-[11px] text-[#667085]">{v.category} • {v.city}</span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      v.verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {v.verified ? 'Verified' : 'Pending'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3. LISTINGS */}
          {results && results.listings.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#065F46] flex items-center gap-1.5">
                <Building className="w-3 h-3" />
                <span>Marketplace Listings ({results.listings.length})</span>
              </div>
              <div className="space-y-0.5">
                {results.listings.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => handleSelect(`/admin/listings?q=${encodeURIComponent(l.title)}`)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FAF9F6] transition flex items-center justify-between text-xs group"
                  >
                    <div className="truncate mr-2">
                      <span className="font-semibold text-[#1F2933] group-hover:text-[#065F46] block truncate">
                        {l.title}
                      </span>
                      <span className="text-[11px] text-[#667085]">{l.vendorName} • {l.city}</span>
                    </div>
                    <span className="text-xs font-bold text-[#065F46] font-serif shrink-0">
                      {formatPKR(l.price)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. BOOKINGS */}
          {results && results.bookings.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
                <Calendar className="w-3 h-3" />
                <span>Bookings ({results.bookings.length})</span>
              </div>
              <div className="space-y-0.5">
                {results.bookings.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => handleSelect(`/admin/bookings?q=${encodeURIComponent(b.id)}`)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FAF9F6] transition flex items-center justify-between text-xs group"
                  >
                    <div>
                      <span className="font-semibold text-[#1F2933] group-hover:text-purple-800 block">
                        {b.customerName} — {b.itemTitle}
                      </span>
                      <span className="text-[11px] text-[#667085]">Ref: {b.id} • {b.eventDate}</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize bg-purple-50 text-purple-700">
                      {b.status.replace('_', ' ')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5. INVOICES */}
          {results && results.invoices.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1.5">
                <FileText className="w-3 h-3" />
                <span>Invoices ({results.invoices.length})</span>
              </div>
              <div className="space-y-0.5">
                {results.invoices.map((inv) => (
                  <button
                    key={inv.id}
                    onClick={() => handleSelect(`/admin/invoices?q=${encodeURIComponent(inv.invoiceNumber)}`)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FAF9F6] transition flex items-center justify-between text-xs group"
                  >
                    <div>
                      <span className="font-semibold text-[#1F2933] group-hover:text-blue-800 block">
                        {inv.invoiceNumber} — {inv.customerName}
                      </span>
                      <span className="text-[11px] text-[#667085]">{inv.vendorName}</span>
                    </div>
                    <span className="text-xs font-bold text-[#1F2933] font-serif">
                      {formatPKR(inv.totalAmount)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
