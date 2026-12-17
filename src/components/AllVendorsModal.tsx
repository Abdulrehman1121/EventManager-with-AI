'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MarketplaceItem } from '@/types';
import { formatPKR, buildWhatsAppLink } from '@/lib/format';
import { calculateEstimatedServiceCost } from '@/lib/calculator';
import {
  X,
  Check,
  ShieldCheck,
  Star,
  MapPin,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
} from 'lucide-react';

interface AllVendorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryName: string;
  categoryId: string;
  city: string;
  guestsCount: number;
  vendors: MarketplaceItem[];
  selectedVendorId?: string;
  onSelectVendor: (categoryId: string, vendor: MarketplaceItem) => void;
  onRequestQuote: (vendor: MarketplaceItem) => void;
}

const ITEMS_PER_PAGE = 6;

export default function AllVendorsModal({
  isOpen,
  onClose,
  categoryName,
  categoryId,
  city,
  guestsCount,
  vendors,
  selectedVendorId,
  onSelectVendor,
  onRequestQuote,
}: AllVendorsModalProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [filterCityOnly, setFilterCityOnly] = useState(false);

  if (!isOpen) return null;

  const filteredVendors = filterCityOnly
    ? vendors.filter((v) => v.city === city || v.city === 'All Pakistan')
    : vendors;

  const totalPages = Math.max(1, Math.ceil(filteredVendors.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedVendors = filteredVendors.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#E5E2D9]">
        {/* Header */}
        <div className="bg-[#1F2933] text-white p-5 sm:p-6 flex items-start justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider font-bold bg-[#065F46] text-white px-2.5 py-0.5 rounded-full">
                Database Catalog
              </span>
              <span className="text-xs text-stone-300">
                {filteredVendors.length} Matching Database Listings
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold font-serif mt-1">
              All Matching {categoryName} in {city} & Pakistan
            </h2>
            <p className="text-xs text-stone-300 mt-0.5">
              Only authentic database listings with transparent PKR pricing and verified contact information.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-stone-400 hover:text-white hover:bg-white/10 transition"
            aria-label="Close all vendors modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter bar */}
        <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#E5E2D9] shrink-0 flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#1F2933]">
            <input
              type="checkbox"
              checked={filterCityOnly}
              onChange={(e) => {
                setFilterCityOnly(e.target.checked);
                setCurrentPage(1);
              }}
              className="rounded text-[#065F46] focus:ring-[#065F46]"
            />
            <span>Show only {city} vendors ({vendors.filter(v => v.city === city).length})</span>
          </label>

          <span className="text-[#667085]">
            Showing {startIndex + 1}–{Math.min(startIndex + ITEMS_PER_PAGE, filteredVendors.length)} of {filteredVendors.length}
          </span>
        </div>

        {/* Vendors Grid */}
        <div className="overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedVendors.map((vendor) => {
              const isSelected = vendor.id === selectedVendorId;
              const costCalc = calculateEstimatedServiceCost(vendor, guestsCount);
              const waMessage = `Assalam-o-Alaikum ${vendor.vendorName}! I am planning an event on Mehfilo and would like to inquire about "${vendor.title}".`;
              const waLink = buildWhatsAppLink(vendor.vendorWhatsapp, waMessage);

              return (
                <div
                  key={vendor.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 transition ${
                    isSelected
                      ? 'border-[#065F46] bg-[#065F46]/5 ring-2 ring-[#065F46]/20'
                      : 'border-[#E5E2D9] bg-white hover:border-[#CFCABF]'
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Image */}
                    <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#F3F1EB]">
                      <img
                        src={vendor.images[0]}
                        alt={vendor.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2">
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/80 text-white backdrop-blur-xs">
                          {vendor.pricingType}
                        </span>
                      </div>
                      {vendor.vendorVerified ? (
                        <div className="absolute top-2 right-2 bg-white/95 px-2 py-0.5 rounded-full text-[10px] font-bold text-[#065F46] flex items-center gap-1 border border-emerald-100 shadow-xs">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#065F46]" />
                          <span>Verified</span>
                        </div>
                      ) : (
                        <div className="absolute top-2 right-2 bg-white/95 px-2 py-0.5 rounded-full text-[10px] font-medium text-[#667085] border border-stone-200">
                          <span>Unverified</span>
                        </div>
                      )}
                    </div>

                    {/* Business Name & Title */}
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#667085]">
                        <span className="truncate">{vendor.area.split(',')[0]}, {vendor.city}</span>
                        <div className="flex items-center gap-1 font-bold text-[#1F2933]">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{vendor.rating}</span>
                        </div>
                      </div>
                      <h3 className="text-xs font-bold text-[#1F2933] line-clamp-1 mt-0.5">
                        {vendor.title}
                      </h3>
                      <p className="text-[11px] text-[#667085] truncate">
                        By {vendor.vendorName}
                      </p>
                    </div>

                    {/* Pricing presentation */}
                    <div className="p-2.5 bg-[#FAF9F6] rounded-xl border border-[#E5E2D9] text-xs">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] text-[#667085]">Listed Rate:</span>
                        <span className="font-bold text-[#1F2933] font-serif">
                          {vendor.pricingType === 'quote' ? 'Quotation' : formatPKR(vendor.price)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between pt-1 border-t border-[#E5E2D9] mt-1 text-[11px]">
                        <span className="font-bold text-[#065F46]">Est. Total ({guestsCount} pax):</span>
                        <span className="font-bold text-[#065F46] font-serif">
                          {vendor.pricingType === 'quote' ? 'Per Quote' : formatPKR(costCalc.totalCost)}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#667085] italic mt-0.5 leading-tight">
                        {costCalc.formulaExplanation}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-1.5 pt-2 border-t border-[#F3F1EB]">
                    <button
                      type="button"
                      onClick={() => onSelectVendor(categoryId, vendor)}
                      className={`w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? 'bg-[#065F46] text-white shadow-xs'
                          : 'bg-[#F3F1EB] hover:bg-[#EAE6DC] text-[#1F2933]'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Selected in Plan</span>
                        </>
                      ) : (
                        <span>Select for Plan</span>
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestQuote(vendor);
                        }}
                        className="py-1.5 px-2 rounded-lg text-[11px] font-semibold border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6]"
                      >
                        Request Quote
                      </button>

                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-[#FAF9F6] border border-[#E5E2D9] text-[#065F46] hover:bg-white flex items-center justify-center gap-1"
                      >
                        <MessageCircle className="w-3 h-3 text-[#065F46]" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 bg-[#FAF9F6] border-t border-[#E5E2D9] flex items-center justify-between text-xs text-[#667085] shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-[#E5E2D9] bg-white disabled:opacity-40 hover:bg-[#F3F1EB] transition"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4 text-[#1F2933]" />
            </button>
            <span className="px-3 py-1 font-semibold text-[#1F2933]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-[#E5E2D9] bg-white disabled:opacity-40 hover:bg-[#F3F1EB] transition"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4 text-[#1F2933]" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-primary text-xs px-4 py-1.5"
          >
            Close Catalog
          </button>
        </div>
      </div>
    </div>
  );
}
