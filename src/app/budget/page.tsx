'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { formatPKR } from '@/lib/format';
import {
  Coins,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  TrendingDown,
  Sparkles,
  Users,
  Lightbulb,
  CheckCircle2,
} from 'lucide-react';

interface CategoryAllocation {
  id: string;
  name: string;
  percent: number;
  color: string;
  description: string;
  savingTip: string;
}

const EVENT_BUDGET_PROFILES: Record<string, { presets: { label: string; value: number }[]; defaultBudget: number; defaultGuests: number }> = {
  wedding: {
    presets: [
      { label: '5 Lakh', value: 500000 },
      { label: '10 Lakh', value: 1000000 },
      { label: '20 Lakh', value: 2000000 },
      { label: '35 Lakh', value: 3500000 },
      { label: '50 Lakh', value: 5000000 },
    ],
    defaultBudget: 1500000,
    defaultGuests: 300,
  },
  birthday: {
    presets: [
      { label: '50K', value: 50000 },
      { label: '1 Lakh', value: 100000 },
      { label: '2 Lakh', value: 200000 },
      { label: '3.5 Lakh', value: 350000 },
    ],
    defaultBudget: 100000,
    defaultGuests: 50,
  },
  family: {
    presets: [
      { label: '75K', value: 75000 },
      { label: '1.5 Lakh', value: 150000 },
      { label: '3 Lakh', value: 300000 },
      { label: '5 Lakh', value: 500000 },
    ],
    defaultBudget: 150000,
    defaultGuests: 75,
  },
  corporate: {
    presets: [
      { label: '2 Lakh', value: 200000 },
      { label: '5 Lakh', value: 500000 },
      { label: '10 Lakh', value: 1000000 },
      { label: '25 Lakh', value: 2500000 },
    ],
    defaultBudget: 500000,
    defaultGuests: 150,
  },
};

const DEFAULT_CATEGORIES: CategoryAllocation[] = [
  {
    id: 'catering',
    name: 'Catering & Deghs',
    percent: 42,
    color: 'bg-[#065F46]',
    description: 'Biryani, live BBQ counters, dessert, and waiter service.',
    savingTip: 'Limit to 1 sweet dish and 1 rice dish to save up to 15%.',
  },
  {
    id: 'venue',
    name: 'Banquet Hall / Marquee',
    percent: 24,
    color: 'bg-[#0F5132]',
    description: 'HVAC air-conditioned hall, backup generators & bridal suite.',
    savingTip: 'Weekdays or afternoon slots save up to 25% on hall rent.',
  },
  {
    id: 'decor',
    name: 'Stage Decor & Floral',
    percent: 14,
    color: 'bg-[#B45309]',
    description: 'Bridal stage, entrance pathway, floral backdrop & mood lighting.',
    savingTip: 'Seasonal Pakistani florals mixed with imported accents save 30%.',
  },
  {
    id: 'attire',
    name: 'Bridal Wear & Sherwani',
    percent: 8,
    color: 'bg-purple-700',
    description: 'Bridal couture lehenga and groom sherwani (rent or purchase).',
    savingTip: 'Renting verified couture on Mehfilo saves up to 80% on apparel.',
  },
  {
    id: 'photo',
    name: 'Photography & Drone',
    percent: 7,
    color: 'bg-sky-700',
    description: 'Cinematic 4K coverage, drone aerials, and wedding album.',
    savingTip: 'Book multi-day coverage with one studio for bundle pricing.',
  },
  {
    id: 'logistics',
    name: 'Car & Cash Contingency',
    percent: 5,
    color: 'bg-stone-500',
    description: 'Transport, generator fuel contingency, and day-of tips.',
    savingTip: 'Keep 5% in reserve for unexpected guest increments.',
  },
];

