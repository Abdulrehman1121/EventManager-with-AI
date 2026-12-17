import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { SERVICE_CATEGORIES } from '@/lib/data';
import { MarketplaceItem, ServiceType, CategoryPlanRecommendation } from '@/types';

const GROQ_API_KEY = process.env.GROQ_API_KEY;

// Helper to safely parse SQLite JSON column strings
function tryParseJSON<T>(value: any, fallback: T): T {
  if (!value || typeof value !== 'string') return fallback;
  try { return JSON.parse(value); } catch { return fallback; }
}



// Mapping of Event Types to relevant service categories and percentage allocations
function getCategoryAllocations(eventType: string): { categoryId: ServiceType; weight: number; notes: string }[] {
  const lower = eventType.toLowerCase();

  if (lower.includes('wedding') || lower.includes('barat') || lower.includes('walima') || lower.includes('mehndi') || lower.includes('nikkah')) {
    return [
      { categoryId: 'venue', weight: 0.22, notes: 'Banquet hall or marquee rent with HVAC & generator backup' },
      { categoryId: 'catering', weight: 0.40, notes: 'Per-head shadi buffet or authentic mutton biryani catering' },
      { categoryId: 'dress', weight: 0.08, notes: 'Bridal lehenga & groom sherwani 3-day designer rentals' },
      { categoryId: 'decor', weight: 0.12, notes: 'Fresh floral stage, entrance tunnel, and ambient lighting' },
      { categoryId: 'photography', weight: 0.08, notes: '4K cinematography, drone pilot, and flush-mount albums' },
      { categoryId: 'transport', weight: 0.05, notes: 'Chauffeured vintage car or protocol SUV for Rukhsati' },
      { categoryId: 'salon', weight: 0.05, notes: 'Signature bridal airbrush makeover and groom styling' },
    ];
  }

  if (lower.includes('birthday')) {
    return [
      { categoryId: 'venue', weight: 0.25, notes: 'Party hall, rooftop, or garden cafe slot' },
      { categoryId: 'catering', weight: 0.38, notes: 'High tea, snack buffet, sliders, and dessert station' },
      { categoryId: 'decor', weight: 0.18, notes: 'Pastel balloon garland, custom neon sign & cake pedestal' },
      { categoryId: 'photography', weight: 0.10, notes: 'Candid event portraits & family celebration video' },
      { categoryId: 'sound', weight: 0.09, notes: 'Party sound, wireless mics, and ambient lighting' },
    ];
  }

  if (lower.includes('funeral') || lower.includes('janazah') || lower.includes('soyem')) {
    return [
      { categoryId: 'funeral_service', weight: 0.40, notes: 'Shamiana, 80 chairs, water coolers, prayer mats & mortuary chiller' },
      { categoryId: 'catering', weight: 0.35, notes: 'Soyem & Quran Khwani biryani deghs for guests and charity' },
      { categoryId: 'furniture', weight: 0.15, notes: 'Additional condolence seating & all-weather canopy tent' },
      { categoryId: 'sound', weight: 0.10, notes: 'Tilawat & Dua sound system with wireless microphones' },
    ];
  }

  if (lower.includes('corporate') || lower.includes('conference')) {
    return [
      { categoryId: 'venue', weight: 0.35, notes: 'Executive convention marquee or hotel boardroom hall' },
      { categoryId: 'catering', weight: 0.35, notes: 'Corporate high tea, executive buffet, and tea/coffee stations' },
      { categoryId: 'sound', weight: 0.18, notes: 'Conference audio, podium, wireless lapel mics & projector/LED wall' },
      { categoryId: 'photography', weight: 0.12, notes: 'Corporate media coverage, executive headshots & event recap' },
    ];
  }

  if (lower.includes('religious') || lower.includes('milad') || lower.includes('quran')) {
    return [
      { categoryId: 'catering', weight: 0.48, notes: 'Basmati beef or mutton deghs (Tabarruk & Niaz distribution)' },
      { categoryId: 'furniture', weight: 0.22, notes: 'Sanitized floor mattresses, velvet covers & gao takiye' },
      { categoryId: 'sound', weight: 0.18, notes: 'High-clarity Naat & Bayaan sound system with echo control' },
      { categoryId: 'decor', weight: 0.12, notes: 'Fresh floral stage, rose water, and ambient fragrance' },
    ];
  }

  if (lower.includes('aqeeqah')) {
    return [
      { categoryId: 'catering', weight: 0.45, notes: 'Aqeeqah goat/lamb deghs cooked with biryani & zarda' },
      { categoryId: 'venue', weight: 0.25, notes: 'Family lawn or banquet hall for welcoming guests' },
      { categoryId: 'decor', weight: 0.15, notes: 'Festive floral and balloon celebration stage' },
      { categoryId: 'photography', weight: 0.15, notes: 'Newborn, family portraits & ceremony coverage' },
    ];
  }

  // Family Gathering / Custom Default
  return [
    { categoryId: 'catering', weight: 0.45, notes: 'Live BBQ counters, freshly cooked deghs & buffet' },
    { categoryId: 'venue', weight: 0.25, notes: 'Outdoor garden lawn, farmhouse or intimate banquet hall' },
    { categoryId: 'furniture', weight: 0.15, notes: 'Comfortable seating, round tables, and canopy shade' },
    { categoryId: 'sound', weight: 0.15, notes: 'Acoustic background music and speech microphone' },
  ];
}

