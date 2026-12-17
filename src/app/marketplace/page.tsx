'use client';

import React, { useState, useMemo, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  SERVICE_CATEGORIES,
  EVENT_CATEGORIES,
  PAKISTANI_CITIES,
} from '@/lib/data';
import { EventCategory } from '@/types';
import MarketplaceCard from '@/components/MarketplaceCard';
import AnimatedCounter from '@/components/AnimatedCounter';
import { formatPKR, matchesRomanUrdu, normalizeCategory } from '@/lib/format';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  X,
  Check,
  ShieldCheck,
  Loader2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Calendar,
  Users,
  Star,
  Tag,
  Building,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

// Canonical service categories
const CANONICAL_CATEGORIES = [
  { id: 'all', label: 'All Categories' },
  { id: 'venue', label: 'Venues & Marquees' },
  { id: 'catering', label: 'Catering & Deghs' },
  { id: 'dress', label: 'Bridal & Groom Fashion' },
  { id: 'decor', label: 'Stage Decor & Floral' },
  { id: 'sound', label: 'Lighting, Sound & AV' },
  { id: 'photography', label: 'Photography & Drone' },
  { id: 'furniture', label: 'Furniture & Shamiana' },
  { id: 'salon', label: 'Beauty & Salon' },
  { id: 'jewellery', label: 'Jewellery & Sets' },
  { id: 'invitations', label: 'Invitations & Cards' },
  { id: 'gifts_favors', label: 'Gifts & Favors' },
  { id: 'transport', label: 'Cars & Transport' },
  { id: 'planners_staffing', label: 'Planners & Staffing' },
  { id: 'entertainment', label: 'Entertainment & Dhol' },
  { id: 'celebrations', label: 'Birthday & Family' },
  { id: 'corporate_services', label: 'Corporate & Expos' },
  { id: 'religious_services', label: 'Religious & Milad' },
  { id: 'funeral_service', label: 'Janazah Services' },
  { id: 'seasonal_outdoor', label: 'Outdoor & Festivals' },
  { id: 'event_tech', label: 'Event Websites & RSVP' },
  { id: 'custom_services', label: 'Custom & Specialty' },
];

const EVENT_TYPES = [
  { id: 'all', label: 'All Event Types' },
  { id: 'wedding', label: 'Wedding (Shadi/Walima)' },
  { id: 'birthday', label: 'Birthday Party' },
  { id: 'family', label: 'Family Gathering / Dawat' },
  { id: 'corporate', label: 'Corporate & Conference' },
  { id: 'religious', label: 'Religious / Milad' },
  { id: 'funeral', label: 'Funeral & Memorial' },
  { id: 'aqeeqah', label: 'Aqeeqah' },
];

const SERVICE_TYPES = [
  { id: 'all', label: 'All Services' },
  { id: 'book', label: 'Book Service' },
  { id: 'rent', label: 'Rent Item' },
  { id: 'buy', label: 'Buy Product' },
  { id: 'quote', label: 'Request Quote' },
];

const CAPACITY_PRESETS = [
  { id: 'all', label: 'Any Capacity' },
  { id: '100', label: 'Up to 100 Guests' },
  { id: '300', label: '100 to 300 Guests' },
  { id: '600', label: '300 to 600 Guests' },
  { id: '601', label: '600+ Guests' },
];

const PRICE_PRESETS = [
  { label: 'Under Rs. 50k', min: 0, max: 50000 },
  { label: 'Rs. 50k – 150k', min: 50000, max: 150000 },
  { label: 'Rs. 150k – 500k', min: 150000, max: 500000 },
  { label: 'Above Rs. 500k', min: 500000, max: 1000000 },
];

function MarketplaceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const { city: globalCity, setCity: setGlobalCity, items, bookings } = useApp();

  // Read URL parameters
  const urlCategory = normalizeCategory(searchParams.get('category'));
  const urlCity = searchParams.get('city') || globalCity || 'All Pakistan';
  const urlArea = searchParams.get('area') || '';
  const urlQuery = searchParams.get('q') || '';
  const urlEvent = searchParams.get('event') || 'all';
  const urlType = searchParams.get('type') || 'all';
  const urlSort = (searchParams.get('sort') as any) || 'recommended';
  const urlVerified = searchParams.get('verified') === 'true';
  const urlMinPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : 0;
  const urlMaxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : 1000000;
  const urlDate = searchParams.get('date') || '';
  const urlCapacity = searchParams.get('capacity') || 'all';
  const urlRating = searchParams.get('rating') ? Number(searchParams.get('rating')) : 0;
  const urlPage = searchParams.get('page') ? Math.max(1, Number(searchParams.get('page'))) : 1;

  // Local state synchronized with URL search params
  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategory);
  const [cityFilter, setCityFilter] = useState<string>(urlCity);
  const [areaFilter, setAreaFilter] = useState<string>(urlArea);
  const [query, setQuery] = useState<string>(urlQuery);
  const [selectedEvent, setSelectedEvent] = useState<string>(urlEvent);
  const [pricingType, setPricingType] = useState<string>(urlType);
  const [minPrice, setMinPrice] = useState<number>(urlMinPrice);
  const [maxPrice, setMaxPrice] = useState<number>(urlMaxPrice);
  const [eventDate, setEventDate] = useState<string>(urlDate);
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(urlVerified);
  const [capacityFilter, setCapacityFilter] = useState<string>(urlCapacity);
  const [ratingFilter, setRatingFilter] = useState<number>(urlRating);
  const [sortBy, setSortBy] = useState<'recommended' | 'price-low' | 'price-high' | 'rating' | 'newest'>(urlSort);
  const [currentPage, setCurrentPage] = useState<number>(urlPage);

  // Mobile drawer state
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  // Collapsible section toggles — 4 primary filters open, 5 advanced collapsed by default
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    location: false,
    category: false,
    price: false,
    serviceType: false,
    // Advanced filters collapsed by default
    advancedOpen: false,
    event: true,
    date: true,
    capacity: true,
    verified: true,
    rating: true,
  });

  const toggleSection = (section: string) => {
    setCollapsedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Synchronize internal state whenever searchParams change
  useEffect(() => {
    setSelectedCategory(normalizeCategory(searchParams.get('category')));
    setCityFilter(searchParams.get('city') || 'All Pakistan');
    setAreaFilter(searchParams.get('area') || '');
    setQuery(searchParams.get('q') || '');
    setSelectedEvent(searchParams.get('event') || 'all');
    setPricingType(searchParams.get('type') || 'all');
    setMinPrice(searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : 0);
    setMaxPrice(searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : 1000000);
    setEventDate(searchParams.get('date') || '');
    setVerifiedOnly(searchParams.get('verified') === 'true');
    setCapacityFilter(searchParams.get('capacity') || 'all');
    setRatingFilter(searchParams.get('rating') ? Number(searchParams.get('rating')) : 0);
    setCurrentPage(searchParams.get('page') ? Math.max(1, Number(searchParams.get('page'))) : 1);
    if (searchParams.get('sort')) {
      setSortBy(searchParams.get('sort') as any);
    }
  }, [searchParams]);

  // Synchronize URL search params
  const pushParams = (overrides: Record<string, string | number | null | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());

    const merged: Record<string, string | number | null | undefined> = {
      category: selectedCategory !== 'all' ? selectedCategory : null,
      city: cityFilter !== 'All Pakistan' ? cityFilter : null,
      area: areaFilter.trim() || null,
      q: query.trim() || null,
      event: selectedEvent !== 'all' ? selectedEvent : null,
      type: pricingType !== 'all' ? pricingType : null,
      minPrice: minPrice > 0 ? minPrice : null,
      maxPrice: maxPrice < 1000000 ? maxPrice : null,
      date: eventDate || null,
      verified: verifiedOnly ? 'true' : null,
      capacity: capacityFilter !== 'all' ? capacityFilter : null,
      rating: ratingFilter > 0 ? ratingFilter : null,
      sort: sortBy !== 'recommended' ? sortBy : null,
      page: currentPage > 1 ? currentPage : null,
      ...overrides,
    };

    Object.entries(merged).forEach(([k, v]) => {
      if (v === null || v === undefined || v === '' || v === 'all' || v === 'All Pakistan') {
        params.delete(k);
      } else {
        params.set(k, String(v));
      }
    });

    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    pushParams({ page: newPage > 1 ? newPage : null });
    if (gridRef.current) {
      gridRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const resetPageAndPush = (overrides: Record<string, string | number | null | undefined>) => {
    setCurrentPage(1);
    pushParams({ ...overrides, page: null });
  };

  const handleCategoryChange = (cat: string) => {
    const canonical = normalizeCategory(cat);
    setSelectedCategory(canonical);
    resetPageAndPush({ category: canonical !== 'all' ? canonical : null });
  };

  const handleCityChange = (newCity: string) => {
    setCityFilter(newCity);
    setGlobalCity(newCity);
    resetPageAndPush({ city: newCity !== 'All Pakistan' ? newCity : null });
  };

  const handleAreaChange = (newArea: string) => {
    setAreaFilter(newArea);
    resetPageAndPush({ area: newArea.trim() || null });
  };

  const handleEventChange = (evt: string) => {
    setSelectedEvent(evt);
    resetPageAndPush({ event: evt !== 'all' ? evt : null });
  };

  const handleTypeChange = (typ: string) => {
    setPricingType(typ);
    resetPageAndPush({ type: typ !== 'all' ? typ : null });
  };

  const handlePricePreset = (min: number, max: number) => {
    setMinPrice(min);
    setMaxPrice(max);
    resetPageAndPush({ minPrice: min > 0 ? min : null, maxPrice: max < 1000000 ? max : null });
  };

  const handlePriceCustomSubmit = () => {
    resetPageAndPush({ minPrice: minPrice > 0 ? minPrice : null, maxPrice: maxPrice < 1000000 ? maxPrice : null });
  };

  const handleDateChange = (d: string) => {
    setEventDate(d);
    resetPageAndPush({ date: d || null });
  };

  const handleCapacityChange = (cap: string) => {
    setCapacityFilter(cap);
    resetPageAndPush({ capacity: cap !== 'all' ? cap : null });
  };

  const handleRatingChange = (rt: number) => {
    const next = ratingFilter === rt ? 0 : rt;
    setRatingFilter(next);
    resetPageAndPush({ rating: next > 0 ? next : null });
  };

  const handleVerifiedToggle = () => {
    const next = !verifiedOnly;
    setVerifiedOnly(next);
    resetPageAndPush({ verified: next ? 'true' : null });
  };

  const handleSortChange = (newSort: any) => {
    setSortBy(newSort);
    resetPageAndPush({ sort: newSort !== 'recommended' ? newSort : null });
  };

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setCityFilter('All Pakistan');
    setAreaFilter('');
    setGlobalCity('All Pakistan');
    setQuery('');
    setSelectedEvent('all');
    setPricingType('all');
    setMinPrice(0);
    setMaxPrice(1000000);
    setEventDate('');
    setVerifiedOnly(false);
    setCapacityFilter('all');
    setRatingFilter(0);
    setSortBy('recommended');
    setCurrentPage(1);
    router.replace(pathname, { scroll: false });
  };

  // Comprehensive filter logic combining criteria
  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        // 1. City / Location
        if (
          cityFilter !== 'All Pakistan' &&
          item.city !== cityFilter &&
          item.city !== 'All Pakistan'
        ) {
          return false;
        }

        // Area matching if specified
        if (areaFilter.trim()) {
          const itemArea = item.area?.toLowerCase() || '';
          if (!itemArea.includes(areaFilter.toLowerCase().trim())) {
            return false;
          }
        }

        // 2. Service Category
        if (selectedCategory !== 'all' && item.category !== selectedCategory) {
          return false;
        }

        // 3. Event Type
        if (
          selectedEvent !== 'all' &&
          !item.eventCategories.includes(selectedEvent as EventCategory)
        ) {
          return false;
        }

        // 4. Service / Transaction Type
        if (pricingType !== 'all' && item.pricingType !== pricingType) {
          return false;
        }

        // 5. Price Range
        if (minPrice > 0 && item.price < minPrice) {
          return false;
        }
        // 6. Event Date Availability check against database bookings
        if (eventDate) {
          const isUnavailable = bookings.some(
            (b) =>
              b.itemId === item.id &&
              b.eventDate === eventDate &&
              (b.status === 'confirmed' || b.status === 'completed')
          );
          if (isUnavailable) {
            return false;
          }
        }

        // 7. Guest Capacity (strict database attribute check)
        if (capacityFilter !== 'all') {
          const capNum = Number(capacityFilter);
          if (!item.capacity) return false;
          if (capNum === 100 && item.capacity > 100) return false;
          if (capNum === 300 && (item.capacity < 100 || item.capacity > 300)) return false;
          if (capNum === 600 && (item.capacity < 300 || item.capacity > 600)) return false;
          if (capNum === 601 && item.capacity < 600) return false;
        }

        // 8. Verified Vendor Filter
        if (verifiedOnly && item.vendorVerified !== true) {
          return false;
        }

        // 9. Rating Filter
        if (ratingFilter > 0 && item.rating < ratingFilter) {
          return false;
        }

        // 10. Search Query with Roman Urdu matching
        if (query.trim()) {
          const searchable = `${item.title} ${item.description} ${item.vendorName} ${item.city} ${item.area} ${item.tags.join(' ')}`;
          if (!matchesRomanUrdu(searchable, query)) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') return a.price - b.price;
        if (sortBy === 'price-high') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'newest') return b.id.localeCompare(a.id);
        return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
      });
  }, [
    items,
    bookings,
    cityFilter,
    areaFilter,
    selectedCategory,
    selectedEvent,
    pricingType,
    minPrice,
    maxPrice,
    eventDate,
    capacityFilter,
    verifiedOnly,
    ratingFilter,
    query,
    sortBy,
  ]);

  // Pagination calculation (12 items per page)
  const ITEMS_PER_PAGE = 12;
  const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE) || 1;
  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredItems.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredItems, currentPage]);

  // GSAP scroll trigger & subtle card entrance
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !gridRef.current) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const cards = gridRef.current.querySelectorAll('.marketplace-card-item');
    if (!cards.length) return;

    // Animate only the visible batch smoothly
    const visibleCards = Array.from(cards).slice(0, ITEMS_PER_PAGE);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        visibleCards,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
        }
      );
    }, gridRef);

    return () => ctx.revert();
  }, [paginatedItems, currentPage]);

  // Active filters list for removable chips
  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];

    if (cityFilter !== 'All Pakistan') {
      chips.push({
        key: 'city',
        label: `City: ${cityFilter}`,
        onRemove: () => handleCityChange('All Pakistan'),
      });
    }

    if (areaFilter.trim()) {
      chips.push({
        key: 'area',
        label: `Area: ${areaFilter}`,
        onRemove: () => handleAreaChange(''),
      });
    }

    if (selectedEvent !== 'all') {
      const evtLabel = EVENT_TYPES.find((e) => e.id === selectedEvent)?.label || selectedEvent;
      chips.push({
        key: 'event',
        label: evtLabel,
        onRemove: () => handleEventChange('all'),
      });
    }

    if (selectedCategory !== 'all') {
      const catLabel = CANONICAL_CATEGORIES.find((c) => c.id === selectedCategory)?.label || selectedCategory;
      chips.push({
        key: 'category',
        label: catLabel,
        onRemove: () => handleCategoryChange('all'),
      });
    }

    if (minPrice > 0 || maxPrice < 1000000) {
      chips.push({
        key: 'price',
        label: `${formatPKR(minPrice)} – ${maxPrice < 1000000 ? formatPKR(maxPrice) : 'Any'}`,
        onRemove: () => {
          setMinPrice(0);
          setMaxPrice(1000000);
          pushParams({ minPrice: null, maxPrice: null });
        },
      });
    }

    if (pricingType !== 'all') {
      const typLabel = SERVICE_TYPES.find((t) => t.id === pricingType)?.label || pricingType;
      chips.push({
        key: 'type',
        label: typLabel,
        onRemove: () => handleTypeChange('all'),
      });
    }

    if (eventDate) {
      chips.push({
        key: 'date',
        label: `Date: ${eventDate}`,
        onRemove: () => handleDateChange(''),
      });
    }

    if (capacityFilter !== 'all') {
      const capLabel = CAPACITY_PRESETS.find((c) => c.id === capacityFilter)?.label || `${capacityFilter} guests`;
      chips.push({
        key: 'capacity',
        label: capLabel,
        onRemove: () => handleCapacityChange('all'),
      });
    }

    if (verifiedOnly) {
      chips.push({
        key: 'verified',
        label: 'Verified Only',
        onRemove: handleVerifiedToggle,
      });
    }

    if (ratingFilter > 0) {
      chips.push({
        key: 'rating',
        label: `${ratingFilter}★ & above`,
        onRemove: () => handleRatingChange(ratingFilter),
      });
    }

    if (query.trim()) {
      chips.push({
        key: 'query',
        label: `"${query.trim()}"`,
        onRemove: () => {
          setQuery('');
          pushParams({ q: null });
        },
      });
    }

    return chips;
  }, [
    cityFilter,
    areaFilter,
    selectedEvent,
    selectedCategory,
    minPrice,
    maxPrice,
    pricingType,
    eventDate,
    capacityFilter,
    verifiedOnly,
    ratingFilter,
    query,
  ]);

  // Sidebar filter markup — 4 primary filters + progressive disclosure for 5 advanced
  const renderFilterControls = () => {
    // Count active advanced filters for the badge
    const advancedActiveCount = [
      selectedEvent !== 'all',
      Boolean(eventDate),
      capacityFilter !== 'all',
      verifiedOnly,
      ratingFilter > 0,
    ].filter(Boolean).length;

    return (
    <div className="space-y-4 text-xs text-[#1F2933]">
      {/* 1. Location — City and Area */}
      <div className="border-b border-[#F3F1EB] pb-3.5">
        <button
          type="button"
          onClick={() => toggleSection('location')}
          className="w-full flex items-center justify-between font-bold text-xs uppercase tracking-wider text-[#1F2933] hover:text-[#065F46] transition mb-2"
        >
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#065F46]" />
            <span>1. Location &amp; Area</span>
          </span>
          {collapsedSections.location ? <ChevronDown className="w-3.5 h-3.5 text-[#667085]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#667085]" />}
        </button>

        {!collapsedSections.location && (
          <div className="space-y-2 pt-1">
            <select
              value={cityFilter}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl px-2.5 py-1.5 text-xs text-[#1F2933] outline-none focus:border-[#065F46]"
            >
              {PAKISTANI_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={areaFilter}
              onChange={(e) => handleAreaChange(e.target.value)}
              placeholder="Area / Town (e.g. DHA, Gulberg)"
              className="w-full bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl px-2.5 py-1.5 text-xs text-[#1F2933] outline-none focus:border-[#065F46] placeholder:text-[#9AA5B1]"
            />
          </div>
        )}
      </div>

      {/* 2. Category */}
      <div className="border-b border-[#F3F1EB] pb-3.5">
        <button
          type="button"
          onClick={() => toggleSection('category')}
          className="w-full flex items-center justify-between font-bold text-xs uppercase tracking-wider text-[#1F2933] hover:text-[#065F46] transition mb-2"
        >
          <span className="flex items-center gap-1.5">
            <Building className="w-3.5 h-3.5 text-[#065F46]" />
            <span>2. Category</span>
          </span>
          {collapsedSections.category ? <ChevronDown className="w-3.5 h-3.5 text-[#667085]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#667085]" />}
        </button>

        {!collapsedSections.category && (
          <div className="space-y-1 pt-1 max-h-48 overflow-y-auto pr-1">
            {CANONICAL_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              const count = cat.id === 'all'
                ? items.length
                : items.filter((i) => i.category === cat.id).length;

              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition text-xs ${
                    isSelected
                      ? 'bg-[#065F46]/10 text-[#065F46] font-bold'
                      : 'text-[#667085] hover:bg-[#F3F1EB] hover:text-[#1F2933]'
                  }`}
                >
                  <span className="truncate">{cat.label}</span>
                  <span className="text-[10px] text-[#9AA5B1] font-mono shrink-0 ml-1">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Price Range — PKR Range Slider & Editable Inputs */}
      <div className="border-b border-[#F3F1EB] pb-3.5">
        <button
          type="button"
          onClick={() => toggleSection('price')}
          className="w-full flex items-center justify-between font-bold text-xs uppercase tracking-wider text-[#1F2933] hover:text-[#065F46] transition mb-2"
        >
          <span className="flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-[#065F46]" />
            <span>3. Price Range (PKR)</span>
          </span>
          {collapsedSections.price ? <ChevronDown className="w-3.5 h-3.5 text-[#667085]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#667085]" />}
        </button>

        {!collapsedSections.price && (
          <div className="space-y-3 pt-1">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#667085]">
                <span>Max: {maxPrice >= 1000000 ? 'Any' : formatPKR(maxPrice)}</span>
              </div>
              <input
                type="range"
                min={10000}
                max={1000000}
                step={10000}
                value={maxPrice}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMaxPrice(val);
                  pushParams({ maxPrice: val < 1000000 ? val : null });
                }}
                className="w-full accent-[#065F46] cursor-pointer"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PRICE_PRESETS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePricePreset(p.min, p.max)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-medium border text-center transition ${
                    minPrice === p.min && maxPrice === p.max
                      ? 'border-[#065F46] bg-[#065F46]/10 text-[#065F46] font-bold'
                      : 'border-[#E5E2D9] hover:bg-[#FAF9F6] text-[#667085]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <div className="flex-1">
                <span className="text-[10px] text-[#667085] block mb-0.5">Min PKR</span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={minPrice}
                  onChange={(e) => setMinPrice(Number(e.target.value))}
                  onBlur={handlePriceCustomSubmit}
                  className="w-full border border-[#E5E2D9] rounded-lg p-1.5 text-xs bg-[#FAF9F6] outline-none focus:border-[#065F46]"
                />
              </div>
              <div className="flex-1">
                <span className="text-[10px] text-[#667085] block mb-0.5">Max PKR</span>
                <input
                  type="number"
                  min={10000}
                  step={10000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  onBlur={handlePriceCustomSubmit}
                  className="w-full border border-[#E5E2D9] rounded-lg p-1.5 text-xs bg-[#FAF9F6] outline-none focus:border-[#065F46]"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Service Type — Buy, Rent, Book, Request Quote */}
      <div className="border-b border-[#F3F1EB] pb-3.5">
        <button
          type="button"
          onClick={() => toggleSection('serviceType')}
          className="w-full flex items-center justify-between font-bold text-xs uppercase tracking-wider text-[#1F2933] hover:text-[#065F46] transition mb-2"
        >
          <span className="flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-[#065F46]" />
            <span>4. Service Type</span>
          </span>
          {collapsedSections.serviceType ? <ChevronDown className="w-3.5 h-3.5 text-[#667085]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#667085]" />}
        </button>

        {!collapsedSections.serviceType && (
          <div className="space-y-1 pt-1">
            {SERVICE_TYPES.map((typ) => {
              const isSelected = pricingType === typ.id;
              return (
                <button
                  key={typ.id}
                  onClick={() => handleTypeChange(typ.id)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition text-xs ${
                    isSelected
                      ? 'bg-[#065F46]/10 text-[#065F46] font-bold'
                      : 'text-[#667085] hover:bg-[#F3F1EB] hover:text-[#1F2933]'
                  }`}
                >
                  <span className="truncate">{typ.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-[#065F46]" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── ADVANCED FILTERS — Progressive Disclosure Toggle ── */}
      <div className="border-b border-[#F3F1EB] pb-3.5">
        <button
          type="button"
          onClick={() => toggleSection('advancedOpen')}
          className="w-full flex items-center justify-between font-bold text-xs uppercase tracking-wider text-[#1F2933] hover:text-[#065F46] transition"
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#065F46]" />
            <span>Advanced Filters</span>
            {advancedActiveCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#065F46] text-white text-[10px] flex items-center justify-center font-bold">
                {advancedActiveCount}
              </span>
            )}
          </span>
          {collapsedSections.advancedOpen ? <ChevronDown className="w-3.5 h-3.5 text-[#667085]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#667085]" />}
        </button>

        {!collapsedSections.advancedOpen && (
          <div className="space-y-3 pt-3">

            {/* Event Type */}
            <div className="border-t border-[#F3F1EB] pt-3">
              <button
                type="button"
                onClick={() => toggleSection('event')}
                className="w-full flex items-center justify-between font-semibold text-[11px] uppercase tracking-wide text-[#667085] hover:text-[#065F46] transition mb-1.5"
              >
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-[#065F46]" />
                  <span>Event Type</span>
                </span>
                {collapsedSections.event ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              </button>
              {!collapsedSections.event && (
                <div className="space-y-1">
                  {EVENT_TYPES.map((evt) => {
                    const isSelected = selectedEvent === evt.id;
                    return (
                      <button
                        key={evt.id}
                        onClick={() => handleEventChange(evt.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition text-xs ${
                          isSelected
                            ? 'bg-[#065F46]/10 text-[#065F46] font-bold'
                            : 'text-[#667085] hover:bg-[#F3F1EB] hover:text-[#1F2933]'
                        }`}
                      >
                        <span className="truncate">{evt.label}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#065F46]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Event Date */}
            <div className="border-t border-[#F3F1EB] pt-3">
              <button
                type="button"
                onClick={() => toggleSection('date')}
                className="w-full flex items-center justify-between font-semibold text-[11px] uppercase tracking-wide text-[#667085] hover:text-[#065F46] transition mb-1.5"
              >
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-[#065F46]" />
                  <span>Event Date</span>
                </span>
                {collapsedSections.date ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              </button>
              {!collapsedSections.date && (
                <input
                  type="date"
                  value={eventDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full border border-[#E5E2D9] rounded-xl px-2.5 py-1.5 text-xs bg-[#FAF9F6] outline-none focus:border-[#065F46]"
                />
              )}
            </div>

            {/* Guest Capacity */}
            <div className="border-t border-[#F3F1EB] pt-3">
              <button
                type="button"
                onClick={() => toggleSection('capacity')}
                className="w-full flex items-center justify-between font-semibold text-[11px] uppercase tracking-wide text-[#667085] hover:text-[#065F46] transition mb-1.5"
              >
                <span className="flex items-center gap-1.5">
                  <Users className="w-3 h-3 text-[#065F46]" />
                  <span>Guest Capacity</span>
                </span>
                {collapsedSections.capacity ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              </button>
              {!collapsedSections.capacity && (
                <div className="space-y-1">
                  {CAPACITY_PRESETS.map((cap) => {
                    const isSelected = capacityFilter === cap.id;
                    return (
                      <button
                        key={cap.id}
                        onClick={() => handleCapacityChange(cap.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition text-xs ${
                          isSelected
                            ? 'bg-[#065F46]/10 text-[#065F46] font-bold'
                            : 'text-[#667085] hover:bg-[#F3F1EB] hover:text-[#1F2933]'
                        }`}
                      >
                        <span>{cap.label}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#065F46]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Verified Vendors */}
            <div className="border-t border-[#F3F1EB] pt-3">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs text-[#1F2933] select-none hover:text-[#065F46] transition">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={handleVerifiedToggle}
                  className="rounded text-[#065F46] focus:ring-[#065F46] w-4 h-4 cursor-pointer"
                />
                <ShieldCheck className="w-4 h-4 text-[#065F46] shrink-0" />
                <span>Verified Vendors Only</span>
              </label>
              <span className="text-[10px] text-[#667085] block mt-1 pl-6">
                Vetted with CNIC &amp; NTN
              </span>
            </div>

            {/* Customer Rating */}
            <div className="border-t border-[#F3F1EB] pt-3">
              <button
                type="button"
                onClick={() => toggleSection('rating')}
                className="w-full flex items-center justify-between font-semibold text-[11px] uppercase tracking-wide text-[#667085] hover:text-[#065F46] transition mb-1.5"
              >
                <span className="flex items-center gap-1.5">
                  <Star className="w-3 h-3 text-[#065F46]" />
                  <span>Customer Rating</span>
                </span>
                {collapsedSections.rating ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              </button>
              {!collapsedSections.rating && (
                <div className="space-y-1.5">
                  {[4.5, 4.0].map((star) => (
                    <button
                      key={star}
                      onClick={() => handleRatingChange(star)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition text-xs ${
                        ratingFilter === star
                          ? 'bg-[#065F46]/10 text-[#065F46] font-bold'
                          : 'text-[#667085] hover:bg-[#F3F1EB] hover:text-[#1F2933]'
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <span>{star} Stars &amp; Above</span>
                        <span className="text-amber-500 font-bold">★</span>
                      </span>
                      {ratingFilter === star && <Check className="w-3.5 h-3.5 text-[#065F46]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* Reset Button */}
      <button
        type="button"
        onClick={resetAllFilters}
        className="w-full py-2.5 rounded-xl border border-[#E5E2D9] text-[#667085] hover:text-[#1F2933] hover:bg-[#FAF9F6] font-semibold text-xs flex items-center justify-center gap-1.5 transition"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>Clear All Filters</span>
      </button>
    </div>
  );
};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Top Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2933] font-serif">
            Explore Marketplace
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            Verified venues, authentic catering, and event specialists across{' '}
            <strong className="text-[#1F2933]">{cityFilter}</strong>
          </p>
        </div>

        {/* Global Search Query Form + Mobile Filter Trigger */}
        <div className="flex items-center gap-2 max-w-md w-full">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              pushParams({ q: query.trim() || null });
            }}
            className="relative flex-1"
          >
            <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search marquee, catering, photography..."
              className="w-full pl-9 pr-8 py-2.5 text-xs bg-white border border-[#E5E2D9] rounded-full outline-none focus:border-[#065F46] focus:ring-1 focus:ring-[#065F46] shadow-xs transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  pushParams({ q: null });
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1F2933]"
                aria-label="Clear Search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {/* Mobile Filter Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="md:hidden px-3.5 py-2.5 rounded-full border border-[#E5E2D9] bg-white text-[#1F2933] text-xs font-semibold flex items-center gap-1.5 shadow-xs"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#065F46]" />
            <span>Filters</span>
            {activeChips.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#065F46] text-white text-[10px] flex items-center justify-center font-bold">
                {activeChips.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="flex items-start gap-7">
        
        {/* Left Column: Desktop Sticky Sidebar (260-280px wide) */}
        <aside className="w-[270px] shrink-0 hidden md:block bg-white rounded-3xl p-5 border border-[#E5E2D9] shadow-xs sticky top-24">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#F3F1EB]">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#065F46]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#1F2933]">
                Filters
              </h2>
            </div>
            {activeChips.length > 0 && (
              <button
                onClick={resetAllFilters}
                className="text-[11px] text-[#065F46] hover:underline font-semibold"
              >
                Clear All
              </button>
            )}
          </div>

          {renderFilterControls()}
        </aside>

        {/* Right Column: Marketplace Listings & Controls */}
        <main className="flex-1 min-w-0 space-y-4">
          
          {/* Toolbar: Result Count & Sort Selector */}
          <div className="bg-white rounded-2xl px-4 py-3 border border-[#E5E2D9] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#667085] font-medium flex items-center gap-1">
              <span>Showing</span>
              <strong className="text-[#1F2933] font-bold">
                <AnimatedCounter value={filteredItems.length} />
              </strong>
              <span>
                {selectedCategory !== 'all'
                  ? CANONICAL_CATEGORIES.find((c) => c.id === selectedCategory)?.label || selectedCategory
                  : 'listings'}{' '}
                in <span className="font-semibold text-[#1F2933]">{cityFilter}</span>
              </span>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#667085] whitespace-nowrap font-medium">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl px-2.5 py-1 text-xs text-[#1F2933] outline-none focus:border-[#065F46]"
              >
                <option value="recommended">Relevance</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">Recently Added</option>
              </select>
            </div>
          </div>

          {/* Active Filter Chips Bar */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-[#667085] font-medium mr-1">Active filters:</span>
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 bg-[#F3F1EB] text-[#1F2933] px-2.5 py-1 rounded-full text-xs border border-[#E5E2D9] font-medium shadow-xs"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    className="hover:text-red-700 transition"
                    aria-label={`Remove ${chip.label}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#065F46] hover:underline ml-2"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Listings Grid: Responsive with GSAP reveal tracking */}
          {filteredItems.length > 0 ? (
            <div className="space-y-8">
              <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {paginatedItems.map((item) => (
                  <MarketplaceCard key={item.id} item={item} />
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#E5E2D9]">
                  <div className="text-xs text-[#667085]">
                    Page <strong className="text-[#1F2933]">{currentPage}</strong> of{' '}
                    <strong className="text-[#1F2933]">{totalPages}</strong> ({filteredItems.length} total listings)
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage <= 1}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6] disabled:opacity-35 disabled:cursor-not-allowed transition"
                    >
                      Previous
                    </button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => handlePageChange(pageNum)}
                          className={`w-8 h-8 rounded-xl text-xs font-bold transition flex items-center justify-center ${
                            currentPage === pageNum
                              ? 'bg-[#065F46] text-white shadow-xs'
                              : 'border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6]'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage >= totalPages}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E5E2D9] text-[#1F2933] hover:bg-[#FAF9F6] disabled:opacity-35 disabled:cursor-not-allowed transition"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : items.length === 0 ? (
            /* PRODUCTION EMPTY STATE: No vendors registered yet */
            <div className="bg-white rounded-3xl p-12 text-center border border-[#E5E2D9] shadow-xs space-y-5 max-w-xl mx-auto my-8">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-[#065F46]/10 to-[#065F46]/5 flex items-center justify-center mx-auto">
                <Building className="w-8 h-8 text-[#065F46]" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-[#1F2933] font-serif">
                  We're bringing vendors to your city.
                </h3>
                <p className="text-sm text-[#667085] max-w-sm mx-auto leading-relaxed">
                  New services are coming soon. Be among the first to explore as top-rated Pakistani vendors join Mehfilo.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <a
                  href="/signup?role=vendor"
                  className="btn-primary text-xs px-5 py-2.5 flex items-center gap-1.5"
                >
                  <span>Become a Vendor</span>
                </a>
                <button
                  onClick={() => handleCityChange('All Pakistan')}
                  className="text-xs font-semibold text-[#065F46] border border-[#065F46]/30 px-4 py-2.5 rounded-xl hover:bg-[#065F46]/5 transition"
                >
                  Explore All Pakistan
                </button>
              </div>
            </div>
          ) : (
            /* FILTER EMPTY STATE: Items exist but filters returned nothing */
            <div className="bg-white rounded-3xl p-10 text-center border border-[#E5E2D9] shadow-xs space-y-3 max-w-lg mx-auto my-8">
              <div className="w-12 h-12 rounded-2xl bg-[#F3F1EB] text-[#667085] flex items-center justify-center mx-auto">
                <Search className="w-6 h-6 text-[#667085]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1F2933] font-serif">
                  No matching listings
                </h3>
                <p className="text-xs text-[#667085] max-w-sm mx-auto leading-relaxed">
                  Try adjusting your filters or expanding your search to all of Pakistan.
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={resetAllFilters}
                  className="btn-primary text-xs px-5 py-2.5"
                >
                  Reset All Filters
                </button>
                {cityFilter !== 'All Pakistan' && (
                  <button
                    onClick={() => handleCityChange('All Pakistan')}
                    className="btn-secondary text-xs px-4 py-2.5 border border-[#E5E2D9]"
                  >
                    Search All Pakistan
                  </button>
                )}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Mobile Filter Drawer / Bottom Sheet */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />

          {/* Bottom Sheet Modal */}
          <div className="relative bg-white rounded-t-3xl max-h-[85vh] flex flex-col shadow-2xl z-10 animate-in slide-in-from-bottom duration-200">
            {/* Header with active count badge */}
            <div className="px-5 py-4 border-b border-[#E5E2D9] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#065F46]" />
                <h3 className="text-sm font-bold text-[#1F2933]">Filter Listings</h3>
                {activeChips.length > 0 && (
                  <span className="text-[10px] bg-[#065F46] text-white font-bold px-2 py-0.5 rounded-full">
                    {activeChips.length} active
                  </span>
                )}
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1 rounded-full text-[#667085] hover:text-[#1F2933]"
                aria-label="Close Filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Filters Body */}
            <div className="p-5 overflow-y-auto flex-1">
              {renderFilterControls()}
            </div>

            {/* Sticky Actions Footer */}
            <div className="p-4 border-t border-[#E5E2D9] bg-[#FAF9F6] flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={resetAllFilters}
                className="flex-1 py-3 rounded-full border border-[#E5E2D9] text-xs font-semibold text-[#667085] hover:text-[#1F2933] bg-white transition text-center"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex-1 py-3 rounded-full bg-[#065F46] hover:bg-[#044E39] text-white text-xs font-bold transition text-center shadow-xs"
              >
                Apply ({filteredItems.length} matching)
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto py-24 text-center">
          <Loader2 className="w-8 h-8 text-[#065F46] animate-spin mx-auto" />
          <p className="text-xs text-[#667085] mt-2 font-medium">Loading Mehfilo Marketplace...</p>
        </div>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
}
