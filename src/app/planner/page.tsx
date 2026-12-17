'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { PAKISTANI_CITIES } from '@/lib/data';
import { AIEventPlan, MarketplaceItem, ServiceType, CategoryPlanRecommendation } from '@/types';
import { formatPKR, buildWhatsAppLink } from '@/lib/format';
import { calculateEstimatedServiceCost, calculatePlanTotalCost } from '@/lib/calculator';
import CategoryIcon from '@/components/CategoryIcon';
import BookingModal from '@/components/BookingModal';
import VendorCompareModal from '@/components/VendorCompareModal';
import AllVendorsModal from '@/components/AllVendorsModal';
import {
  Sparkles,
  MapPin,
  Calendar,
  Users,
  Coins,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  BookmarkCheck,
  Clock,
  Check,
  Loader2,
  ChevronDown,
  RotateCcw,
  ShieldCheck,
  MessageCircle,
  AlertCircle,
  Layers,
  Sliders,
  Plus,
  Minus,
  Star,
} from 'lucide-react';
import confetti from 'canvas-confetti';

const OCCASIONS = [
  { id: 'Wedding (Barat & Reception)', label: 'Barat & Reception', urdu: 'بارات و رخصتی', iconId: 'wedding' },
  { id: 'Wedding (Walima Reception)', label: 'Walima Reception', urdu: 'دعوتِ ولیمہ', iconId: 'wedding' },
  { id: 'Wedding (Mehndi & Sangeet)', label: 'Mehndi & Mayun', urdu: 'مہندی و مایوں', iconId: 'wedding' },
  { id: 'Wedding (Nikkah Ceremony)', label: 'Nikkah & High Tea', urdu: 'نکاح کی تقریب', iconId: 'wedding' },
  { id: 'Birthday Celebration', label: 'Birthday Celebration', urdu: 'سالگرہ کی پارٹی', iconId: 'birthday' },
  { id: 'Corporate Summit / Gala', label: 'Corporate & Conference', urdu: 'کارپوریٹ ایونٹ', iconId: 'corporate' },
  { id: 'Milad & Quran Khwani', label: 'Milad & Quran Khwani', urdu: 'میلاد و محفل', iconId: 'religious' },
  { id: 'Aqeeqah Ceremony', label: 'Aqeeqah Ceremony', urdu: 'عقیقہ کی تقریب', iconId: 'aqeeqah' },
  { id: 'Family Gathering & Dawat', label: 'Family Gathering', urdu: 'خاندانی تقریب و دعوت', iconId: 'family' },
  { id: 'Funeral & Soyem Services', label: 'Janazah & Soyem', urdu: 'خدمتِ جنازہ و سوئم', iconId: 'funeral' },
];

const BUDGET_PRESETS = [
  { label: '5 Lakh', value: 500000 },
  { label: '10 Lakh', value: 1000000 },
  { label: '20 Lakh', value: 2000000 },
  { label: '35 Lakh', value: 3500000 },
  { label: '50 Lakh', value: 5000000 },
];

const GUEST_PRESETS = [50, 150, 300, 500, 800];

