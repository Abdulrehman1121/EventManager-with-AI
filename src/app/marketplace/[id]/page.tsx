'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { formatPKR, buildWhatsAppLink } from '@/lib/format';
import {
  MapPin,
  ShieldCheck,
  MessageCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ChevronRight,
  Share2,
  Sparkles,
} from 'lucide-react';
import BookingModal from '@/components/BookingModal';
import MarketplaceCard from '@/components/MarketplaceCard';

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { items } = useApp();
  const id = params?.id as string;
  const item = items.find((i) => i.id === id);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  if (!item) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-[#1F2933] font-serif">Listing Not Found</h2>
        <p className="text-xs text-[#667085]">The service or item you are looking for is no longer available.</p>
        <button
          onClick={() => router.push('/marketplace')}
          className="btn-primary text-xs"
        >
          Return to Marketplace
        </button>
      </div>
    );
  }

  const safeImages = Array.isArray(item.images) && item.images.length > 0
    ? item.images
    : ['/images/editorial/hero-venue.webp'];
  const currentImage = safeImages[activeImage] || safeImages[0];

  const hasWhatsApp = Boolean(item.vendorWhatsapp && item.vendorWhatsapp.trim().length >= 7);
  const waMessage = `Assalam-o-Alaikum, I found your "${item.title}" (Ref: ${item.id}) on Mehfilo. I would like to know the price and availability for my event in ${item.city}.`;
  const waLink = hasWhatsApp ? buildWhatsAppLink(item.vendorWhatsapp, waMessage) : '';

  const relatedItems = items
    .filter((i) => i.category === item.category && i.id !== item.id)
    .slice(0, 3);

  const getActionLabel = () => {
    switch (item.pricingType) {
      case 'rent':
        return 'Reserve for Rent';
      case 'buy':
        return 'Buy Item';
      case 'quote':
        return 'Request Official Quote';
      case 'book':
      default:
        return 'Book Service';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-28 lg:pb-12">
      {/* Breadcrumb / Back button */}
      <div>
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#667085] hover:text-[#065F46] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Photos & Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Main Photo Gallery */}
          <div className="space-y-3">
            <div className="h-80 sm:h-96 w-full rounded-3xl overflow-hidden bg-[#F3F1EB] shadow-xs relative border border-[#E5E2D9]">
              <img
                src={currentImage}
                alt={item.title}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-4 left-4 bg-[#065F46] text-white text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-full shadow-xs">
                {item.pricingType}
              </span>
              {item.badge && (
                <span className="absolute top-4 right-4 bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-full">
                  {item.badge}
                </span>
              )}
            </div>

            {/* Thumbnail selector */}
            {safeImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {safeImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={`w-20 h-14 rounded-xl overflow-hidden border-2 transition shrink-0 ${
                      activeImage === idx ? 'border-[#065F46]' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img} alt="Thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Metadata Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#667085] mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#065F46]" />
                <span>{item.city} • {item.area}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1F2933] font-serif">
                {item.title}
              </h1>
              {item.titleUrdu && (
                <p className="text-sm text-[#667085] mt-1 urdu-text" dir="rtl">
                  {item.titleUrdu}
                </p>
              )}
            </div>

            <div className="flex items-center gap-4 text-xs pt-2 border-t border-[#F3F1EB]">
              {item.vendorVerified && (
                <span className="text-[#065F46] font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#065F46]" />
                  <span>Verified Pakistani Vendor</span>
                </span>
              )}
              <span className="text-stone-300">•</span>
              <span className="text-[#667085] font-medium">
                Provided by <strong className="text-[#1F2933]">{item.vendorName}</strong>
              </span>
            </div>

            {/* Description */}
            <div className="pt-4 border-t border-[#F3F1EB] space-y-2">
              <h3 className="text-xs font-bold text-[#1F2933] uppercase tracking-wider">
                About this Offering
              </h3>
              <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                {item.description}
              </p>
            </div>

            {/* Inclusions */}
            {item.features && item.features.length > 0 && (
              <div className="pt-4 border-t border-[#F3F1EB] space-y-3">
                <h3 className="text-xs font-bold text-[#1F2933] uppercase tracking-wider">
                  What's Included
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {item.features.map((feat, i) => (
                    <div key={i} className="flex items-center gap-2 text-[#1F2933]">
                      <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sticky Pricing & Action Card (Desktop) */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-sm space-y-6 lg:sticky lg:top-24">
            <div>
              <span className="text-xs font-bold text-[#667085] uppercase tracking-wider block">
                Standard Pricing / Rate
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl sm:text-3xl font-bold text-[#1F2933] font-serif">
                  {formatPKR(item.price)}
                </span>
                {item.originalPrice && (
                  <span className="text-xs text-[#667085] line-through">
                    {formatPKR(item.originalPrice)}
                  </span>
                )}
              </div>
              <span className="text-xs text-[#667085] font-medium block mt-0.5">
                {item.priceUnit}
              </span>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#F3F1EB]">
              <button
                onClick={() => setModalOpen(true)}
                className="btn-primary w-full py-3.5 text-sm"
              >
                {getActionLabel()}
              </button>

              {hasWhatsApp && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#FAF9F6] hover:bg-[#F3F1EB] text-[#065F46] border border-[#065F46]/30 font-semibold py-3 rounded-full text-xs flex items-center justify-center gap-2 transition"
                >
                  <MessageCircle className="w-4 h-4 text-[#065F46]" />
                  <span>Chat Directly on WhatsApp</span>
                </a>
              )}
            </div>

            {/* Vendor Profile Card */}
            <div className="bg-[#FAF9F6] rounded-2xl p-4 border border-[#E5E2D9] space-y-2">
              <span className="text-[10px] uppercase font-bold text-[#667085] block tracking-wider">
                Service Provider
              </span>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#065F46] text-white font-bold flex items-center justify-center text-sm shrink-0 font-serif">
                  {item.vendorName.charAt(0)}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#1F2933] line-clamp-1">
                    {item.vendorName}
                  </h4>
                  <p className="text-[10px] text-[#667085] flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="w-3 h-3 text-[#065F46]" />
                    <span>Verified Vendor • {item.city}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Standard Guarantees */}
            <div className="text-[11px] text-[#667085] space-y-1.5 pt-2 border-t border-[#F3F1EB]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#065F46]" />
                <span>Transparent PKR rate with no hidden markups</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#065F46]" />
                <span>Direct WhatsApp contact with manager</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#065F46]" />
                <span>JazzCash, EasyPaisa, & Raast accepted</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related Listings */}
      {relatedItems.length > 0 && (
        <div className="space-y-4 pt-10 border-t border-[#E5E2D9]">
          <h3 className="text-lg font-bold text-[#1F2933] font-serif">
            Similar Offerings in {item.city}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedItems.map((rel) => (
              <MarketplaceCard key={rel.id} item={rel} />
            ))}
          </div>
        </div>
      )}

      {/* Sticky Mobile Bottom Booking Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/98 backdrop-blur-md border-t border-[#E5E2D9] py-3 px-4 z-30 flex items-center justify-between shadow-lg">
        <div className="min-w-0 pr-2">
          <span className="text-sm font-bold text-[#1F2933] block leading-tight truncate font-serif">
            {formatPKR(item.price)}
          </span>
          <span className="text-[10px] text-[#667085] block truncate">
            {item.priceUnit}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {hasWhatsApp && (
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-full border border-[#065F46]/30 text-[#065F46] bg-[#FAF9F6] hover:bg-[#F3F1EB] transition"
              aria-label="WhatsApp"
            >
              <MessageCircle className="w-4 h-4 text-[#065F46]" />
            </a>
          )}
          <button
            onClick={() => setModalOpen(true)}
            className="btn-primary py-2.5 px-4 text-xs shadow-xs"
          >
            {getActionLabel()}
          </button>
        </div>
      </div>

      {/* Booking Modal */}
      <BookingModal
        item={item}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
