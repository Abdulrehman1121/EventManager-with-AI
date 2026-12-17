'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MarketplaceItem } from '@/types';
import { formatPKR, buildWhatsAppLink } from '@/lib/format';
import { MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import BookingModal from '@/components/BookingModal';

interface MarketplaceCardProps {
  item: MarketplaceItem;
}

export default function MarketplaceCard({ item }: MarketplaceCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const getActionLabel = () => {
    switch (item.pricingType) {
      case 'rent':
        return 'Rent';
      case 'buy':
        return 'Buy';
      case 'quote':
        return 'Get Quote';
      case 'book':
      default:
        return 'Book';
    }
  };

  const hasWhatsApp = Boolean(item.vendorWhatsapp && item.vendorWhatsapp.trim().length >= 7);
  const waMessage = `Assalam-o-Alaikum, I found your "${item.title}" on Mehfilo. I would like to check availability for my event in ${item.city}.`;
  const waLink = hasWhatsApp ? buildWhatsAppLink(item.vendorWhatsapp, waMessage) : '';

  return (
    <>
      <div className="marketplace-card-item group bg-white rounded-2xl border border-[#E5E2D9] overflow-hidden shadow-xs hover:shadow-lg hover:border-[#C9A96E]/50 transition-all duration-300 flex flex-col justify-between h-full">
        {/* Visual: Image with subtle hover zoom */}
        <Link href={`/marketplace/${item.id}`} className="block relative aspect-[4/3] w-full overflow-hidden bg-[#F3F1EB]">
          <img
            src={item.images[0] || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
          />

          {/* Pricing Model Badge */}
          <div className="absolute top-3 left-3">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full shadow-xs ${
                item.pricingType === 'rent'
                  ? 'bg-amber-700 text-white'
                  : item.pricingType === 'buy'
                  ? 'bg-sky-800 text-white'
                  : item.pricingType === 'quote'
                  ? 'bg-purple-800 text-white'
                  : 'bg-[#065F46] text-white'
              }`}
            >
              {item.pricingType}
            </span>
          </div>

          {/* Verification Badge */}
          {item.vendorVerified && (
            <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] font-bold text-[#065F46] flex items-center gap-1 shadow-xs border border-emerald-100">
              <ShieldCheck className="w-3 h-3 text-[#065F46]" />
              <span>Verified</span>
            </div>
          )}
        </Link>

        {/* Essential Details Body */}
        <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
          <div className="space-y-1">
            {/* Vendor Name & City Location */}
            <div className="flex items-center justify-between text-[11px] text-[#667085]">
              <span className="font-semibold text-[#1F2933] truncate max-w-[150px]">
                {item.vendorName}
              </span>
              <span className="flex items-center gap-1 shrink-0 text-[#667085]">
                <MapPin className="w-3 h-3 text-[#667085]" />
                {item.city}
              </span>
            </div>

            {/* Service Title */}
            <Link href={`/marketplace/${item.id}`} className="block">
              <h3 className="text-sm font-bold text-[#1F2933] group-hover:text-[#065F46] transition-colors line-clamp-1">
                {item.title}
              </h3>
            </Link>
          </div>

          {/* Price & Primary Actions */}
          <div className="pt-3 border-t border-[#F3F1EB] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-bold text-[#1F2933] block leading-tight truncate">
                {formatPKR(item.price)}
              </span>
              <span className="text-[10px] text-[#667085] truncate block">
                {item.priceUnit}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {hasWhatsApp && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-xl text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition flex items-center justify-center shrink-0"
                  title={`Chat with ${item.vendorName} on WhatsApp`}
                  aria-label="Direct WhatsApp Inquiry"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-700" />
                </a>
              )}

              <button
                onClick={() => setModalOpen(true)}
                className="btn-primary text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition"
              >
                {getActionLabel()}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <BookingModal
        item={item}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
