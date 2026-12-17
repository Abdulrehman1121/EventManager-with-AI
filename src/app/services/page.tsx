import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import {
  Building2,
  UtensilsCrossed,
  Sparkles,
  Camera,
  Armchair,
  Flower2,
  Car,
  Scissors,
  Music,
  Briefcase,
  Cake,
  BookOpen,
  HeartHandshake,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'All Event Services & Categories — Mehfilo Pakistan',
  description:
    'Discover vetted Pakistani event services: luxury marquees, authentic degh catering, bridal lehenga rentals, floral stage decor, and 24/7 Janazah support.',
};

const SERVICES_DATA = [
  {
    id: 'venue',
    name: 'Venues & Marquees',
    nameUrdu: 'بینکوئٹ و مارکی',
    description: 'Curated banquet halls, segregated marquees, and farmhouse lawns across all major cities.',
    icon: Building2,
    image: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=venue',
    badge: 'Popular',
  },
  {
    id: 'catering',
    name: 'Food & Catering',
    nameUrdu: 'کیٹرنگ و دیگیں',
    description: 'Authentic Daig masters, live barbecue stations, and traditional Pakistani dessert buffets.',
    icon: UtensilsCrossed,
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=catering',
    badge: 'Deghs & Buffets',
  },
  {
    id: 'dress',
    name: 'Wedding Dresses & Attire',
    nameUrdu: 'عروسی لباس و شیروانی',
    description: 'Designer bridal lehengas, maxis, and handmade groom sherwanis for rent and purchase.',
    icon: Sparkles,
    image: 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=dress',
    badge: 'Rent & Buy',
  },
  {
    id: 'photography',
    name: 'Photography & Videography',
    nameUrdu: 'فوٹوگرافی و مووی',
    description: 'Cinematic 4K wedding films, drone coverage, and candid family portraits.',
    icon: Camera,
    image: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=photography',
    badge: '4K & Drone',
  },
  {
    id: 'furniture',
    name: 'Furniture Rentals',
    nameUrdu: 'فرنیچر و شامیانہ کرایہ',
    description: 'Chiavari chairs, VIP sofa lounges, shamianas, and buffet dining tables.',
    icon: Armchair,
    image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=furniture',
    badge: 'Doorstep Delivery',
  },
  {
    id: 'decor',
    name: 'Floral Decoration & Stages',
    nameUrdu: 'اسٹیج ڈیکور و پھول',
    description: 'Custom bridal stages, fresh floral arches, mood lighting, and walkway canopies.',
    icon: Flower2,
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=decor',
    badge: 'Custom Themes',
  },
  {
    id: 'cars',
    name: 'Cars & Transportation',
    nameUrdu: 'گاڑیاں و بارات ٹرانسپورٹ',
    description: 'Decorated bridal sedans, luxury SUVs, and guest coaster buses with professional drivers.',
    icon: Car,
    image: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=transport',
    badge: 'With Chauffeur',
  },
  {
    id: 'makeup',
    name: 'Makeup & Beauty Artists',
    nameUrdu: 'میک اپ و سیلون',
    description: 'Certified bridal makeover artists, mehndi styling, and salon signature packages.',
    icon: Scissors,
    image: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=salon',
    badge: 'Studio & On-Site',
  },
  {
    id: 'sound',
    name: 'Sound & Entertainment',
    nameUrdu: 'ساؤنڈ سسٹم و قوالی',
    description: 'Professional line-array audio, ambient wireless mics, live Qawwali, and acoustic setups.',
    icon: Music,
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?category=sound',
    badge: 'Live Audio',
  },
  {
    id: 'corporate',
    name: 'Corporate Event Services',
    nameUrdu: 'کارپوریٹ سیمینار و کانفرنس',
    description: 'SMD video walls, registration booths, executive lunches, and corporate seminar management.',
    icon: Briefcase,
    image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?event=corporate',
    badge: 'B2B & Summits',
  },
  {
    id: 'birthday',
    name: 'Birthday & Family Events',
    nameUrdu: 'سالگرہ و خاندانی تقریبات',
    description: 'Themed balloons, custom birthday cakes, bounce houses, and kids party coordinators.',
    icon: Cake,
    image: 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?event=birthday',
    badge: 'Family Fun',
  },
  {
    id: 'religious',
    name: 'Religious Gatherings',
    nameUrdu: 'محافل، میلاد و قرآن خوانی',
    description: 'Dignified stage setups, segregated shamianas, floor carpets, and Tabarruk distribution.',
    icon: BookOpen,
    image: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/marketplace?event=religious',
    badge: 'Dignified & Pure',
  },
  {
    id: 'janazah',
    name: 'Janazah & Memorial Services',
    nameUrdu: 'خدمتِ جنازہ و تدفین',
    description: 'Immediate 24/7 ghusl support, ambulance transport, shamianas, and Soyem degh arrangements.',
    icon: HeartHandshake,
    image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=600&q=80',
    marketplaceUrl: '/janazah-services',
    badge: '24/7 Dedicated Support',
  },
];

export default function ServicesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      
      {/* Header Section */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#065F46]/10 text-[#065F46] text-xs font-bold uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Vetted Marketplace Services</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#1F2933]">
          Complete Event Services in Pakistan
        </h1>
        <p className="text-sm text-[#667085]">
          Book genuine verified specialists, rent event furniture, and hire trusted daig masters nationwide with complete price transparency.
        </p>
      </div>

      {/* Services Grid — 13 Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {SERVICES_DATA.map((srv) => {
          const Icon = srv.icon;
          return (
            <div
              key={srv.id}
              className="group bg-white rounded-2xl border border-[#E5E2D9] overflow-hidden shadow-xs hover:shadow-md hover:border-[#065F46]/40 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Visual Editorial Image */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F3F1EB]">
                  <img
                    src={srv.image}
                    alt={srv.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold text-[#065F46] shadow-xs flex items-center gap-1">
                    <Icon className="w-3 h-3 text-[#065F46]" />
                    <span>{srv.badge}</span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#1F2933] group-hover:text-[#065F46] transition-colors">
                      {srv.name}
                    </h2>
                    <span className="text-xs text-[#667085] font-serif">{srv.nameUrdu}</span>
                  </div>
                  <p className="text-xs text-[#667085] leading-relaxed line-clamp-2">
                    {srv.description}
                  </p>
                </div>
              </div>

              {/* Action Button */}
              <div className="px-5 pb-5 pt-1">
                <Link
                  href={srv.marketplaceUrl}
                  className="w-full py-2.5 rounded-xl border border-[#E5E2D9] text-[#1F2933] hover:text-white hover:bg-[#065F46] hover:border-[#065F46] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all shadow-2xs"
                >
                  <span>Explore {srv.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Confidence Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#065F46] to-[#044E39] p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
        <div className="space-y-1.5 text-center sm:text-left">
          <h3 className="text-lg sm:text-xl font-bold font-serif">
            Planning a custom event with specific requirements?
          </h3>
          <p className="text-xs sm:text-sm text-emerald-100 max-w-xl">
            Our intelligent AI planner calculates exact deghs, seats, and venue budget allocations based on your guest count in 60 seconds.
          </p>
        </div>
        <Link
          href="/planner"
          className="btn-gold px-6 py-3 rounded-full text-xs font-bold uppercase tracking-wider shrink-0 shadow-sm"
        >
          Launch AI Planner
        </Link>
      </div>

    </div>
  );
}
