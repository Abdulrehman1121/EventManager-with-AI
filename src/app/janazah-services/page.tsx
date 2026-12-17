'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { PAKISTANI_CITIES } from '@/lib/data';
import { formatPKR, buildWhatsAppLink } from '@/lib/format';
import {
  PhoneCall,
  ShieldCheck,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Check,
  Building2,
  Users,
  Compass,
  FileText,
} from 'lucide-react';
import BookingModal from '@/components/BookingModal';
import { MarketplaceItem } from '@/types';

// The canonical bereavement support categories
const BEREAVEMENT_CATEGORIES = [
  { id: 'shamiana', title: 'Shamiana & Seating', desc: 'Respectful white canopy tents, clean folding chairs, and lighting.' },
  { id: 'prayer', title: 'Prayer Carpets & Sound', desc: 'Clean saf carpets for congregation, PA system for Dua and Tilawat.' },
  { id: 'chiller', title: 'Mortuary Storage & Transport', desc: 'Home preservation cold storage units and ambulance coordination.' },
  { id: 'water', title: 'Water & Refreshment', desc: 'Chilled drinking water dispensers and clean paper cup arrangements.' },
  { id: 'soyem', title: 'Soyem & Quran Khwani Food', desc: 'Freshly cooked 10–12kg deghs with takeaway meal boxes.' },
  { id: 'coordination', title: 'Graveyard & Burial Support', desc: 'Local graveyard liaison and burial plot assistance where available.' },
];