const CATEGORY_NAMES: Record<ServiceType, { en: string; ur: string }> = {
  venue: { en: 'Venues & Marquees', ur: 'بینکوئٹ و مارکی' },
  catering: { en: 'Catering & Shadi Menus', ur: 'کیٹرنگ و دیگیں' },
  dress: { en: 'Bridal & Groom Attire', ur: 'عروسی لباس و شیروانی' },
  decor: { en: 'Floral & Stage Decor', ur: 'اسٹیج ڈیکور و پھول' },
  photography: { en: 'Photography & Drone', ur: 'فوٹوگرافی و مووی' },
  furniture: { en: 'Furniture & Shamiana Rent', ur: 'شامیانہ و فرنیچر' },
  transport: { en: 'Cars & Protocol Transport', ur: 'گاڑیاں و ٹرانسپورٹ' },
  salon: { en: 'Bridal Makeup & Styling', ur: 'میک اپ و سیلون' },
  sound: { en: 'Sound Systems & Qawwali', ur: 'ساؤنڈ سسٹم و قوالی' },
  funeral_service: { en: 'Janazah & Memorial Support', ur: 'خدمتِ جنازہ و سوئم' },
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      eventType = 'Wedding (Barat & Reception)',
      city = 'Karachi',
      guestCount = 300,
      budgetPKR = 1500000,
      date = '2026-11-20',
      preferences = 'Family gathering with live BBQ and photography',
    } = body;

    const guestsNum = Math.max(20, Number(guestCount) || 300);
    const budgetNum = Math.max(100000, Number(budgetPKR) || 1500000);

    // 1. Determine relevant categories and budget splits
    const categoryConfigs = getCategoryAllocations(eventType);

    // 2. Query matching genuine marketplace database records for EACH category
    // Queries the real DB — if marketplace is empty, returns empty vendors (never fabricates names)
    const categoryRecommendations: CategoryPlanRecommendation[] = categoryConfigs.map((cfg) => {
      const allocatedBudget = Math.round(budgetNum * cfg.weight);
      const catId = cfg.categoryId;

      // Query DB for all listings in this category
      const allDbListings = db.prepare('SELECT * FROM listings WHERE category = ?').all(catId) as any[];

      // Parse JSON fields and normalize to MarketplaceItem shape
      const parseItem = (row: any): MarketplaceItem => ({
        ...row,
        images: tryParseJSON(row.images, []),
        features: tryParseJSON(row.features, []),
        tags: tryParseJSON(row.tags, []),
        eventCategories: tryParseJSON(row.eventCategories, []),
        vendorVerified: row.vendorVerified === 1 || row.vendorVerified === true,
        deliveryAvailable: row.deliveryAvailable === 1,
        isPopular: row.isPopular === 1,
        isDemo: row.isDemo === 1,
      });

      // Filter local vendors first
      let matchingVendors: MarketplaceItem[] = allDbListings
        .filter((item) => {
          if (city === 'All Pakistan') return true;
          return item.city === city || item.city === 'All Pakistan';
        })
        .map(parseItem);

      // If fewer than 3 local vendors, expand to nationwide catalog
      if (matchingVendors.length < 3) {
        const allNational = allDbListings.map(parseItem);
        const localIds = new Set(matchingVendors.map((m) => m.id));
        const otherVendors = allNational.filter((item) => !localIds.has(item.id));
        matchingVendors = [...matchingVendors, ...otherVendors];
      }

      // Rank vendors by verified status then rating
      matchingVendors.sort((a, b) => {
        if (a.vendorVerified && !b.vendorVerified) return -1;
        if (!a.vendorVerified && b.vendorVerified) return 1;
        return b.rating - a.rating;
      });

      // Best default pick (undefined if no vendors available)
      const defaultPick = matchingVendors[0]?.id;

      return {
        categoryId: catId,
        categoryName: CATEGORY_NAMES[catId]?.en || catId,
        categoryNameUrdu: CATEGORY_NAMES[catId]?.ur || '',
        allocatedBudget,
        suggestedPercentage: Math.round(cfg.weight * 100),
        vendors: matchingVendors, // empty array = "no vendors available yet" — never fabricated
        selectedVendorId: defaultPick,
        notes: matchingVendors.length === 0
          ? 'No available Mehfilo vendors match these requirements yet.'
          : cfg.notes,
      };
    });

    // 3. Optional Groq server-side AI advice enhancement (Never expose AI provider name)
    let aiAdviceTips: string[] = [];
    let aiSummary = '';
    let aiSummaryUrdu = '';

    const isFuneral = eventType.toLowerCase().includes('funeral') || eventType.toLowerCase().includes('janazah');

    try {
      const systemPrompt = `You are "Mehfilo AI Event Planner", Pakistan's premier event planning and budgeting expert.
You understand local Pakistani cultural customs (Barat, Walima, Mehndi, Nikkah, Dholki, Milad, Aqeeqah, Janazah & Soyem, Corporate conferences).
${isFuneral ? 'The requested event is a Janazah / Funeral. Respond with utmost compassion, dignity, and calm bereavement advice. Do not use celebratory words or emojis.' : 'Provide smart, practical money-saving advice in PKR.'}
STRICT RULE: NEVER mention the words "Groq", "Llama", or third-party AI provider names in any output.
Return ONLY a valid JSON object with:
{
  "summary": string,
  "summaryUrdu": string,
  "budgetTips": string[] (3 to 4 localized Pakistani tips)
}`;

      const userPrompt = `Event: ${eventType} in ${city}, Pakistan.
Guests: ${guestsNum}. Total Budget: PKR ${budgetNum}.
Target Date: ${date}. Preferences: ${preferences}.
Provide a concise executive summary and 4 practical Pakistani budget and logistics tips.`;

      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'qwen/qwen3.8-27b',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.6,
          max_tokens: 1000,
        }),
      });

      if (groqRes.ok) {
        const data = await groqRes.json();
        const content = data.choices?.[0]?.message?.content || '';
        const cleaned = content.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
        const parsed = JSON.parse(cleaned);
        if (parsed.summary) aiSummary = parsed.summary;
        if (parsed.summaryUrdu) aiSummaryUrdu = parsed.summaryUrdu;
        if (Array.isArray(parsed.budgetTips) && parsed.budgetTips.length > 0) {
          aiAdviceTips = parsed.budgetTips;
        }
      }
    } catch {
      // Graceful fallback to deterministic intelligence
    }

    // High quality deterministic fallback summaries and tips
    if (!aiSummary) {
      if (isFuneral) {
        aiSummary = `Dignified memorial and bereavement plan in ${city}. Priority allocations for Janazah shamiana, seating, and Soyem degh distribution.`;
        aiSummaryUrdu = `${city} میں باوقار نمازِ جنازہ اور سوئم کی انتظامات کا تخمینہ۔`;
      } else {
        aiSummary = `Tailored ${eventType} plan for ${guestsNum} guests in ${city}. Optimized budget allocation across all required categories with genuine local vendor comparisons.`;
        aiSummaryUrdu = `${city} میں ${guestsNum} مہمانوں کے لیے تقریب کا جامع بجٹ اور منتخب وینڈرز۔`;
      }
    }

    if (aiAdviceTips.length === 0) {
      if (isFuneral) {
        aiAdviceTips = [
          'Immediate 24/7 hotline dispatch can setup shamiana and 80 chairs outside residence within 90 minutes.',
          'Ordering 1 degh per 35-40 attendees for Soyem ensures zero shortage while preventing excess food wastage.',
          'Keep cold storage chiller units on ground floor with direct ventilation for maximum ease.',
          'Coordinate with local graveyard union committee 4 hours prior for grave digging and slab arrangements.',
        ];
      } else {
        aiAdviceTips = [
          `Scheduling your ${eventType.includes('Walima') ? 'Walima' : 'reception'} on a weekday or afternoon slot saves up to 20% on hall and marquee charges in ${city}.`,
          'Renting designer bridal lehengas and groom sherwanis on Mehfilo saves an average of Rs. 200,000+ compared to buying single-use couture.',
          'Standardizing catering to 1 rice dish and 1 gravied meat dish keeps price-per-head low without compromising on quality.',
          'Always allocate a 5% contingency fund in cash for day-of overtime hall fuel, driver tips, and shagun envelopes.',
        ];
      }
    }

    // 4. Construct Packages: Economy (75%), Balanced (100%), Premium (135%)
    const economyBudget = Math.round(budgetNum * 0.75);
    const balancedBudget = Math.round(budgetNum * 1.0);
    const premiumBudget = Math.round(budgetNum * 1.35);

    const economyBreakdown = categoryRecommendations.map((c) => ({
      category: c.categoryName,
      name: `${c.categoryName} (Essential Tier)`,
      estimatedCost: Math.round(economyBudget * (c.suggestedPercentage / 100)),
      notes: `Target budget for ${c.categoryName.toLowerCase()}`,
    }));

    const balancedBreakdown = categoryRecommendations.map((c) => ({
      category: c.categoryName,
      name: `${c.categoryName} (Curated Match)`,
      estimatedCost: Math.round(balancedBudget * (c.suggestedPercentage / 100)),
      notes: c.notes,
    }));

    const premiumBreakdown = categoryRecommendations.map((c) => ({
      category: c.categoryName,
      name: `${c.categoryName} (VIP Luxury)`,
      estimatedCost: Math.round(premiumBudget * (c.suggestedPercentage / 100)),
      notes: `Top-tier luxury production`,
    }));

    const timelineChecklist = isFuneral
      ? [
          {
            phase: 'First 2 Hours',
            items: [
              'Contact Mehfilo 24/7 Helpline for shamiana, 80 chairs, and water cooler dispatch',
              'Arrange mobile mortuary cold storage chiller if waiting for overseas family',
              'Coordinate with Graveyard committee for grave digging and burial slip',
            ],
          },
          {
            phase: 'Janazah Day',
            items: [
              'Confirm ambulance transport time from home to mosque and graveyard',
              'Arrange sound system and microphone for Janazah prayer announcement',
              'Distribute prayer mats (Jaye-Namaz) and drinking water bottles for attendees',
            ],
          },
          {
            phase: 'Soyem & Quran Khwani',
            items: [
              'Receive 30 Holy Quran Siparay with wooden stands at residence',
              'Schedule delivery of hot Biryani deghs for attendee dastarkhwan or distribution',
              'Confirm settlement and closing with service coordinators',
            ],
          },
        ]
      : [
          {
            phase: '30 Days Before Event',
            items: [
              'Book venue/marquee slot with initial advance deposit',
              'Finalize catering bawarchi menu tasting & price per head',
              'Select bridal lehenga and groom sherwani for rental sizing',
              'Confirm photographer, 4K film crew, and drone permissions',
            ],
          },
          {
            phase: '7 Days Before Event',
            items: [
              'Reconfirm guest headcount with caterer (+10% buffer degh)',
              'Confirm stage floral color theme and song playlist',
              'Distribute digital WhatsApp cards with Google Maps location pin',
              'Assign family transport and car driver duties',
            ],
          },
          {
            phase: 'Event Day',
            items: [
              'Inspect hall AC and backup generator 3 hours prior',
              'Salon makeup arrival on scheduled call-time',
              'Verify catering food warmers and crockery setup',
              'Assign trusted family member to manage cash envelope shagun',
            ],
          },
        ];

    const plan = {
      id: `plan-${Date.now()}`,
      title: `${eventType} in ${city} for ${guestsNum} Guests`,
      eventType,
      city,
      guests: guestsNum,
      budgetPKR: budgetNum,
      date,
      summary: aiSummary,
      summaryUrdu: aiSummaryUrdu,
      categoryRecommendations,
      packages: {
        economy: {
          name: 'Economy Package',
          tagline: 'Value for money with high quality essentials',
          totalCost: economyBudget,
          perPersonCost: Math.round(economyBudget / guestsNum),
          features: [
            'Verified AC Hall / Marquee setup',
            'Single dish catering or authentic deghs',
            'Minimal fresh flower stage setup',
            'Candid photography & HD video',
            'Rental attire options',
          ],
          costBreakdown: economyBreakdown,
          recommendedVendorIds: categoryRecommendations.map((c) => c.vendors[0]?.id).filter(Boolean) as string[],
        },
        balanced: {
          name: 'Balanced (Mehfilo Choice)',
          tagline: 'The sweet spot between luxury and sensible spending',
          totalCost: balancedBudget,
          perPersonCost: Math.round(balancedBudget / guestsNum),
          features: [
            'Premier luxury marquee with segregation',
            'Multi-course menu with live cooking counter',
            'Fresh imported rose stage with mirror walkway',
            '4K cinematic film & licensed drone coverage',
            'Designer bridal & groom rental ensemble',
          ],
          costBreakdown: balancedBreakdown,
          recommendedVendorIds: categoryRecommendations.map((c) => c.vendors[0]?.id).filter(Boolean) as string[],
        },
        premium: {
          name: 'VIP Luxury Package',
          tagline: 'Uncompromising grandiosity and five-star hospitality',
          totalCost: premiumBudget,
          perPersonCost: Math.round(premiumBudget / guestsNum),
          features: [
            'Five star hotel ballroom or waterfront lawn',
            'Extravagant live buffet stations & dessert bar',
            '35ft Hand-crafted thematic floral production',
            'Cinema camera rig (Sony FX3), drone & 3 flush mount albums',
            'Chauffeured vintage car & Prado escort protocol',
          ],
          costBreakdown: premiumBreakdown,
          recommendedVendorIds: categoryRecommendations.map((c) => c.vendors[0]?.id).filter(Boolean) as string[],
        },
      },
      timelineChecklist,
      budgetTips: aiAdviceTips,
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json({
      success: true,
      data: plan,
    });
  } catch (error: any) {
    console.error('API Plan error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to generate event plan' },
      { status: 500 }
    );
  }
}
