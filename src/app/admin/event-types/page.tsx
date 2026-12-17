'use client';

export const dynamic = 'force-dynamic';

import React from 'react';
import Link from 'next/link';
import { CalendarDays, ArrowRight, CheckCircle2 } from 'lucide-react';

const EVENT_TYPES = [
  { id: 'wedding', name: 'Weddings & Shadi Ceremonies', urdu: 'شادی و بیاہ', desc: 'Barat, Walima, Mehendi, Qawwali nights, and Haldi functions', count: 18 },
  { id: 'corporate', name: 'Corporate & Conferences', desc: 'Annual general meetings, brand launches, seminars, and expos', count: 8 },
  { id: 'birthday', name: 'Birthdays & Private Celebrations', desc: 'Milestone anniversaries, theme parties, kids birthdays', count: 9 },
  { id: 'milad', name: 'Milad & Religious Gatherings', desc: 'Khatam-e-Quran, Dars, Iftar parties, and spiritual congregations', count: 6 },
  { id: 'janazah', name: 'Janazah & Memorial Services', desc: 'Dignified funeral arrangements, transport, and memorial catering', count: 4 },
];

export default function AdminEventTypesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Supported Event Categories & Types
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Taxonomy
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Categorical event mapping for AI event planning engine and vendor search filters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {EVENT_TYPES.map((ev) => (
          <div key={ev.id} className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#065F46]/10 text-[#065F46] flex items-center justify-center mb-3">
                <CalendarDays className="w-5 h-5" />
              </div>
              <h3 className="font-serif font-bold text-base text-gray-900">{ev.name}</h3>
              <p className="text-xs text-gray-500 mt-2">{ev.desc}</p>
            </div>
            <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
              <span className="text-gray-400 font-medium">Catalog items: <strong className="text-gray-900">{ev.count}</strong></span>
              <Link href="/admin/listings" className="text-[#065F46] font-bold hover:underline flex items-center gap-1">
                <span>View Listings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
