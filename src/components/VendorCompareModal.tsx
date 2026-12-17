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
  Users,
  MapPin,
  Clock,
  Sparkles,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface VendorCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryName: string;
  categoryId: string;
  vendors: MarketplaceItem[];
  selectedVendorId?: string;
  guestsCount: number;
  onSelectVendor: (categoryId: string, vendor: MarketplaceItem) => void;
  onRequestQuote: (vendor: MarketplaceItem) => void;
}

export default function VendorCompareModal({
  isOpen,
  onClose,
  categoryName,
  categoryId,
  vendors,
  selectedVendorId,
  guestsCount,
  onSelectVendor,
  onRequestQuote,
}: VendorCompareModalProps) {
  // Allow user to select up to 3 vendors from the list to compare
  const initialComparison = React.useMemo(() => {
    if (!vendors || vendors.length === 0) return [];
    const selected = vendors.find((v) => v.id === selectedVendorId);
    const others = vendors.filter((v) => v.id !== selectedVendorId);
    const list: MarketplaceItem[] = [];
    if (selected) list.push(selected);
    for (const v of others) {
      if (list.length < 3) list.push(v);
    }
    return list.map((v) => v.id);
  }, [vendors, selectedVendorId]);

  const [comparedIds, setComparedIds] = useState<string[]>(initialComparison);

  // Sync when initialComparison changes or modal opens
  React.useEffect(() => {
    setComparedIds(initialComparison);
  }, [initialComparison, isOpen]);

  if (!isOpen) return null;

  const toggleVendorComparison = (id: string) => {
    if (comparedIds.includes(id)) {
      if (comparedIds.length <= 1) return; // keep at least 1
      setComparedIds(comparedIds.filter((item) => item !== id));
    } else {
      if (comparedIds.length >= 3) {
        // replace the last one
        setComparedIds([comparedIds[0], comparedIds[1], id]);
      } else {
        setComparedIds([...comparedIds, id]);
      }
    }
  };

  const activeComparedVendors = vendors.filter((v) => comparedIds.includes(v.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[#E5E2D9]">
        {/* Modal Header */}
        <div className="bg-[#1F2933] text-white p-5 sm:p-6 flex items-start justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider font-bold bg-[#065F46] text-white px-2.5 py-0.5 rounded-full">
                Side-by-Side Comparison
              </span>
              <span className="text-xs text-stone-300">
                {categoryName} • {guestsCount} Guests
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold font-serif mt-1">
              Compare {categoryName} Options
            </h2>
            <p className="text-xs text-stone-300 mt-0.5">
              Review verified Pakistani vendors, transparent quantity pricing, inclusions and reviews.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-stone-400 hover:text-white hover:bg-white/10 transition"
            aria-label="Close comparison modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Vendor Selector Pill Bar if more than 3 options */}
        {vendors.length > 2 && (
          <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#E5E2D9] shrink-0 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[11px] font-bold text-[#667085] whitespace-nowrap">
                Select 2–3 to compare:
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {vendors.map((v) => {
                  const isChecked = comparedIds.includes(v.id);
                  const isPlanSelected = v.id === selectedVendorId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => toggleVendorComparison(v.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition flex items-center gap-1 ${
                        isChecked
                          ? 'bg-[#065F46] text-white border-[#065F46]'
                          : 'bg-white text-[#1F2933] border-[#E5E2D9] hover:bg-[#F3F1EB]'
                      }`}
                    >
                      <span>{v.vendorName}</span>
                      {isPlanSelected && (
                        <span className="text-[9px] bg-white/20 px-1 rounded-sm">Active</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Comparison Grid */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
          <div
            className={`grid gap-4 ${
              activeComparedVendors.length === 1
                ? 'grid-cols-1'
                : activeComparedVendors.length === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {activeComparedVendors.map((vendor) => {
              const isSelected = vendor.id === selectedVendorId;
              const costCalc = calculateEstimatedServiceCost(vendor, guestsCount);
              const waMessage = `Assalam-o-Alaikum ${vendor.vendorName}! I am comparing options on Mehfilo for ${categoryName} on my upcoming event. I would like more details regarding "${vendor.title}".`;
              const waLink = buildWhatsAppLink(vendor.vendorWhatsapp, waMessage);

              return (
                <div
                  key={vendor.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between space-y-4 transition ${
                    isSelected
                      ? 'border-[#065F46] bg-[#065F46]/5 ring-2 ring-[#065F46]/20'
                      : 'border-[#E5E2D9] bg-white'
                  }`}
                >
                  {/* Vendor Image & Verification */}
                  <div className="space-y-3">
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

                    {/* Title & Vendor Name */}
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                        {vendor.vendorName}
                      </span>
                      <h3 className="text-sm font-bold text-[#1F2933] line-clamp-2 mt-0.5">
                        {vendor.title}
                      </h3>
                      <div className="flex items-center gap-1 text-[11px] text-[#667085] mt-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-[#065F46]" />
                        <span className="truncate">{vendor.area}, {vendor.city}</span>
                      </div>
                    </div>

                    {/* Price & Quantity Breakdown */}
                    <div className="p-3 bg-[#FAF9F6] rounded-xl border border-[#E5E2D9] space-y-1.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] text-[#667085]">Base Rate:</span>
                        <div className="text-right">
                          <span className="text-sm font-bold text-[#1F2933] font-serif">
                            {vendor.pricingType === 'quote' ? 'Official Quotation' : formatPKR(vendor.price)}
                          </span>
                          <span className="text-[10px] text-[#667085] block">
                            {vendor.priceUnit}
                          </span>
                        </div>
                      </div>

                      {/* Formula & Total */}
                      <div className="pt-1.5 border-t border-[#E5E2D9] flex items-baseline justify-between">
                        <span className="text-[11px] font-bold text-[#065F46]">
                          Est. Total ({guestsCount} pax):
                        </span>
                        <span className="text-base font-bold text-[#065F46] font-serif">
                          {vendor.pricingType === 'quote' ? 'Per Quote' : formatPKR(costCalc.totalCost)}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#667085] italic leading-tight">
                        {costCalc.formulaExplanation}
                      </p>
                    </div>

                    {/* Attributes Comparison */}
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1 border-b border-[#F3F1EB]">
                        <span className="text-[#667085]">Capacity:</span>
                        <span className="font-semibold text-[#1F2933]">
                          {vendor.capacity ? `${vendor.capacity} Guests` : 'Full Service'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between py-1 border-b border-[#F3F1EB]">
                        <span className="text-[#667085]">Genuine Rating:</span>
                        <div className="flex items-center gap-1 font-bold text-[#1F2933]">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{vendor.rating}</span>
                          <span className="text-[#667085] font-normal">
                            ({vendor.reviewCount} genuine reviews)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between py-1 border-b border-[#F3F1EB]">
                        <span className="text-[#667085]">Availability:</span>
                        <span className="text-[#065F46] font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-[#065F46]" />
                          <span>Accepting Inquiries</span>
                        </span>
                      </div>
                    </div>

                    {/* Features & Inclusions */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085] block">
                        Included Services & Features:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {vendor.features && vendor.features.slice(0, 4).map((f, i) => (
                          <span
                            key={i}
                            className="text-[10px] px-2 py-0.5 rounded-md bg-[#FAF9F6] border border-[#E5E2D9] text-[#1F2933]"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-2 border-t border-[#F3F1EB]">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectVendor(categoryId, vendor);
                      }}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? 'bg-[#065F46] text-white shadow-xs'
                          : 'bg-[#F3F1EB] hover:bg-[#EAE6DC] text-[#1F2933]'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Selected in Active Plan</span>
                        </>
                      ) : (
                        <span>Select This Vendor for Plan</span>
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onRequestQuote(vendor);
                        }}
                        className="py-2 px-3 rounded-xl text-xs font-semibold border border-[#065F46] text-[#065F46] hover:bg-[#065F46]/5 transition"
                      >
                        Request Quote
                      </button>

                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2 px-3 rounded-xl text-xs font-semibold bg-[#FAF9F6] border border-[#E5E2D9] text-[#1F2933] hover:bg-white flex items-center justify-center gap-1 transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#065F46]" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#FAF9F6] border-t border-[#E5E2D9] flex items-center justify-between text-xs text-[#667085] shrink-0">
          <span>
            Selecting a vendor automatically updates your plan's total and remaining budget.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-primary text-xs px-4 py-1.5"
          >
            Done Comparing
          </button>
        </div>
      </div>
    </div>
  );
}
