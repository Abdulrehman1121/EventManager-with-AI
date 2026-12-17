'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Layers, Building, UtensilsCrossed, Flower2, Camera, Sparkles, Music,
  Car, HeartHandshake, ArrowRight, Loader2, CheckCircle2, Shield
} from 'lucide-react';

interface CategoryMeta {
  id: string;
  name: string;
  nameUrdu: string;
  description: string;
  commission: string;
  listingCount?: number;
  icon: any;
}

const CATEGORIES: CategoryMeta[] = [
  { id: 'venue', name: 'Venues & Marquees', nameUrdu: 'شادی ہال اور مارکی', description: 'Banquet halls, open-air lawns, and farmhouses', commission: '5%', icon: Building },
  { id: 'catering', name: 'Catering & Master Daigs', nameUrdu: 'کیٹرنگ اور دیگیں', description: 'Per-head menus, authentic pakwan daigs, and live cooking', commission: '5%', icon: UtensilsCrossed },
  { id: 'decor', name: 'Floral, Stage & Decor', nameUrdu: 'ڈیکور اور اسٹیج', description: 'Fresh floral arches, fairy lighting, themed stage backdrops', commission: '7%', icon: Flower2 },
  { id: 'photography', name: 'Cinematic Photography', nameUrdu: 'فوٹوگرافی اور ویڈیوز', description: 'Bridal shoots, drone coverage, 4K wedding films', commission: '6%', icon: Camera },
  { id: 'dress', name: 'Bridal Couture & Attire', nameUrdu: 'عروسی ملبوسات', description: 'Designer lehengas, sherwanis, luxury rental wear', commission: '8%', icon: Sparkles },
  { id: 'sound_lights', name: 'Sound, Stage & DJ Systems', nameUrdu: 'ساؤنڈ اور لائٹنگ', description: 'Concert speakers, Qawwali setups, ambient spot lighting', commission: '6%', icon: Music },
  { id: 'transport', name: 'Luxury Car Rentals', nameUrdu: 'گاڑیوں کے کرائے', description: 'Chauffeured bridal sedans, vintage cars, convoy limousines', commission: '7%', icon: Car },
  { id: 'funeral_service', name: 'Janazah & Bereavement Services', nameUrdu: 'جنازہ و تعزیتی خدمات', description: 'Ghusl arrangements, ambulance dispatch, dignified catering', commission: '0% (Non-profit)', icon: HeartHandshake },
];

export default function AdminCategoriesPage() {
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadListingStats() {
      try {
        setLoading(true);
        const res = await fetch('/api/admin?view=listings');
        const json = await res.json();
        if (json.success && json.listings) {
          const counts: Record<string, number> = {};
          for (const l of json.listings) {
            counts[l.category] = (counts[l.category] || 0) + 1;
          }
          setCategoryCounts(counts);
        }
      } catch (err) {
        console.error('Failed to load category counts:', err);
      } finally {
        setLoading(false);
      }
    }
    loadListingStats();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Marketplace Categories & Taxonomy
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Canonical Standards
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Standardized category partitions, Urdu localization, commission policies, and catalog distribution.
          </p>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const count = categoryCounts[cat.id] || 0;
          return (
            <div
              key={cat.id}
              className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs hover:border-[#065F46]/40 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#065F46]/10 text-[#065F46] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                    Comm: {cat.commission}
                  </span>
                </div>

                <h3 className="font-serif font-bold text-base text-gray-900">
                  {cat.name}
                </h3>
                <p className="text-xs text-[#065F46] font-medium mt-0.5 font-urdu" dir="rtl">
                  {cat.nameUrdu}
                </p>
                <p className="text-xs text-gray-500 mt-2 line-clamp-2">
                  {cat.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <div>
                  <span className="text-gray-400 font-medium">Listings: </span>
                  <span className="font-bold text-gray-900">{loading ? '...' : count}</span>
                </div>
                <Link
                  href={`/admin/listings?category=${cat.id}`}
                  className="font-bold text-[#065F46] hover:underline flex items-center gap-1"
                >
                  <span>View Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
