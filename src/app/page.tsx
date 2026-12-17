'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { PAKISTANI_CITIES, SERVICE_CATEGORIES } from '@/lib/data';
import MarketplaceCard from '@/components/MarketplaceCard';
import AnimatedCounter from '@/components/AnimatedCounter';
import CategoryIcon from '@/components/CategoryIcon';
import {
  Search,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  MessageCircle,
  Coins,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  Utensils,
  Calculator,
  Crown,
  MapPin,
  Globe,
  Truck,
  Store,
} from 'lucide-react';

const HERO_SLIDES = [
  { image: '/images/editorial/hero-venue.webp', label: 'Curated Marquees & Banquet Halls', sublabel: 'Venues & Marquees', cta: 'View Halls', href: '/marketplace?category=venue' },
  { image: '/images/editorial/pakistani-catering-degh.jpg', label: 'Traditional Live Deghs & Royal Buffets', sublabel: 'Catering & Deghs', cta: 'Browse Caterers', href: '/marketplace?category=catering' },
  { image: '/images/editorial/bridal-couture-decor.jpg', label: 'Bridal Lehengas & Designer Royal Stages', sublabel: 'Bridal & Decor', cta: 'Explore Attire', href: '/marketplace?category=dress' },
  { image: '/images/editorial/ai-planner-experience.jpg', label: 'Instant AI Budgeting & Event Planning', sublabel: 'AI Event Planner', cta: 'Launch AI Planner', href: '/planner' },
  { image: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1200&q=80', label: 'Professional Photography & Drone', sublabel: 'Photography & Video', cta: 'Find Photographers', href: '/marketplace?category=photography' },
  { image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80', label: 'Luxury Wedding Cars & Bridal Transport', sublabel: 'Transport & Cars', cta: 'View Transport', href: '/marketplace?category=transport' },
];

function useScrollReveal() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('sr-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
    );

    // Only hide elements that are below the visible fold
    const els = document.querySelectorAll('.sr');
    els.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 100) {
        // Already visible or near viewport — show immediately
        el.classList.add('sr-visible');
      } else {
        // Below fold — apply pending hide, then reveal on scroll
        el.classList.add('sr-pending');
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, []);
}

const OCCASIONS_LIST = [
  { id: 'wedding', label: 'Weddings & Shadi', urdu: 'شادی و بیاہ', count: 'Venues, Catering & Decor' },
  { id: 'birthday', label: 'Birthdays & Parties', urdu: 'سالگرہ و تقریبات', count: 'Decor & Entertainment' },
  { id: 'corporate', label: 'Corporate & Summits', urdu: 'کارپوریٹ سیمینار', count: 'Audio, Stage & Banquets' },
  { id: 'religious', label: 'Milad & Quran Khwani', urdu: 'محافل و میلاد', count: 'Catering, Sound & Carpets' },
  { id: 'aqeeqah', label: 'Aqeeqah Ceremonies', urdu: 'عقیقہ و خاندانی تقریب', count: 'Live Daigs & Seating' },
  { id: 'funeral', label: 'Janazah Services', urdu: 'خدمتِ جنازہ', count: '24/7 Dignified Helpline', link: '/janazah-services' },
];