export default function AIPlannerPage() {
  const router = useRouter();
  const { city, setSavedPlan, addProject, items, addBooking, currentUser } = useApp();

  // Wizard state: Step 1 to 4
  const [step, setStep] = useState(1);
  const [eventType, setEventType] = useState('Wedding (Barat & Reception)');
  const [targetCity, setTargetCity] = useState(city === 'All Pakistan' ? 'Lahore' : city);
  const [eventDate, setEventDate] = useState('2026-11-20');
  const [guests, setGuests] = useState(300);
  const [budget, setBudget] = useState(1500000);
  const [preferences, setPreferences] = useState<string[]>([
    'Live BBQ counter & authentic Biryani',
    'Rent bridal & groom attire',
    'Segregated seating for ladies and gents',
  ]);

  // Generation state
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<AIEventPlan | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [bookingModalItem, setBookingModalItem] = useState<MarketplaceItem | null>(null);
  const [batchSuccess, setBatchSuccess] = useState(false);
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);

  // Shopping experience state:
  // Map of categoryId -> selected MarketplaceItem
  const [selectedVendors, setSelectedVendors] = useState<Record<string, MarketplaceItem>>({});
  // Dynamic Category Budgets adjustable in real-time without re-generating AI plan
  const [categoryBudgets, setCategoryBudgets] = useState<Record<string, number>>({});
  // Expandable category items: Map of categoryId -> boolean
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Comparison & Catalog Modals
  const [compareModalCategory, setCompareModalCategory] = useState<{
    name: string;
    id: string;
    vendors: MarketplaceItem[];
  } | null>(null);

  const [allVendorsModalCategory, setAllVendorsModalCategory] = useState<{
    name: string;
    id: string;
    vendors: MarketplaceItem[];
  } | null>(null);

  const isFuneral = eventType.toLowerCase().includes('funeral') || eventType.toLowerCase().includes('janazah');

  const togglePreference = (pref: string) => {
    if (preferences.includes(pref)) {
      setPreferences(preferences.filter((p) => p !== pref));
    } else {
      setPreferences([...preferences, pref]);
    }
  };

  const handleGeneratePlan = async () => {
    setLoading(true);
    setPlan(null);
    setSavedSuccess(false);
    setSelectedVendors({});
    setCategoryBudgets({});

    try {
      const res = await fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          city: targetCity,
          guestCount: guests,
          budgetPKR: budget,
          date: eventDate,
          preferences: preferences.join('; '),
        }),
      });

      const resData = await res.json();
      if (resData.success && resData.data) {
        const generatedPlan: AIEventPlan = resData.data;
        setPlan(generatedPlan);

        // Pre-populate selectedVendors and category budgets
        const initialSelections: Record<string, MarketplaceItem> = {};
        const initialBudgets: Record<string, number> = {};

        if (generatedPlan.categoryRecommendations) {
          for (const rec of generatedPlan.categoryRecommendations) {
            initialBudgets[rec.categoryId] = rec.allocatedBudget;
            if (rec.vendors && rec.vendors.length > 0) {
              const defaultItem = rec.vendors.find((v) => v.id === rec.selectedVendorId) || rec.vendors[0];
              initialSelections[rec.categoryId] = defaultItem;
            }
          }
        }

        setSelectedVendors(initialSelections);
        setCategoryBudgets(initialBudgets);

        if (!isFuneral) {
          try {
            confetti({
              particleCount: 80,
              spread: 60,
              origin: { y: 0.6 },
            });
          } catch {}
        }
      } else {
        alert('Could not generate plan. Please try again.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while planning. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Quantity-aware computations using calculator engine:
  const selectedVendorList = Object.values(selectedVendors);
  const totalSelectedCost = calculatePlanTotalCost(selectedVendors, guests);
  const remainingBudget = budget - totalSelectedCost;
  const budgetPercentUsed = Math.min(100, Math.round((totalSelectedCost / budget) * 100));

  const handleSelectVendor = (categoryId: string, vendor: MarketplaceItem) => {
    setSelectedVendors((prev) => ({
      ...prev,
      [categoryId]: vendor,
    }));
  };

  const handleAdjustCategoryBudget = (categoryId: string, delta: number) => {
    setCategoryBudgets((prev) => {
      const current = prev[categoryId] || 0;
      const updated = Math.max(10000, current + delta);
      return {
        ...prev,
        [categoryId]: updated,
      };
    });
  };

  const toggleCategoryExpand = (categoryId: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const getCategoryFromEventType = (type: string) => {
    const lower = type.toLowerCase();
    if (lower.includes('wedding') || lower.includes('barat') || lower.includes('walima') || lower.includes('mehndi') || lower.includes('nikkah')) return 'wedding';
    if (lower.includes('birthday')) return 'birthday';
    if (lower.includes('corporate') || lower.includes('conference')) return 'corporate';
    if (lower.includes('funeral') || lower.includes('janazah') || lower.includes('soyem')) return 'funeral';
    if (lower.includes('aqeeqah')) return 'aqeeqah';
    if (lower.includes('milad') || lower.includes('quran')) return 'religious';
    if (lower.includes('gathering') || lower.includes('dawat')) return 'family';
    return 'custom';
  };

  const handleBatchRequestQuotes = async () => {
    if (selectedVendorList.length === 0 || isSubmittingBatch) return;
    setIsSubmittingBatch(true);
    setBatchSuccess(false);

    try {
      for (const vendorItem of selectedVendorList) {
        const costCalc = calculateEstimatedServiceCost(vendorItem, guests);
        await addBooking({
          itemId: vendorItem.id,
          itemTitle: vendorItem.title,
          category: vendorItem.category,
          vendorName: vendorItem.vendorName,
          customerName: currentUser?.name || 'Muhammad Salman Ahmed',
          customerPhone: currentUser?.phone || '+92 300 1234567',
          eventDate: eventDate || '2026-11-20',
          guestsCount: guests || 200,
          totalAmount: vendorItem.pricingType === 'quote' ? 0 : costCalc.totalCost,
          paidAmount: 0,
          status: 'inquiry_submitted',
          paymentMethod: 'JazzCash',
          paymentStatus: 'unpaid',
          type: vendorItem.pricingType,
          notes: `Personalized AI Plan quotation inquiry for ${eventType} in ${targetCity}.`,
        });
      }
      setBatchSuccess(true);
      if (!isFuneral) {
        try {
          confetti({
            particleCount: 80,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch {}
      }
    } catch (err) {
      console.error('Batch quote request failed:', err);
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  const handleSaveToDashboard = () => {
    if (!plan) return;
    setSavedPlan(plan);
    addProject({
      title: plan.title,
      category: getCategoryFromEventType(eventType) as any,
      city: targetCity,
      eventDate,
      totalBudget: budget,
      spentBudget: totalSelectedCost,
      guestCount: guests,
      status: 'planning',
    });
    setSavedSuccess(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Editorial Side-by-Side Banner with Realistic AI Image */}
      {!plan && (
        <div className="bg-gradient-to-br from-[#062e1f] via-[#065F46] to-[#044E39] rounded-3xl p-6 sm:p-8 text-white border border-white/10 shadow-lg overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold bg-white/10 text-[#fcd34d] border border-white/20">
                <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
                <span>AI Event Planner</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold font-serif text-white leading-tight">
                Plan Your Event in 60 Seconds
              </h1>
              <p className="text-xs text-emerald-100 leading-relaxed max-w-lg">
                Input your guest count and PKR budget for instant degh estimates, verified marquees, and itemized quotes.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-emerald-200">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#fbbf24]" /> 1 Daig per 35 Guests</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#fbbf24]" /> Transparent PKR Quotes</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-[#fbbf24]" /> Direct WhatsApp</span>
              </div>
            </div>
            <div className="md:col-span-5">
              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] shadow-md border border-white/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/editorial/ai-planner-experience.jpg"
                  alt="Mehfilo AI Event Planning Experience"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <span className="text-[10px] font-bold text-[#fcd34d] block uppercase tracking-wider">Smart Planning</span>
                  <p className="text-xs font-semibold m-0 truncate">Verified Marquees &amp; Live Daig Allocation</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* If plan is NOT generated: Show Step-by-Step Wizard */}
      {!plan ? (
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E5E2D9] shadow-xs space-y-8">
          {/* Header & Step Indicator */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[#667085]">
              <span className="flex items-center gap-1.5 text-[#065F46] font-bold">
                <Sparkles className="w-4 h-4 text-[#065F46]" />
                Mehfilo AI Event Planner
              </span>
              <span>Step {step} of 4</span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-[#F3F1EB] h-1.5 rounded-full overflow-hidden">
              <div
                style={{ width: `${(step / 4) * 100}%` }}
                className="bg-[#065F46] h-full rounded-full transition-all duration-300"
              />
            </div>
          </div>

          {/* STEP 1: Occasion */}
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1F2933] font-serif">
                  What occasion are you planning?
                </h2>
                <p className="text-xs text-[#667085] mt-1">
                  Choose your celebration type to customize budget and vendor recommendations
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {OCCASIONS.map((occ) => {
                  const isSelected = eventType === occ.id;
                  return (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={() => setEventType(occ.id)}
                      className={`p-4 rounded-2xl border text-left flex flex-col justify-between space-y-3 transition ${
                        isSelected
                          ? 'border-[#065F46] bg-[#065F46]/10 text-[#065F46] shadow-xs ring-1 ring-[#065F46]'
                          : 'border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-xl bg-white border border-[#E5E2D9] flex items-center justify-center text-[#065F46]">
                        <CategoryIcon id={occ.iconId} className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold block">{occ.label}</span>
                        <span className="text-[10px] text-[#667085] block urdu-text" dir="rtl">
                          {occ.urdu}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: City & Date */}
          {step === 2 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1F2933] font-serif">
                  Where and when is the event?
                </h2>
                <p className="text-xs text-[#667085] mt-1">
                  Select your city and target date for authentic local market rates
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#1F2933] mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#065F46]" />
                    City in Pakistan
                  </label>
                  <select
                    value={targetCity}
                    onChange={(e) => setTargetCity(e.target.value)}
                    className="select-form"
                  >
                    {PAKISTANI_CITIES.filter((c) => c !== 'All Pakistan').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F2933] mb-1.5 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#065F46]" />
                    Target Event Date
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full text-xs sm:text-sm font-semibold border border-[#E5E2D9] rounded-2xl p-3 outline-none focus:border-[#065F46] bg-[#FAF9F6]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Guests & Budget */}
          {step === 3 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1F2933] font-serif">
                  Guest Count & Target Budget
                </h2>
                <p className="text-xs text-[#667085] mt-1">
                  Attendees count calibrates realistic per-head catering and seating costs
                </p>
              </div>

              <div className="space-y-6">
                {/* Guest Count */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-[#1F2933] flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#065F46]" />
                      Estimated Guests ({guests} Attendees)
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {GUEST_PRESETS.map((pax) => (
                      <button
                        key={pax}
                        type="button"
                        onClick={() => setGuests(pax)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          guests === pax
                            ? 'bg-[#065F46] text-white border-[#065F46]'
                            : 'border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6]'
                        }`}
                      >
                        {pax} Pax
                      </button>
                    ))}
                  </div>

                  <input
                    type="range"
                    min={30}
                    max={1200}
                    step={25}
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full accent-[#065F46]"
                  />
                </div>

                {/* Budget */}
                <div className="pt-4 border-t border-[#F3F1EB]">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold text-[#1F2933] flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-[#065F46]" />
                      Total Available Budget: {formatPKR(budget)}
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    {BUDGET_PRESETS.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setBudget(preset.value)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          budget === preset.value
                            ? 'bg-[#065F46] text-white border-[#065F46]'
                            : 'border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="range"
                    min={200000}
                    max={8000000}
                    step={100000}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full accent-[#065F46]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Traditions & Preferences */}
          {step === 4 && (
            <div className="space-y-6 animate-in fade-in">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#1F2933] font-serif">
                  Traditions & Specific Inclusions
                </h2>
                <p className="text-xs text-[#667085] mt-1">
                  Select preferences to tailor packages and services
                </p>
              </div>

              <div className="space-y-2">
                {[
                  'Live BBQ counter & authentic Biryani',
                  'Rent bridal & groom attire',
                  'Segregated seating for ladies and gents',
                  'Professional drone cinematography & teaser film',
                  'Fresh floral stage and entryway arches',
                  'Protocol vintage car rental for arrival',
                  'Air-conditioned indoor marquee with heavy generator',
                  'Sanitized shamiana & seating setup',
                ].map((pref) => {
                  const isChecked = preferences.includes(pref);
                  return (
                    <label
                      key={pref}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl border cursor-pointer transition ${
                        isChecked
                          ? 'border-[#065F46] bg-[#065F46]/5 text-[#1F2933]'
                          : 'border-[#E5E2D9] text-[#667085] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => togglePreference(pref)}
                        className="rounded text-[#065F46] focus:ring-[#065F46] w-4 h-4"
                      />
                      <span className="text-xs font-semibold">{pref}</span>
                    </label>
                  );
                })}
              </div>

              <div className="p-4 bg-[#FAF9F6] rounded-2xl border border-[#E5E2D9] text-xs text-[#667085] space-y-1">
                <span className="font-bold text-[#1F2933] block mb-1">Plan Summary:</span>
                <p>• Event: <strong className="text-[#1F2933]">{eventType}</strong> in <strong className="text-[#1F2933]">{targetCity}</strong></p>
                <p>• Guests: <strong className="text-[#1F2933]">{guests} Persons</strong> • Target Budget: <strong className="text-[#1F2933]">{formatPKR(budget)}</strong></p>
                <p>• Target Date: <strong className="text-[#1F2933]">{eventDate}</strong></p>
              </div>
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="pt-4 border-t border-[#F3F1EB] flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                id="wizard-back-btn"
                type="button"
                onClick={() => setStep(step - 1)}
                className="btn-outline text-xs px-4 py-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                id="wizard-continue-btn"
                type="button"
                onClick={() => setStep(step + 1)}
                className="btn-primary text-xs px-6 py-2.5"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                id="wizard-generate-btn"
                type="button"
                disabled={loading}
                onClick={handleGeneratePlan}
                className="btn-primary text-xs px-6 py-3"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Generating Personalized Plan with Mehfilo AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Generate Mehfilo AI Plan</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      ) : (
        /* SHOPPING-ORIENTED AI RESULTS VIEW */
        <div className="space-y-8 animate-in fade-in duration-300">
          {/* STICKY LIVE BUDGET OVERVIEW BAR */}
          <div className="sticky top-20 z-30 bg-white/95 backdrop-blur-md rounded-3xl p-5 sm:p-6 border border-[#E5E2D9] shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[#065F46] bg-[#065F46]/10 px-2.5 py-0.5 rounded-full">
                    Interactive Plan Builder
                  </span>
                  <span className="text-xs text-[#667085]">
                    {targetCity} • {guests} Guests • {eventDate}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#1F2933] font-serif mt-1">
                  {plan.title}
                </h1>
              </div>

              {/* Actions: Save & Start Over */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleSaveToDashboard}
                  disabled={savedSuccess}
                  className={`text-xs font-semibold px-4 py-2 rounded-full border transition flex items-center gap-1.5 ${
                    savedSuccess
                      ? 'bg-[#065F46]/10 border-[#065F46]/30 text-[#065F46]'
                      : 'border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#065F46]" />
                  <span>{savedSuccess ? 'Saved to Projects' : 'Save Plan'}</span>
                </button>

                <button
                  onClick={() => setPlan(null)}
                  className="p-2 rounded-full border border-[#E5E2D9] text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6] transition"
                  title="Start Over"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Over-Budget Warning Banner */}
            {remainingBudget < 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2.5 text-xs animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">
                    Budget Warning: Selected vendors exceed target by {formatPKR(Math.abs(remainingBudget))}.
                  </span>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Your current selections total {formatPKR(totalSelectedCost)} against your {formatPKR(budget)} planned budget. Use the comparison cards below to select more economical packages, or adjust category budgets.
                  </p>
                </div>
              </div>
            )}

            {/* Live Shopping Budget Meter */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#F3F1EB] text-xs">
              <div className="p-3 bg-[#FAF9F6] rounded-2xl border border-[#E5E2D9]">
                <span className="text-[11px] text-[#667085] block">Total Target Budget</span>
                <span className="text-lg font-bold text-[#1F2933] font-serif">
                  {formatPKR(budget)}
                </span>
              </div>

              <div className="p-3 bg-[#FAF9F6] rounded-2xl border border-[#E5E2D9]">
                <span className="text-[11px] text-[#667085] block">
                  Selected Vendors ({selectedVendorList.length} categories)
                </span>
                <span className="text-lg font-bold text-[#065F46] font-serif">
                  {formatPKR(totalSelectedCost)}
                </span>
              </div>

              <div className={`p-3 rounded-2xl border ${
                remainingBudget >= 0
                  ? 'bg-[#065F46]/10 border-[#065F46]/30 text-[#065F46]'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}>
                <span className="text-[11px] font-medium block">
                  {remainingBudget >= 0 ? 'Remaining Budget' : 'Exceeds Target Budget by'}
                </span>
                <span className="text-lg font-bold font-serif">
                  {formatPKR(Math.abs(remainingBudget))}
                </span>
              </div>
            </div>

            {/* Interactive Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[11px] font-semibold text-[#667085]">
                <span>Budget Utilization ({budgetPercentUsed}%)</span>
                <span>{remainingBudget >= 0 ? `${formatPKR(remainingBudget)} unallocated` : 'Over budget'}</span>
              </div>
              <div className="w-full bg-[#F3F1EB] h-2 rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, budgetPercentUsed)}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    remainingBudget >= 0 ? 'bg-[#065F46]' : 'bg-rose-600'
                  }`}
                />
              </div>
            </div>

            {/* Batch Request Button */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <p className="text-[11px] text-[#667085]">
                Compare matching options in each category. Click <strong>"Select for Plan"</strong> to swap any vendor and see budget update immediately.
              </p>

              <button
                id="batch-quote-btn"
                onClick={handleBatchRequestQuotes}
                disabled={isSubmittingBatch || batchSuccess || selectedVendorList.length === 0}
                className={`btn-primary text-xs px-5 py-2.5 shrink-0 ${
                  batchSuccess ? 'bg-[#065F46]/20 text-[#065F46] border border-[#065F46]/40' : ''
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {isSubmittingBatch
                    ? 'Submitting...'
                    : batchSuccess
                    ? 'Inquiries Sent to All Selected'
                    : `Request Quotes from Selected (${selectedVendorList.length} Vendors)`}
                </span>
              </button>
            </div>

            {batchSuccess && (
              <div className="p-3 bg-[#065F46]/10 border border-[#065F46]/30 rounded-2xl flex items-center justify-between gap-3 text-xs text-[#065F46]">
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0" />
                  Quotation requests sent to {selectedVendorList.length} vendors! Track statuses in your dashboard.
                </span>
                <button
                  onClick={() => router.push('/dashboard?tab=bookings')}
                  className="px-3 py-1 bg-[#065F46] text-white font-bold rounded-lg hover:bg-[#044E39] shrink-0"
                >
                  View Bookings
                </button>
              </div>
            )}
          </div>

          {/* CATEGORY BY CATEGORY SHOPPING SECTIONS */}
          <div className="space-y-8">
            {plan.categoryRecommendations && plan.categoryRecommendations.map((catRec) => {
              const selectedItem = selectedVendors[catRec.categoryId];
              const isExpanded = !!expandedCategories[catRec.categoryId];
              const displayList = isExpanded ? catRec.vendors : catRec.vendors.slice(0, 4);

              const currentCategoryBudget = categoryBudgets[catRec.categoryId] ?? catRec.allocatedBudget;
              const selectedCost = selectedItem ? calculateEstimatedServiceCost(selectedItem, guests).totalCost : 0;
              const isCategoryOverBudget = selectedCost > currentCategoryBudget;

              return (
                <div
                  key={catRec.categoryId}
                  className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-5"
                >
                  {/* Category Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F3F1EB]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#065F46]/10 text-[#065F46] flex items-center justify-center shrink-0">
                        <CategoryIcon id={catRec.categoryId} className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base sm:text-lg font-bold text-[#1F2933] font-serif">
                            {catRec.categoryName}
                          </h2>
                          <span className="text-xs text-[#667085] font-medium">
                            ({catRec.vendors.length} matching options)
                          </span>
                          {selectedItem && (
                            isCategoryOverBudget ? (
                              <span className="text-[10px] text-amber-900 font-semibold bg-amber-100 px-2 py-0.5 rounded-full">
                                Over Allocation by {formatPKR(selectedCost - currentCategoryBudget)}
                              </span>
                            ) : (
                              <span className="text-[10px] text-[#065F46] font-semibold bg-[#065F46]/10 px-2 py-0.5 rounded-full">
                                Within Category Budget
                              </span>
                            )
                          )}
                        </div>
                        <p className="text-[11px] text-[#667085]">
                          {catRec.notes}
                        </p>
                      </div>
                    </div>

                    {/* Adjustable Category Allocation & Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      {/* Tunable Budget Slider / Step Controls */}
                      <div className="p-2 bg-[#FAF9F6] rounded-xl border border-[#E5E2D9] flex items-center gap-2">
                        <div className="text-right">
                          <span className="text-[9px] uppercase font-bold text-[#667085] tracking-wider block">
                            Category Budget
                          </span>
                          <span className="text-xs font-bold text-[#065F46] font-serif">
                            {formatPKR(currentCategoryBudget)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleAdjustCategoryBudget(catRec.categoryId, -25000)}
                            className="p-1 rounded-lg border border-[#E5E2D9] bg-white hover:bg-[#F3F1EB] text-[#1F2933] text-[10px] font-bold"
                            title="Decrease category budget by 25,000 PKR"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustCategoryBudget(catRec.categoryId, 25000)}
                            className="p-1 rounded-lg border border-[#E5E2D9] bg-white hover:bg-[#F3F1EB] text-[#1F2933] text-[10px] font-bold"
                            title="Increase category budget by 25,000 PKR"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Compare Vendors Button */}
                      <button
                        type="button"
                        id={`compare-${catRec.categoryId}`}
                        onClick={() =>
                          setCompareModalCategory({
                            name: catRec.categoryName,
                            id: catRec.categoryId,
                            vendors: catRec.vendors,
                          })
                        }
                        className="px-3 py-2 rounded-xl text-xs font-semibold border border-[#065F46] text-[#065F46] hover:bg-[#065F46]/5 transition flex items-center justify-center gap-1.5"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Compare Side-by-Side</span>
                      </button>

                      {/* View All Matching Button */}
                      <button
                        type="button"
                        id={`view-all-${catRec.categoryId}`}
                        onClick={() =>
                          setAllVendorsModalCategory({
                            name: catRec.categoryName,
                            id: catRec.categoryId,
                            vendors: catRec.vendors,
                          })
                        }
                        className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#FAF9F6] border border-[#E5E2D9] text-[#1F2933] hover:bg-white transition flex items-center justify-center"
                      >
                        <span>View All ({catRec.vendors.length})</span>
                      </button>
                    </div>
                  </div>

                  {/* Multi-Vendor Comparison Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {displayList.map((vendor) => {
                      const isSelected = selectedItem?.id === vendor.id;
                      const costCalc = calculateEstimatedServiceCost(vendor, guests);

                      return (
                        <div
                          key={vendor.id}
                          className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 transition-all ${
                            isSelected
                              ? 'border-[#065F46] bg-[#065F46]/5 shadow-xs ring-2 ring-[#065F46]/20'
                              : 'border-[#E5E2D9] bg-white hover:border-[#CFCABF]'
                          }`}
                        >
                          <div>
                            {/* Photo & Badge */}
                            <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden bg-[#F3F1EB] mb-3">
                              <img
                                src={vendor.images[0]}
                                alt={vendor.title}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute top-2 left-2 flex items-center gap-1">
                                <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-black/80 text-white backdrop-blur-xs">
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

                            {/* Vendor Business & Title */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[#667085]">
                                <span className="truncate">{vendor.city} • {vendor.area.split(',')[0]}</span>
                                <div className="flex items-center gap-1 font-bold text-[#1F2933]">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                  <span>{vendor.rating}</span>
                                </div>
                              </div>
                              <h3 className="text-xs font-bold text-[#1F2933] line-clamp-1" title={vendor.title}>
                                {vendor.title}
                              </h3>
                              <p className="text-[11px] text-[#667085] truncate">
                                By {vendor.vendorName}
                              </p>
                            </div>

                            {/* Transparent Price Presentation */}
                            <div className="p-2.5 bg-[#FAF9F6] rounded-xl border border-[#E5E2D9] text-xs mt-2 space-y-1">
                              <div className="flex items-baseline justify-between">
                                <span className="text-[10px] text-[#667085]">Listed Rate:</span>
                                <span className="text-xs font-bold text-[#1F2933] font-serif">
                                  {vendor.pricingType === 'quote' ? 'Quotation' : formatPKR(vendor.price)}
                                  <span className="text-[10px] text-[#667085] font-normal ml-1">({vendor.priceUnit})</span>
                                </span>
                              </div>

                              <div className="pt-1 border-t border-[#E5E2D9] flex items-baseline justify-between">
                                <span className="text-[10px] font-bold text-[#065F46]">Est. Total ({guests} pax):</span>
                                <span className="text-xs font-bold text-[#065F46] font-serif">
                                  {vendor.pricingType === 'quote' ? 'Per Quote' : formatPKR(costCalc.totalCost)}
                                </span>
                              </div>

                              <p className="text-[9px] text-[#667085] italic truncate" title={costCalc.formulaExplanation}>
                                {costCalc.formulaExplanation}
                              </p>
                            </div>
                          </div>

                          {/* Card Actions */}
                          <div className="pt-2 border-t border-[#F3F1EB] space-y-1.5">
                            <button
                              type="button"
                              onClick={() => handleSelectVendor(catRec.categoryId, vendor)}
                              className={`w-full py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                                isSelected
                                  ? 'bg-[#065F46] text-white shadow-xs'
                                  : 'bg-[#F3F1EB] hover:bg-[#EAE6DC] text-[#1F2933]'
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Selected for Plan</span>
                                </>
                              ) : (
                                <span>Select for Plan</span>
                              )}
                            </button>

                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => setBookingModalItem(vendor)}
                                className="py-1.5 rounded-lg text-[11px] font-semibold border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6] transition"
                              >
                                Quote
                              </button>

                              <Link
                                href={`/marketplace/${vendor.id}`}
                                className="py-1.5 rounded-lg text-[11px] font-semibold bg-[#FAF9F6] border border-[#E5E2D9] text-[#667085] hover:text-[#1F2933] text-center transition"
                              >
                                Details
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Expand button if more than 4 items */}
                  {catRec.vendors.length > 4 && (
                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => toggleCategoryExpand(catRec.categoryId)}
                        className="text-xs font-bold text-[#065F46] hover:text-[#044E39] inline-flex items-center gap-1 px-4 py-2 rounded-full border border-[#065F46]/30 hover:bg-[#065F46]/5 transition"
                      >
                        <span>
                          {isExpanded
                            ? `Show Less (Shortlist)`
                            : `View All ${catRec.vendors.length} Matching ${catRec.categoryName}`}
                        </span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* PREPARATION TIMELINE & BUDGET TIPS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Timeline Checklist */}
            {plan.timelineChecklist && plan.timelineChecklist.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-[#1F2933] uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#065F46]" />
                  Preparation Timeline & Milestones
                </h3>
                <div className="space-y-3">
                  {plan.timelineChecklist.map((phase, pIdx) => (
                    <div key={pIdx} className="bg-[#FAF9F6] p-4 rounded-2xl border border-[#E5E2D9] text-xs space-y-2">
                      <span className="font-bold text-[#1F2933] block text-xs">
                        {phase.phase}
                      </span>
                      <ul className="space-y-1.5 text-[#667085]">
                        {phase.items.map((it, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#065F46] shrink-0 mt-0.5" />
                            <span>{it}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Smart Local Budget Tips */}
            {plan.budgetTips && plan.budgetTips.length > 0 && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-[#1F2933] uppercase tracking-wider flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[#065F46]" />
                  Mehfilo Money-Saving Wisdom
                </h3>
                <div className="space-y-3">
                  {plan.budgetTips.map((tip, idx) => (
                    <div key={idx} className="p-3.5 rounded-2xl bg-[#065F46]/5 border border-[#065F46]/20 text-xs text-[#1F2933] flex items-start gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-[#065F46]/20 text-[#065F46] font-bold flex items-center justify-center shrink-0 text-[10px]">
                        {idx + 1}
                      </div>
                      <p className="leading-relaxed">{tip}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Side-by-Side Vendor Comparison Modal */}
      {compareModalCategory && (
        <VendorCompareModal
          isOpen={!!compareModalCategory}
          onClose={() => setCompareModalCategory(null)}
          categoryName={compareModalCategory.name}
          categoryId={compareModalCategory.id}
          vendors={compareModalCategory.vendors}
          selectedVendorId={selectedVendors[compareModalCategory.id]?.id}
          guestsCount={guests}
          onSelectVendor={(catId, vendor) => {
            handleSelectVendor(catId, vendor);
            setCompareModalCategory(null);
          }}
          onRequestQuote={(vendor) => {
            setBookingModalItem(vendor);
          }}
        />
      )}

      {/* All Matching Vendors Paginated Modal */}
      {allVendorsModalCategory && (
        <AllVendorsModal
          isOpen={!!allVendorsModalCategory}
          onClose={() => setAllVendorsModalCategory(null)}
          categoryName={allVendorsModalCategory.name}
          categoryId={allVendorsModalCategory.id}
          city={targetCity}
          guestsCount={guests}
          vendors={allVendorsModalCategory.vendors}
          selectedVendorId={selectedVendors[allVendorsModalCategory.id]?.id}
          onSelectVendor={(catId, vendor) => {
            handleSelectVendor(catId, vendor);
            setAllVendorsModalCategory(null);
          }}
          onRequestQuote={(vendor) => {
            setBookingModalItem(vendor);
          }}
        />
      )}

      {/* Booking / Quotation Modal */}
      {bookingModalItem && (
        <BookingModal
          item={bookingModalItem}
          isOpen={!!bookingModalItem}
          onClose={() => setBookingModalItem(null)}
        />
      )}
    </div>
  );
}