export default function BudgetCalculatorPage() {
  const { city } = useApp();
  const [eventType, setEventType] = useState<'wedding' | 'birthday' | 'family' | 'corporate'>('wedding');
  const [totalBudget, setTotalBudget] = useState<number>(1500000);
  const [guestCount, setGuestCount] = useState<number>(300);
  const [categories, setCategories] = useState<CategoryAllocation[]>(DEFAULT_CATEGORIES);
  const [showSliders, setShowSliders] = useState(false);

  const handleEventTypeChange = (type: 'wedding' | 'birthday' | 'family' | 'corporate') => {
    setEventType(type);
    const profile = EVENT_BUDGET_PROFILES[type];
    if (profile) {
      setTotalBudget(profile.defaultBudget);
      setGuestCount(profile.defaultGuests);
    }
  };

  const handlePercentChange = (id: string, newPercent: number) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, percent: newPercent } : c))
    );
  };

  const perGuestCost = Math.round(totalBudget / (guestCount || 1));
  const currentProfile = EVENT_BUDGET_PROFILES[eventType] || EVENT_BUDGET_PROFILES.wedding;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Page Title */}
      <div className="text-center space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2933] font-serif">
          Event Budget Calculator
        </h1>
        <p className="text-xs sm:text-sm text-[#667085] max-w-lg mx-auto">
          Tailored Pakistani budget allocations to prevent unexpected overspending
        </p>
      </div>

      {/* Main Budget Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
        
        {/* Event Type Tabs */}
        <div>
          <label className="text-xs font-bold text-[#667085] uppercase tracking-wider block mb-2">
            1. Select Event Type
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'wedding', label: 'Wedding / Shadi' },
              { id: 'birthday', label: 'Birthday' },
              { id: 'family', label: 'Family Gathering' },
              { id: 'corporate', label: 'Corporate Event' },
            ].map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => handleEventTypeChange(ev.id as any)}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition text-center ${
                  eventType === ev.id
                    ? 'bg-[#065F46] text-white shadow-xs'
                    : 'bg-[#FAF9F6] border border-[#E5E2D9] text-[#1F2933] hover:bg-[#F3F1EB]'
                }`}
              >
                {ev.label}
              </button>
            ))}
          </div>
        </div>

        {/* Budget Input & Presets */}
        <div className="space-y-3 pt-2 border-t border-[#F3F1EB]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-xs font-bold text-[#667085] uppercase tracking-wider">
              2. Total Budget (PKR)
            </label>
            <span className="text-2xl sm:text-3xl font-bold text-[#1F2933] font-serif">
              {formatPKR(totalBudget)}
            </span>
          </div>

          <input
            type="range"
            min={eventType === 'birthday' || eventType === 'family' ? 30000 : 200000}
            max={eventType === 'birthday' ? 500000 : 8000000}
            step={eventType === 'birthday' ? 10000 : 50000}
            value={totalBudget}
            onChange={(e) => setTotalBudget(Number(e.target.value))}
            className="w-full accent-[#065F46] cursor-pointer"
          />

          <div className="flex flex-wrap gap-2 pt-1">
            {currentProfile.presets.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setTotalBudget(p.value)}
                className={`text-xs px-3.5 py-1.5 rounded-full border transition ${
                  totalBudget === p.value
                    ? 'border-[#065F46] bg-[#065F46] text-white font-bold'
                    : 'border-[#E5E2D9] text-[#667085] hover:bg-[#FAF9F6]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Headcount preview */}
        <div className="space-y-2 pt-2 border-t border-[#F3F1EB]">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-[#1F2933] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#065F46]" />
              Expected Guests:
            </span>
            <span className="font-bold text-[#065F46] text-sm">{guestCount} persons</span>
          </div>
          <input
            type="range"
            min={20}
            max={1000}
            step={10}
            value={guestCount}
            onChange={(e) => setGuestCount(Number(e.target.value))}
            className="w-full accent-[#065F46] cursor-pointer"
          />
          <div className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] text-xs">
            <span className="text-[#667085]">Estimated cost per guest:</span>
            <span className="font-bold text-[#065F46] font-serif">
              {formatPKR(perGuestCost)} / person
            </span>
          </div>
        </div>

        {/* Visual Allocation Bar */}
        <div className="space-y-2 pt-2 border-t border-[#F3F1EB]">
          <label className="text-xs font-bold text-[#667085] uppercase tracking-wider block">
            Suggested Allocations
          </label>
          <div className="w-full h-3 rounded-full overflow-hidden flex bg-[#F3F1EB]">
            {categories.map((cat) => (
              <div
                key={cat.id}
                style={{ width: `${cat.percent}%` }}
                className={`${cat.color} h-full transition-all`}
                title={`${cat.name}: ${cat.percent}%`}
              />
            ))}
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] text-[#667085]">
            {categories.map((cat) => (
              <span key={cat.id} className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${cat.color}`} />
                <span>{cat.name.split(' ')[0]} ({cat.percent}%)</span>
              </span>
            ))}
          </div>
        </div>

        {/* Recommended Allocations Breakdown */}
        <div className="space-y-3 pt-2 border-t border-[#F3F1EB]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((cat) => {
              const allocatedPKR = Math.round((totalBudget * cat.percent) / 100);
              return (
                <div
                  key={cat.id}
                  className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9] space-y-1.5"
                >
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs font-bold text-[#1F2933]">{cat.name}</span>
                    <span className="text-sm font-bold text-[#065F46] font-serif">
                      {formatPKR(allocatedPKR)}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#667085]">{cat.description}</p>

                  <div className="pt-1 flex items-start gap-1 text-[11px] text-[#065F46]">
                    <span className="font-bold shrink-0">Tip:</span>
                    <span>{cat.savingTip}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Expandable: Advanced Percentage Adjustments */}
        <div className="pt-2 border-t border-[#F3F1EB]">
          <button
            type="button"
            onClick={() => setShowSliders(!showSliders)}
            className="w-full flex items-center justify-between text-xs font-semibold text-[#667085] hover:text-[#1F2933] py-2"
          >
            <span>Advanced: Fine-tune category percentages</span>
            {showSliders ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showSliders && (
            <div className="pt-3 space-y-3 animate-in fade-in">
              {categories.map((cat) => (
                <div key={cat.id} className="space-y-1 text-xs">
                  <div className="flex justify-between font-medium">
                    <span className="text-[#1F2933]">{cat.name}</span>
                    <span className="font-bold text-[#065F46]">{cat.percent}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={cat.percent}
                    onChange={(e) => handlePercentChange(cat.id, Number(e.target.value))}
                    className="w-full accent-[#065F46] cursor-pointer"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <Link
            href={`/marketplace?city=${encodeURIComponent(city)}`}
            className="btn-primary w-full py-3 text-xs sm:text-sm"
          >
            <span>Find Vendors in {city} for this Budget</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
