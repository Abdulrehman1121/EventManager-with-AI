'use client';

export const dynamic = 'force-dynamic';

import React from 'react';
import Link from 'next/link';
import { MapPin, ArrowRight } from 'lucide-react';

const CITIES = [
  { name: 'Karachi', province: 'Sindh', areas: ['DHA & Clifton', 'Gulshan-e-Iqbal', 'North Nazimabad', 'PECHS', 'KDA Scheme 1'], status: 'Active Hub' },
  { name: 'Lahore', province: 'Punjab', areas: ['Gulberg', 'DHA Phase 5 & 6', 'Model Town', 'Bahria Town', 'Johar Town'], status: 'Active Hub' },
  { name: 'Islamabad', province: 'ICT', areas: ['F-6 / F-7', 'E-11', 'Banigala', 'DHA Islamabad', 'Bahria Enclave'], status: 'Active Hub' },
  { name: 'Rawalpindi', province: 'Punjab', areas: ['Saddar', 'Chaklala', 'Satellite Town', 'Westridge'], status: 'Active Hub' },
  { name: 'Faisalabad', province: 'Punjab', areas: ['Civil Lines', 'Canal Road', 'D Ground', 'Madina Town'], status: 'Active Hub' },
  { name: 'Multan', province: 'Punjab', areas: ['Cantonment', 'Bosan Road', 'Gulgasht Colony', 'Officers Colony'], status: 'Active Hub' },
  { name: 'Peshawar', province: 'Khyber Pakhtunkhwa', areas: ['Hayatabad', 'University Town', 'Warsak Road', 'Saddar'], status: 'Active Hub' },
  { name: 'Quetta', province: 'Balochistan', areas: ['Cantonment', 'Samungli Road', 'Zarghoon Road', 'Jinnah Town'], status: 'Active Hub' },
];

export default function AdminCitiesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#1F2933]">
              Cities, Metro Areas & Geographies
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider bg-[#065F46] text-white px-2 py-0.5 rounded-full">
              Nationwide
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#667085] mt-1">
            Service coverage boundaries and localized vendor partitions across Pakistan.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {CITIES.map((c) => (
          <div key={c.name} className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-[#065F46]/10 text-[#065F46] flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {c.status}
                </span>
              </div>
              <h3 className="font-serif font-bold text-lg text-gray-900">{c.name}</h3>
              <p className="text-xs text-gray-400 font-medium">{c.province}</p>

              <div className="mt-3 flex flex-wrap gap-1">
                {c.areas.map((a) => (
                  <span key={a} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
              <Link href={`/admin/vendors?city=${c.name}`} className="text-[#065F46] font-bold hover:underline flex items-center gap-1">
                <span>View Vendors</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