export default function HomePage() {
  const router = useRouter();
  const { city, setCity, language, items } = useApp();

  const [selectedOccasion, setSelectedOccasion] = useState('wedding');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useScrollReveal();

  const advance = useCallback((next: number) => {
    setIsTransitioning(true);
    setTimeout(() => { setCurrentSlide(next); setIsTransitioning(false); }, 380);
  }, []);

  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCurrentSlide((prev) => {
        setIsTransitioning(true);
        setTimeout(() => setIsTransitioning(false), 380);
        return (prev + 1) % HERO_SLIDES.length;
      });
    }, 4500);
  }, []);

  useEffect(() => {
    startTimer();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [startTimer]);

  const navSlide = (dir: 1 | -1) => {
    advance((currentSlide + dir + HERO_SLIDES.length) % HERO_SLIDES.length);
    startTimer();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      `/marketplace?event=${encodeURIComponent(selectedOccasion)}&city=${encodeURIComponent(city)}&q=${encodeURIComponent(searchQuery)}`
    );
  };

  const featuredItems = items
    .filter((item) => city === 'All Pakistan' || item.city === city || item.city === 'All Pakistan')
    .slice(0, 6);

  const slide = HERO_SLIDES[currentSlide];

  return (
    <>
      <style>{`
        .sr { opacity: 1; transform: none; }
        .sr-pending { opacity: 0; transform: translateY(20px); transition: opacity 0.55s cubic-bezier(.16,1,.3,1), transform 0.55s cubic-bezier(.16,1,.3,1); }
        .sr-pending.d1{transition-delay:.06s}.sr-pending.d2{transition-delay:.12s}.sr-pending.d3{transition-delay:.18s}
        .sr-pending.d4{transition-delay:.24s}.sr-pending.d5{transition-delay:.30s}.sr-pending.d6{transition-delay:.36s}
        .sr-pending.sr-visible { opacity: 1 !important; transform: translateY(0) !important; }
        @media (prefers-reduced-motion: reduce) {
          .sr, .sr-pending { opacity: 1 !important; transform: none !important; transition: none !important; }
        }
        .hslide{position:absolute;inset:0;transition:opacity .38s ease,transform .38s ease;}
        .hero-arrow:hover{background:rgba(0,0,0,.55)!important;}
        .hero-occ-card:hover{border-color:#065F46!important;box-shadow:0 4px 16px rgba(6,95,70,.14)!important;transform:translateY(-3px)!important;}
        .hero-featured-card:hover{box-shadow:0 8px 24px rgba(6,95,70,.1)!important;transform:translateY(-3px)!important;border-color:#065F46!important;}
      `}</style>
    <div className="space-y-10 sm:space-y-12 pb-16 overflow-x-hidden">
      {/* ═══ HERO SECTION — full-bleed with auto-rotating slideshow ═══ */}
      <section style={{ background: 'linear-gradient(135deg,#062e1f 0%,#065F46 55%,#0a4f38 100%)', position: 'relative', overflow: 'hidden', minHeight: '520px' }}>
        <div aria-hidden style={{ position: 'absolute', top: '-90px', right: '-90px', width: '460px', height: '460px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,.06) 0%,transparent 70%)', pointerEvents: 'none' }} />
        <div aria-hidden style={{ position: 'absolute', bottom: '-50px', left: '-50px', width: '300px', height: '300px', borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,255,255,.04) 0%,transparent 70%)', pointerEvents: 'none' }} />
        <svg aria-hidden style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', pointerEvents: 'none', zIndex: 2 }} viewBox="0 0 1440 60" fill="none" preserveAspectRatio="none">
          <path d="M0 60L1440 60L1440 20Q1100 60 720 40Q360 20 0 60Z" fill="#FAF9F6" />
        </svg>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" style={{ position: 'relative', zIndex: 1 }}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center py-12 sm:py-16 lg:py-20 pb-20 lg:pb-24">

            {/* LEFT: Text */}
            <div className="lg:col-span-5 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold" style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', color: '#fcd34d' }}>
                <Sparkles className="w-3.5 h-3.5" style={{ color: '#fbbf24' }} />
                <span>Har Event, Sab Kuch Ek Jagah • All Over Pakistan</span>
              </div>
              <h1 className="font-bold font-serif" style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', color: '#fff', lineHeight: 1.1 }}>
                Every Event.<br />
                <span style={{ color: '#fbbf24' }}>Everything You Need.</span>
              </h1>
              <p style={{ fontSize: 'clamp(.85rem,1.5vw,1.05rem)', color: 'rgba(209,250,229,.9)', lineHeight: 1.6, maxWidth: '440px', margin: '0 auto' }}>
                Discover vetted venues, authentic catering, and event specialists across Pakistan.
              </p>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <Link href="/planner" className="inline-flex items-center gap-2 font-bold rounded-full transition-all" style={{ background: '#fbbf24', color: '#1a2e1a', padding: '12px 28px', fontSize: '14px', boxShadow: '0 8px 24px rgba(251,191,36,.25)' }}>
                  <Sparkles className="w-4 h-4" /> Plan My Event
                </Link>
                <Link href="/marketplace" className="inline-flex items-center gap-2 font-semibold rounded-full transition-all" style={{ background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.25)', color: '#fff', padding: '12px 24px', fontSize: '14px' }}>
                  Explore Marketplace <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-1" style={{ fontSize: '12px', color: 'rgba(167,243,208,.9)' }}>
                <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" style={{ color: '#fbbf24' }} /> Nationwide</span>
                <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" style={{ color: '#fbbf24' }} /> Verified Vendors</span>
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" style={{ color: '#fbbf24' }} /> Transparent PKR</span>
                <span className="flex items-center gap-1.5"><Truck className="w-4 h-4" style={{ color: '#fbbf24' }} /> Courier Delivery</span>
              </div>
            </div>

            {/* RIGHT: Slideshow */}
            <div className="lg:col-span-7">
              <div style={{ position: 'relative', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 24px 64px rgba(0,0,0,.45)', border: '1px solid rgba(255,255,255,.12)', aspectRatio: '16/11' }}>
                {HERO_SLIDES.map((s, i) => (
                  <div key={i} className="hslide" style={{ opacity: i === currentSlide ? (isTransitioning ? 0 : 1) : 0, transform: i === currentSlide ? (isTransitioning ? 'scale(1.04)' : 'scale(1)') : 'scale(1.04)', zIndex: i === currentSlide ? 1 : 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.image} alt={s.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading={i === 0 ? 'eager' : 'lazy'} />
                  </div>
                ))}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top,rgba(0,0,0,.7) 0%,transparent 55%)', zIndex: 2, pointerEvents: 'none' }} />
                {/* Label + CTA */}
                <div style={{ position: 'absolute', bottom: '16px', left: '16px', right: '16px', zIndex: 3, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px' }}>
                  <div>
                    <span style={{ display: 'block', fontSize: '10px', fontWeight: 700, letterSpacing: '2px', color: '#fcd34d', textTransform: 'uppercase', marginBottom: '4px' }}>{slide.sublabel}</span>
                    <p style={{ color: '#fff', fontWeight: 600, fontSize: '13px', lineHeight: 1.4, maxWidth: '240px', margin: 0 }}>{slide.label}</p>
                  </div>
                  <Link href={slide.href} style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', color: '#1F2933', fontWeight: 700, padding: '8px 14px', borderRadius: '999px', fontSize: '11px', textDecoration: 'none', whiteSpace: 'nowrap' }}>
                    {slide.cta} <ArrowRight className="w-3 h-3" style={{ color: '#065F46' }} />
                  </Link>
                </div>
                {/* Arrows */}
                <button onClick={() => navSlide(-1)} className="hero-arrow" aria-label="Previous" style={{ position: 'absolute', top: '50%', left: '12px', transform: 'translateY(-50%)', zIndex: 3, width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(0,0,0,.35)', border: '1px solid rgba(255,255,255,.2)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backdropFilter: 'blur(6px)', transition: 'all .2s', padding: 0 }}>
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button onClick={() => navSlide(1)} className="hero-arrow" aria-label="Next" style={{ position: 'absolute', top: '50%', right: '12px', transform: 'translateY(-50%)', zIndex: 3, width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(0,0,0,.35)', border: '1px solid rgba(255,255,255,.2)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', backdropFilter: 'blur(6px)', transition: 'all .2s', padding: 0 }}>
                  <ChevronRight className="w-4 h-4" />
                </button>
                {/* Dots */}
                <div style={{ position: 'absolute', bottom: '50px', left: '50%', transform: 'translateX(-50%)', zIndex: 3, display: 'flex', gap: '6px', pointerEvents: 'none' }}>
                  {HERO_SLIDES.map((_, i) => (
                    <span key={i} style={{ display: 'block', borderRadius: '999px', transition: 'all .3s', width: i === currentSlide ? '20px' : '6px', height: '6px', background: i === currentSlide ? '#fbbf24' : 'rgba(255,255,255,.5)' }} />
                  ))}
                </div>
              </div>
              {/* Thumbnails */}
              <div className="flex gap-2 mt-3 justify-center">
                {HERO_SLIDES.map((s, i) => (
                  <button key={i} onClick={() => { advance(i); startTimer(); }} aria-label={`Slide ${i + 1}`}
                    style={{ width: '48px', height: '36px', borderRadius: '10px', overflow: 'hidden', border: i === currentSlide ? '2.5px solid #fbbf24' : '2px solid transparent', opacity: i === currentSlide ? 1 : 0.55, cursor: 'pointer', transition: 'all .25s', padding: 0, background: 'transparent' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} loading="lazy" />
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Search bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative" style={{ zIndex: 10 }}>
        <div className="sr bg-white rounded-3xl p-4 sm:p-6 shadow-lg border border-[#E5E2D9]">
          <form onSubmit={handleSearchSubmit} className="flex flex-col lg:flex-row items-stretch gap-3">
            <div className="flex-1 px-3 py-2 bg-[#FAF9F6] rounded-2xl border border-[#E5E2D9]">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#667085]">Occasion</label>
              <select value={selectedOccasion} onChange={(e) => setSelectedOccasion(e.target.value)} className="hero-select mt-0.5">
                <option value="wedding">Wedding (Shadi / Walima / Mehndi)</option>
                <option value="birthday">Birthday Party</option>
                <option value="family">Family Gathering (Dawat)</option>
                <option value="aqeeqah">Aqeeqah</option>
                <option value="corporate">Corporate Event</option>
                <option value="religious">Milad &amp; Quran Khwani</option>
                <option value="funeral">Funeral &amp; Memorial</option>
                <option value="all">All Events</option>
              </select>
            </div>
            <div className="w-full lg:w-48 px-3 py-2 bg-[#FAF9F6] rounded-2xl border border-[#E5E2D9]">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#667085]">City</label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className="hero-select mt-0.5">
                {PAKISTANI_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex-1 px-3 py-2 bg-[#FAF9F6] rounded-2xl border border-[#E5E2D9]">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-[#667085]">Search Services</label>
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Marquee, Biryani, Lehenga, Photography..." className="w-full text-xs sm:text-sm text-[#1F2933] placeholder:text-[#667085] bg-transparent outline-none mt-0.5" />
            </div>
            <button type="submit" className="bg-[#065F46] hover:bg-[#044E39] text-white font-semibold px-8 py-3 rounded-2xl flex items-center justify-center gap-2 transition text-xs sm:text-sm shrink-0">
              <Search className="w-4 h-4" /> Search Marketplace
            </button>
          </form>
        </div>
      </section>

      {/* BROWSE BY OCCASION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="sr flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2933] font-serif">Browse by Occasion</h2>
            <p className="text-xs text-[#667085] mt-0.5">Curated packages and vetted specialists tailored to your celebration</p>
          </div>
          <Link href="/marketplace" className="text-xs font-semibold text-[#065F46] flex items-center gap-1 transition">
            <span>View All</span><ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {OCCASIONS_LIST.map((cat, i) => (
            <Link key={cat.id} href={cat.link || `/marketplace?event=${cat.id}`}
              className={`sr d${Math.min(i + 1, 6)} hero-occ-card bg-white rounded-2xl p-4 border border-[#E5E2D9] transition text-center flex flex-col items-center justify-center space-y-2 group`}
              style={{ transition: 'all .25s' }}>
              <div className="w-11 h-11 rounded-2xl bg-[#F3F1EB] text-[#065F46] flex items-center justify-center group-hover:bg-[#065F46] group-hover:text-white transition-colors">
                <CategoryIcon id={cat.id} className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#1F2933] group-hover:text-[#065F46] transition">{cat.label}</h3>
                <span className="text-[10px] text-[#667085] block mt-0.5">{cat.count}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CURATED MARKETPLACE DISCOVERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="sr flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2933] font-serif">Popular in {city}</h2>
            <p className="text-xs text-[#667085] mt-0.5">Verified banquets, authentic catering, and top event essentials</p>
          </div>
          <Link href={`/marketplace?city=${encodeURIComponent(city)}`} className="text-xs font-semibold text-[#065F46] flex items-center gap-1 transition">
            <span>Explore all {city} listings</span><ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        {featuredItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredItems.map((item, i) => (
              <div key={item.id} className={`sr hero-featured-card d${Math.min(i + 1, 6)}`} style={{ transition: 'all .25s' }}>
                <MarketplaceCard item={item} />
              </div>
            ))}
          </div>
        ) : (
          <div className="sr bg-white rounded-3xl p-8 sm:p-10 border border-[#E5E2D9] text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#065F46]/10 text-[#065F46] flex items-center justify-center mx-auto">
              <Store className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold font-serif text-[#1F2933]">
                Bringing authentic event specialists to {city === 'All Pakistan' ? 'Pakistan' : city}
              </h3>
              <p className="text-xs text-[#667085] max-w-lg mx-auto">
                Are you an event venue, royal caterer, photographer, or bridal decorator? Join Mehfilo to connect with customers across Pakistan.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link href="/register?role=vendor" className="btn-primary text-xs px-5 py-2.5 rounded-full flex items-center gap-2">
                <span>Become a Verified Vendor</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/planner" className="bg-[#FAF9F6] hover:bg-[#F3F1EB] text-[#1F2933] border border-[#E5E2D9] text-xs font-semibold px-5 py-2.5 rounded-full flex items-center gap-2 transition">
                <Sparkles className="w-3.5 h-3.5 text-[#065F46]" />
                <span>Plan Event with AI</span>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* ═══ NATIONWIDE COVERAGE: ALL OVER PAKISTAN (SIDE-BY-SIDE MAP & CONTENT) ═══ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="sr bg-white rounded-3xl border border-[#E5E2D9] p-6 sm:p-10 lg:p-12 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Visual Column: Pakistan Map Image */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-2xl overflow-hidden border border-[#E5E2D9] shadow-lg group bg-[#FAF9F6]">
                <img
                  src="/images/pakistan_map.jpg"
                  alt="Pakistan Nationwide Event Vendor Coverage Map"
                  className="w-full h-auto object-cover group-hover:scale-[1.02] transition-transform duration-700 ease-out"
                />
                
                {/* Floating Map Badge */}
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-white/95 backdrop-blur-md border border-[#E5E2D9] rounded-2xl p-3 shadow-md flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#065F46] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <ShieldCheck className="w-5 h-5 text-[#fbbf24]" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#1F2933] flex items-center gap-1.5">
                      <span>Verified City Specialists</span>
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    </div>
                    <div className="text-[11px] text-[#667085]">
                      Karachi • Lahore • Islamabad • Peshawar • Quetta
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Side Content Column */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold bg-[#065F46]/10 text-[#065F46] border border-[#065F46]/20">
                <Globe className="w-3.5 h-3.5 text-[#065F46]" />
                <span>All Over Pakistan • Nationwide Coverage</span>
              </div>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1F2933] font-serif leading-tight">
                Event Specialists &amp; Venues in Every Major City
              </h2>

              <p className="text-xs sm:text-sm text-[#667085] leading-relaxed">
                From Lahore&apos;s historic havelis to Karachi&apos;s coastal lawns and Islamabad&apos;s scenic marquees — connect directly with Pakistan&apos;s vetted event professionals.
              </p>

              {/* 3 Key Value Pillars */}
              <div className="space-y-3 pt-1">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#065F46] border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-[#1F2933] block">Vetted Local Specialists in 15+ Cities</span>
                    <span className="text-[#667085]">
                      Marquee managers, stage artists, bridal designers &amp; certified daig masters.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center shrink-0 mt-0.5">
                    <Calculator className="w-4 h-4" />
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-[#1F2933] block">Transparent Regional Pricing</span>
                    <span className="text-[#667085]">
                      Authentic city rates and accurate buffet calculators with zero hidden fees.
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-[#1F2933] block">Nationwide Delivery &amp; Intercity Logistics</span>
                    <span className="text-[#667085]">
                      Bridal rentals, invitations, and wedding favors shipped across 100+ towns.
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick City Switcher Chips */}
              <div className="pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#667085] block mb-2">
                  Browse by City:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {['All Pakistan', 'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Peshawar', 'Multan', 'Faisalabad', 'Quetta'].map((c) => {
                    const isActive = city === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setCity(c);
                          router.push(c === 'All Pakistan' ? '/marketplace?city=All%20Pakistan' : `/marketplace?city=${encodeURIComponent(c)}`);
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition flex items-center gap-1 ${
                          isActive
                            ? 'bg-[#065F46] text-white shadow-sm'
                            : 'bg-[#FAF9F6] text-[#1F2933] border border-[#E5E2D9] hover:border-[#065F46] hover:text-[#065F46]'
                        }`}
                      >
                        <MapPin className={`w-2.5 h-2.5 ${isActive ? 'text-[#fbbf24]' : 'text-[#667085]'}`} />
                        <span>{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href="/marketplace?city=All%20Pakistan"
                  onClick={() => setCity('All Pakistan')}
                  className="btn-primary text-xs sm:text-sm px-5 py-2.5 rounded-full flex items-center gap-2 shadow-sm"
                >
                  <span>Explore All Pakistan Listings</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>

                <Link
                  href="/planner"
                  className="btn-outline text-xs sm:text-sm px-4 py-2.5 rounded-full flex items-center gap-2"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#065F46]" />
                  <span>AI Event Planner</span>
                </Link>
              </div>
            </div>

          </div>
        </div>

        {/* Nationwide Delivery Strip */}
        <div className="sr bg-gradient-to-r from-[#065F46] to-[#044E39] rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              <Truck className="w-6 h-6 text-[#fbbf24]" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#fcd34d] block">
                🇵🇰 Nationwide Doorstep Delivery
              </span>
              <h4 className="text-sm sm:text-base font-bold text-white">
                Bridal Couture Rentals &amp; Wedding Favors Shipped to 100+ Towns
              </h4>
              <p className="text-xs text-emerald-100 mt-0.5">
                Safe 3-day rental courier with tracking for lehengas, sherwanis, and luxury stationery.
              </p>
            </div>
          </div>
          <Link
            href="/marketplace?category=dress"
            className="bg-[#fbbf24] hover:bg-[#f59e0b] text-[#1a2e1a] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full shrink-0 transition"
          >
            Order Nationwide
          </Link>
        </div>

        {/* Nationwide Impact Counters */}
        <div className="sr grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          {[
            {
              num: PAKISTANI_CITIES.filter((c) => c !== 'All Pakistan').length,
              suffix: ' Hubs',
              label: 'Major Hub Cities',
              sub: 'Karachi to Peshawar',
            },
            {
              num: new Set(items.filter((item) => item.vendorVerified).map((item) => item.vendorName)).size,
              suffix: ' Vetted',
              label: 'Verified Vendors',
              sub: 'CNIC & Venue Inspected',
            },
            {
              num: items.length,
              suffix: ' Active',
              label: 'Curated Listings',
              sub: 'Halls, Daigs & Couture',
            },
            {
              num: SERVICE_CATEGORIES.length,
              suffix: ' Core',
              label: 'Event Categories',
              sub: 'All-in-One Marketplace',
            },
          ].map((stat, i) => (
            <div key={i} className="p-4 bg-white rounded-2xl border border-[#E5E2D9]">
              <div className="text-xl sm:text-2xl font-bold text-[#065F46] font-serif block">
                <AnimatedCounter value={stat.num} suffix={stat.suffix} />
              </div>
              <span className="text-xs font-bold text-[#1F2933] block mt-0.5">{stat.label}</span>
              <span className="text-[10px] text-[#667085]">{stat.sub}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ EDITORIAL FEATURE SHOWCASE — SIDE-BY-SIDE SECTIONS WITH REALISTIC AI IMAGES ═══ */}
      
      {/* SECTION 1: AI Planner & Budget Breakdown (Side-by-Side: Content Left, AI Image Right) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-[#062e1f] via-[#065F46] to-[#044E39] rounded-3xl p-6 sm:p-10 lg:p-12 text-white shadow-xl relative overflow-hidden border border-white/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Text & Features */}
            <div className="lg:col-span-6 space-y-5 text-center lg:text-left sr">
              <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold bg-white/10 border border-white/20 text-[#fcd34d]">
                <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
                <span>Mehfilo AI Event Planner</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif leading-tight text-white">
                Smart Event Planning in 60 Seconds
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed max-w-xl">
                Tell us your guest count, city, and budget in PKR. Get instant venue allocations, accurate degh counts, and verified vendor quotes.
              </p>
              
              {/* Feature checkpoints */}
              <div className="space-y-2.5 pt-1 text-left">
                <div className="flex items-start gap-3 bg-white/5 p-3 rounded-xl border border-white/10">
                  <Calculator className="w-4 h-4 text-[#fbbf24] mt-0.5 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-white block">Quantity-Aware Daig Calculation</span>
                    <span className="text-[11px] text-emerald-200">Calculates 1 Daig per 35 guests with live PKR market rates.</span>
                  </div>
                </div>
                <div className="flex items-start gap-3 bg-white/5 p-3 rounded-xl border border-white/10">
                  <CheckCircle2 className="w-4 h-4 text-[#fbbf24] mt-0.5 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-white block">Direct Vendor Quotes</span>
                    <span className="text-[11px] text-emerald-200">Side-by-side venue, catering, and decor quotes within your target budget.</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <Link
                  href="/planner"
                  className="bg-[#fbbf24] hover:bg-[#f59e0b] text-[#1a2e1a] font-bold text-xs sm:text-sm px-6 py-3 rounded-full flex items-center justify-center gap-2 transition shadow-lg"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Launch Mehfilo AI</span>
                </Link>
                <Link
                  href="/budget"
                  className="bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm px-5 py-3 rounded-full border border-white/25 transition flex items-center justify-center"
                >
                  <span>Interactive Budget</span>
                </Link>
              </div>
            </div>

            {/* Right: Realistic AI Image */}
            <div className="lg:col-span-6 sr d2">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-white/15 aspect-[4/3] group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/editorial/ai-planner-experience.jpg"
                  alt="Pakistani family and event planner reviewing wedding budget on tablet"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent pointer-events-none" />
                {/* Floating pill badge */}
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 bg-black/60 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-white/20 text-white flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-[#fcd34d] uppercase tracking-wider block">Live AI Plan</span>
                    <span className="text-xs sm:text-sm font-semibold">350 Guests • Rs. 1,450,000 Total Allocation</span>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold bg-[#065F46] text-white px-2.5 py-1 rounded-full border border-emerald-400/30">
                    Verified Plan
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Authentic Catering & Live Daigs (Side-by-Side Alternating: AI Image Left, Content Right) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-6 sm:p-10 lg:p-12 shadow-sm border border-[#E5E2D9]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            
            {/* Left: Realistic AI Image */}
            <div className="lg:col-span-6 order-2 lg:order-1 sr">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-[#E5E2D9] aspect-[4/3] group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/editorial/pakistani-catering-degh.jpg"
                  alt="Authentic Pakistani live copper degh catering over charcoal embers"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none" />
                {/* Floating pill badge */}
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 bg-black/60 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-white/20 text-white flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-[#fcd34d] uppercase tracking-wider block">Authentic Pakistani Taste</span>
                    <span className="text-xs sm:text-sm font-semibold">Dum Pukht Biryani &amp; Mutton Qorma</span>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold bg-[#B45309] text-white px-2.5 py-1 rounded-full">
                    Live Daigs
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Text & Features */}
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5 text-center lg:text-left sr d2">
              <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold bg-[#065F46]/10 border border-[#065F46]/20 text-[#065F46]">
                <Utensils className="w-3.5 h-3.5 text-[#065F46]" />
                <span>Culinary Excellence &amp; Daig Masters</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif leading-tight text-[#1F2933]">
                Traditional Daigs Cooked Fresh for Your Guests
              </h2>
              <p className="text-xs sm:text-sm text-[#667085] leading-relaxed max-w-xl">
                Slow-simmered dum pukht biryani and tender mutton korma delivered piping-hot to your hall or marquee.
              </p>

              {/* Feature list */}
              <div className="space-y-3 pt-1 text-left">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#065F46]/10 text-[#065F46] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#1F2933]">Fixed Per-Daig &amp; Per-Head Pricing</h4>
                    <p className="text-[11px] text-[#667085]">Transparent rates for 12kg meat &amp; basmati rice with zero event-day surprises.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#065F46]/10 text-[#065F46] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#1F2933]">Pre-Event Taste Testing</h4>
                    <p className="text-[11px] text-[#667085]">Sample portions available before confirming catering for 100+ guests.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#065F46]/10 text-[#065F46] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#1F2933]">Complete Shamiana &amp; Chafing Setup</h4>
                    <p className="text-[11px] text-[#667085]">Buffet servers, brass warmers, and crockery packages available on rent.</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <Link
                  href="/marketplace?category=catering"
                  className="bg-[#065F46] hover:bg-[#044E39] text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-full flex items-center justify-center gap-2 transition"
                >
                  <span>Explore Catering &amp; Daigs</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/budget"
                  className="border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6] font-semibold text-xs sm:text-sm px-5 py-3 rounded-full transition"
                >
                  <span>Calculate Food Quantity</span>
                </Link>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* SECTION 3: Bridal Couture & Stage Architecture (Side-by-Side: Content Left, AI Image Right) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#F3F1EB] rounded-3xl p-6 sm:p-10 lg:p-12 shadow-sm border border-[#E5E2D9]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">

            {/* Left: Text & Features */}
            <div className="lg:col-span-6 space-y-5 text-center lg:text-left sr">
              <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold bg-[#B45309]/10 border border-[#B45309]/20 text-[#B45309]">
                <Crown className="w-3.5 h-3.5 text-[#B45309]" />
                <span>Designer Bridal Wear &amp; Staging</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif leading-tight text-[#1F2933]">
                Royal Stage Decor &amp; Handcrafted Bridal Couture
              </h2>
              <p className="text-xs sm:text-sm text-[#667085] leading-relaxed max-w-xl">
                Bespoke stage styling, fresh floral backdrops, and hand-embroidered designer lehengas to buy or rent.
              </p>

              {/* Feature list */}
              <div className="space-y-3 pt-1 text-left">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#B45309]/10 text-[#B45309] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#1F2933]">Rent Designer Outfits &amp; Save up to 85%</h4>
                    <p className="text-[11px] text-[#667085]">Fitted bridal lehengas, sherwanis, and Kundan jewelry sets on 3-day rental.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#B45309]/10 text-[#B45309] flex items-center justify-center shrink-0 mt-0.5">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#1F2933]">Custom Stage Themes &amp; 3D Moodboards</h4>
                    <p className="text-[11px] text-[#667085]">Collaborate with top Pakistani decorators for Nikkah, Mehndi, and Barat backdrops.</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <Link
                  href="/marketplace?category=dress"
                  className="bg-[#065F46] hover:bg-[#044E39] text-white font-bold text-xs sm:text-sm px-6 py-3 rounded-full flex items-center justify-center gap-2 transition"
                >
                  <span>Browse Bridal Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/marketplace?category=decor"
                  className="border border-[#E5E2D9] text-[#1F2933] hover:bg-white font-semibold text-xs sm:text-sm px-5 py-3 rounded-full transition"
                >
                  <span>Stage &amp; Lighting Decor</span>
                </Link>
              </div>
            </div>

            {/* Right: Realistic AI Image */}
            <div className="lg:col-span-6 sr d2">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-[#E5E2D9] aspect-[4/3] group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/editorial/bridal-couture-decor.jpg"
                  alt="Pakistani bride in emerald and gold zardozi lehenga on royal wedding stage"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
                {/* Floating pill badge */}
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 bg-black/60 backdrop-blur-md p-3 sm:p-4 rounded-2xl border border-white/20 text-white flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-[#fcd34d] uppercase tracking-wider block">Emerald &amp; Gold Royal Stage</span>
                    <span className="text-xs sm:text-sm font-semibold">Handcrafted Zardozi &amp; Fresh Floral Chandeliers</span>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold bg-[#065F46] text-white px-2.5 py-1 rounded-full">
                    Bespoke &amp; Rental
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* RESPECTFUL JANAZAH CARD */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-stone-100 rounded-3xl p-6 sm:p-8 border border-stone-200/90 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 text-center md:text-left">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
              Bereavement Services • 24/7 Support
            </span>
            <h3 className="text-lg sm:text-xl font-bold text-stone-900 font-serif">
              Dignified Janazah & Soyem Arrangements
            </h3>
            <p className="text-xs text-stone-600 max-w-xl">
              Calm, respectful support for shamiana tents, chairs, prayer mats, mobile mortuary body chillers, ambulance transfer, and Soyem food degh distribution.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <a
              href="tel:+923129998877"
              className="bg-stone-900 hover:bg-black text-white font-semibold text-xs px-5 py-2.5 rounded-full transition text-center"
            >
              Helpline: +92 312 9998877
            </a>
            <Link
              href="/janazah-services"
              className="bg-white hover:bg-stone-50 text-stone-800 border border-stone-200 font-semibold text-xs px-5 py-2.5 rounded-full transition text-center"
            >
              View Services
            </Link>
          </div>
        </div>
      </section>

      {/* WHY MEHFILO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-center md:text-left">
          {[
            { Icon: Globe, title: 'All Over Pakistan Coverage', body: 'Specialists in 15+ major cities with tracked courier delivery across 100+ towns.' },
            { Icon: ShieldCheck, title: 'Verified Pakistani Vendors', body: 'Every vendor profile is vetted with CNIC and venue inspection for peace of mind.' },
            { Icon: MessageCircle, title: 'Direct WhatsApp Inquiries', body: 'Direct chats with caterers, hall managers, and designers with pre-filled quotes.' },
            { Icon: Coins, title: 'Buy, Rent or Book in PKR', body: 'Rent bridal lehengas or event furniture to save up to 85% on event costs.' },
          ].map(({ Icon, title, body }, i) => (
            <div key={i} className={`sr d${i + 1} p-6 bg-white rounded-2xl border border-[#E5E2D9] space-y-2 hover:shadow-md hover:-translate-y-1 transition-all`}>
              <Icon className="w-6 h-6 text-[#065F46] mx-auto md:mx-0" />
              <h4 className="text-sm font-bold text-[#1F2933]">{title}</h4>
              <p className="text-xs text-[#667085] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
    </>
  );
}
