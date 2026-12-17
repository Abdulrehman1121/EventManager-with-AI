export function formatPKR(amount: number, short = false): string {
  if (isNaN(amount) || amount === null || amount === undefined) return 'Rs. 0';
  const rounded = Math.round(amount);
  if (short) {
    if (rounded >= 10000000) {
      return `Rs. ${(rounded / 10000000).toFixed(2)} Cr`;
    }
    if (rounded >= 100000) {
      return `Rs. ${(rounded / 100000).toFixed(1)} Lakh`;
    }
    if (rounded >= 1000) {
      return `Rs. ${(rounded / 1000).toFixed(0)}k`;
    }
  }
  // Deterministic 3-digit comma grouping (prevents Node vs browser locale hydration differences)
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `Rs. ${formatted}`;
}

export function buildWhatsAppLink(phone: string | null | undefined, text: string = ''): string {
  if (!phone || typeof phone !== 'string') return '';
  let cleanPhone = phone.replace(/[^0-9]/g, '');
  if (!cleanPhone) return '';
  // Convert local Pakistani number (03001234567) to international WhatsApp format (923001234567)
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '92' + cleanPhone.slice(1);
  } else if (!cleanPhone.startsWith('92') && cleanPhone.length === 10) {
    cleanPhone = '92' + cleanPhone;
  }
  const encodedText = encodeURIComponent(text || '');
  return `https://wa.me/${cleanPhone}${encodedText ? `?text=${encodedText}` : ''}`;
}

/**
 * Normalizes any category string or URL param alias to its canonical ServiceType ID.
 * e.g. "floral" -> "decor", "venues" -> "venue", "food" -> "catering"
 */
export function normalizeCategory(cat: string | null | undefined): string {
  if (!cat) return 'all';
  const clean = cat.toLowerCase().trim();
  if (clean === 'all' || clean === '') return 'all';

  const aliasMap: Record<string, string> = {
    // Venue aliases
    venue: 'venue',
    venues: 'venue',
    hall: 'venue',
    halls: 'venue',
    marquee: 'venue',
    marquees: 'venue',
    banquet: 'venue',
    banquets: 'venue',
    lawn: 'venue',
    lawns: 'venue',

    // Catering aliases
    catering: 'catering',
    caterer: 'catering',
    caterers: 'catering',
    food: 'catering',
    degh: 'catering',
    deghs: 'catering',
    biryani: 'catering',
    daawat: 'catering',

    // Dress aliases
    dress: 'dress',
    dresses: 'dress',
    bridal: 'dress',
    groom: 'dress',
    attire: 'dress',
    lehenga: 'dress',
    sherwani: 'dress',
    clothes: 'dress',

    // Decor & Floral aliases
    decor: 'decor',
    floral: 'decor',
    flower: 'decor',
    flowers: 'decor',
    decoration: 'decor',
    decorations: 'decor',
    stage: 'decor',
    stages: 'decor',
    lighting: 'decor',

    // Photography aliases
    photography: 'photography',
    photo: 'photography',
    photos: 'photography',
    photographer: 'photography',
    photographers: 'photography',
    video: 'photography',
    drone: 'photography',
    cinematography: 'photography',

    // Furniture / Shamiana aliases
    furniture: 'furniture',
    shamiana: 'furniture',
    tent: 'furniture',
    tents: 'furniture',
    chairs: 'furniture',
    sofa: 'furniture',

    // Transport aliases
    transport: 'transport',
    car: 'transport',
    cars: 'transport',
    rental: 'transport',
    rentals: 'transport',
    vehicle: 'transport',
    vehicles: 'transport',

    // Salon / Makeup aliases
    salon: 'salon',
    makeup: 'salon',
    parlor: 'salon',
    parlour: 'salon',
    artist: 'salon',

    // Sound / Music aliases
    sound: 'sound',
    dj: 'sound',
    music: 'sound',
    audio: 'sound',
    qawwali: 'sound',

    // Janazah / Funeral aliases
    funeral: 'funeral_service',
    funeral_service: 'funeral_service',
    janazah: 'funeral_service',
    soyem: 'funeral_service',
    mayyat: 'funeral_service',

    // Extended V13 Taxonomies
    jewellery: 'jewellery',
    jewelry: 'jewellery',
    kundan: 'jewellery',
    invitations: 'invitations',
    cards: 'invitations',
    card: 'invitations',
    printing: 'invitations',
    gifts_favors: 'gifts_favors',
    gifts: 'gifts_favors',
    favors: 'gifts_favors',
    bidh: 'gifts_favors',
    planners_staffing: 'planners_staffing',
    planner: 'planners_staffing',
    planners: 'planners_staffing',
    entertainment: 'entertainment',
    dhol: 'entertainment',
    celebrations: 'celebrations',
    corporate_services: 'corporate_services',
    religious_services: 'religious_services',
    seasonal_outdoor: 'seasonal_outdoor',
    event_tech: 'event_tech',
    custom_services: 'custom_services',
  };

  return aliasMap[clean] || clean;
}

export function matchesRomanUrdu(text: string, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.toLowerCase().trim();
  const t = text.toLowerCase();
  
  if (t.includes(q)) return true;

  // Common Roman Urdu synonyms and normalizations
  const synMap: Record<string, string[]> = {
    shadi: ['wedding', 'barat', 'walima', 'shaadi', 'biah'],
    dulhan: ['bridal', 'bride', 'dress', 'lehenga', 'gharara'],
    dulha: ['groom', 'sherwani', 'turban', 'kulla'],
    khana: ['catering', 'food', 'biryani', 'buffet', 'degh', 'deg'],
    hall: ['venue', 'marquee', 'banquet', 'lawn'],
    gaari: ['car', 'transport', 'vintage', 'mercedes', 'prado'],
    tasveer: ['photo', 'photography', 'camera', 'drone', 'album'],
    marat: ['janazah', 'funeral', 'soyem', 'chehlum', 'mayyat', 'quran khwani'],
    mayyat: ['janazah', 'funeral', 'chiller', 'grave', 'shamiana'],
    phool: ['decor', 'floral', 'flowers', 'stage', 'roses'],
    sofa: ['furniture', 'chairs', 'shamiana', 'tent'],
  };

  for (const [key, variants] of Object.entries(synMap)) {
    if (q.includes(key)) {
      if (variants.some(v => t.includes(v))) return true;
    }
    for (const v of variants) {
      if (q.includes(v) && t.includes(key)) return true;
    }
  }

  return false;
}