export default function JanazahServicesPage() {
  const { city: defaultCity, items } = useApp();
  const [selectedCity, setSelectedCity] = useState(defaultCity || 'Karachi');
  const [selectedItemForModal, setSelectedItemForModal] = useState<MarketplaceItem | null>(null);

  // Filter funeral services from live DB-backed marketplace items
  const allFuneralItems = items.filter((item) => item.category === 'funeral_service');
  const displayedItems = allFuneralItems.filter(
    (item) => selectedCity === 'All Pakistan' || item.city === selectedCity
  );
  // Show local items if available, else nationwide; always from real DB
  const visibleItems = displayedItems.length > 0 ? displayedItems : allFuneralItems;

  const coordinatorNumber = '0312 9998877';
  const whatsappNumber = '923129998877';

  return (
    <div className="bg-[#FAF9F6] min-h-screen pb-24 text-[#1F2933]">
      
      {/* 1. Calm, Dignified, Restrained Header */}
      <section className="bg-[#1F2933] text-[#FAF9F6] pt-14 pb-16 px-4 sm:px-6 lg:px-8 border-b border-[#323F4B]">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-widest block">
            Dignified Bereavement & Memorial Support
          </span>

          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-white tracking-tight">
            Janazah, Soyem & Memorial Services
          </h1>

          <p className="text-xs sm:text-sm text-stone-300 max-w-2xl mx-auto leading-relaxed">
            Quiet, compassionate 24/7 coordination for shamiana tents, prayer carpets, mortuary chillers, transport, and Soyem meals across Pakistan.
          </p>

          {/* Direct Support Actions */}
          <div className="pt-3 flex flex-wrap justify-center gap-3">
            <a
              href={`tel:${coordinatorNumber.replace(/\s+/g, '')}`}
              className="bg-[#065F46] hover:bg-[#0F5132] text-white font-semibold text-xs px-6 py-3 rounded-full flex items-center gap-2 transition shadow-sm"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Contact Coordinator: {coordinatorNumber}</span>
            </a>

            <a
              href={buildWhatsAppLink(
                whatsappNumber,
                `Assalam-o-Alaikum. I would like respectful assistance with Janazah / Soyem arrangements in ${selectedCity}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-600 font-semibold text-xs px-6 py-3 rounded-full flex items-center gap-2 transition"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>WhatsApp Inquiries</span>
            </a>
          </div>
        </div>
      </section>

      {/* 2. City Selection & Context Bar */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E2D9] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#1F2933] font-serif">
              Available Support in Your City
            </h2>
            <p className="text-xs text-[#667085] mt-0.5">
              Review verified providers with transparent, non-commercial pricing
            </p>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#065F46]" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="select-sm"
            >
              <option value="All Pakistan">All Pakistan (National Coordination)</option>
              {PAKISTANI_CITIES.filter((c) => c !== 'All Pakistan').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-12">
        
        {/* 3. Assistance Categories Overview */}
        <section className="space-y-4">
          <div className="border-b border-[#E5E2D9] pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#667085]">
              Arrangement Services We Coordinate
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {BEREAVEMENT_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="bg-white rounded-2xl p-4 border border-[#E5E2D9] space-y-1.5 shadow-xs"
              >
                <h4 className="text-xs font-bold text-[#1F2933] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#065F46]"></span>
                  {cat.title}
                </h4>
                <p className="text-[11px] text-[#667085] leading-relaxed">
                  {cat.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Available Service Providers & Packages */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E2D9] pb-3">
            <div>
              <h3 className="text-base font-bold text-[#1F2933] font-serif">
                Verified Service Packages
              </h3>
              <p className="text-xs text-[#667085]">
                Transparent rates with no hidden markups or sudden surcharges
              </p>
            </div>
            <span className="text-xs text-[#667085] font-medium">
              {visibleItems.length > 0 ? `${visibleItems.length} packages available` : 'Vendors coming soon'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleItems.length === 0 ? (
              /* Empty state when no funeral vendors are registered yet */
              <div className="col-span-full bg-[#FAF9F6] rounded-3xl p-10 text-center border border-[#E5E2D9] space-y-4">
                <div className="text-4xl">🕊️</div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-[#1F2933] font-serif">
                    Services coming to {selectedCity !== 'All Pakistan' ? selectedCity : 'your city'} soon
                  </h3>
                  <p className="text-xs text-[#667085] max-w-sm mx-auto leading-relaxed">
                    Our verified bereavement support network is being established. For immediate assistance, please contact our coordination helpline directly.
                  </p>
                </div>
                <a
                  href={`tel:${coordinatorNumber}`}
                  className="inline-flex items-center gap-2 bg-[#1F2933] text-white text-xs font-semibold px-5 py-2.5 rounded-xl"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  Call Helpline: {coordinatorNumber}
                </a>
              </div>
            ) : visibleItems.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-[#E5E2D9] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F3F1EB]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.images[0] || '/images/editorial/janazah-peaceful.webp'}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3 bg-white/95 px-2.5 py-1 rounded-full text-[10px] font-semibold text-[#1F2933] border border-[#E5E2D9]">
                      {item.city} • {item.area}
                    </div>
                    {item.vendorVerified && (
                      <div className="absolute top-3 right-3 bg-white/95 px-2.5 py-1 rounded-full text-[10px] font-bold text-[#065F46] flex items-center gap-1 border border-emerald-100">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#065F46]" />
                        <span>Verified</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <span className="text-[11px] font-semibold text-[#667085]">
                        {item.vendorName}
                      </span>
                      <h4 className="text-sm font-bold text-[#1F2933] leading-snug mt-0.5">
                        {item.title}
                      </h4>
                      {item.titleUrdu && (
                        <p className="text-xs text-[#667085] mt-0.5 urdu-text" dir="rtl">
                          {item.titleUrdu}
                        </p>
                      )}
                    </div>

                    <p className="text-xs text-[#667085] leading-relaxed">
                      {item.description}
                    </p>

                    <div className="space-y-1.5 pt-2 border-t border-[#F3F1EB]">
                      {item.features.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs text-[#1F2933]">
                          <Check className="w-3.5 h-3.5 text-[#065F46] shrink-0" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-5 bg-[#FAF9F6] border-t border-[#E5E2D9] flex items-center justify-between gap-3">
                  <div>
                    <span className="text-lg font-bold text-[#1F2933] block leading-tight font-serif">
                      {formatPKR(item.price)}
                    </span>
                    <span className="text-[11px] text-[#667085] block mt-0.5">
                      {item.priceUnit}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.vendorWhatsapp && (
                      <a
                        href={buildWhatsAppLink(
                          item.vendorWhatsapp,
                          `Assalam-o-Alaikum, I am inquiring about "${item.title}" (Ref: ${item.id}) on Mehfilo for arrangements in ${item.city}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition"
                        title="Direct WhatsApp"
                        aria-label="Direct WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4 text-emerald-700" />
                      </a>
                    )}
                    <button
                      onClick={() => setSelectedItemForModal(item)}
                      className="bg-[#1F2933] hover:bg-black text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition shadow-xs"
                    >
                      Request Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Soyem & Quran Khwani Guidance Information */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] space-y-4 shadow-xs">
          <div className="flex items-center gap-2.5 text-[#065F46]">
            <HeartHandshake className="w-5 h-5 text-[#065F46]" />
            <h3 className="text-base font-bold text-[#1F2933] font-serif">
              Soyem & Memorial Meal Guidance
            </h3>
          </div>

          <p className="text-xs text-[#667085] leading-relaxed max-w-3xl">
            For post-burial gatherings and Quran Khwani, families often prepare memorial meals to be distributed among neighbors, relatives, and those in need. Freshly prepared 10–12kg catering deghs (Beef Biryani, Daal Gosht, Mutton Pulao, or Zarda) can be scheduled with individual takeaway meal boxes and delivered directly to mosques, madrasas, or residences.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="bg-[#FAF9F6] p-3 rounded-xl border border-[#E5E2D9]">
              <span className="font-bold text-[#1F2933] block">10–12kg Deghs</span>
              <span className="text-[11px] text-[#667085] mt-0.5 block">Serves approx 35–45 individual meal boxes</span>
            </div>
            <div className="bg-[#FAF9F6] p-3 rounded-xl border border-[#E5E2D9]">
              <span className="font-bold text-[#1F2933] block">Individual Meal Packing</span>
              <span className="text-[11px] text-[#667085] mt-0.5 block">Disposable boxes with spoons and napkins</span>
            </div>
            <div className="bg-[#FAF9F6] p-3 rounded-xl border border-[#E5E2D9]">
              <span className="font-bold text-[#1F2933] block">Scheduled Delivery</span>
              <span className="text-[11px] text-[#667085] mt-0.5 block">Coordinated directly with mosque or home timings</span>
            </div>
          </div>
        </section>

        {/* 6. Respectful Protocol Information */}
        <section className="bg-[#F3F1EB]/50 rounded-2xl p-5 border border-[#E5E2D9] text-xs text-[#667085] space-y-2">
          <h4 className="font-bold text-[#1F2933] text-xs uppercase tracking-wider">
            Important Information for Families
          </h4>
          <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed">
            <li>We work exclusively with recognized community welfare trusts and verified local service providers.</li>
            <li>No advance payments are requested before confirmation with the service coordinator.</li>
            <li>Receipts and transparent documentation are provided for all charitable degh donations and mosque arrangements.</li>
          </ul>
        </section>

      </div>

      {/* Booking / Details Modal */}
      {selectedItemForModal && (
        <BookingModal
          item={selectedItemForModal}
          isOpen={!!selectedItemForModal}
          onClose={() => setSelectedItemForModal(null)}
        />
      )}
    </div>
  );
}
