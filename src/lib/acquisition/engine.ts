import crypto from 'node:crypto';
import { db } from '../db.ts';
import { COMPLETE_TAXONOMY, getTaxonomyCategory } from '../taxonomy.ts';
import type { MainCategoryDef } from '../taxonomy.ts';
import { safeFetch, validateUrlSafety } from './security.ts';

export interface RawExtractedItem {
  businessName: string;
  businessWebsite?: string;
  contactPhone?: string;
  contactEmail?: string;
  city?: string;
  area?: string;
  address?: string;
  businessCategory?: string;
  businessDescription?: string;

  productTitle: string;
  productType?: 'book' | 'rent' | 'buy' | 'quote';
  categoryHint?: string;
  subcategoryHint?: string;
  description?: string;
  specifications?: Record<string, any>;
  brand?: string;
  material?: string;
  color?: string;
  size?: string;
  dimensions?: string;
  capacity?: number;
  moq?: string;
  packageInclusions?: string;
  deliveryArea?: string;
  rentalConditions?: string;
  bookingDuration?: string;

  listedPrice?: number;
  originalCurrency?: string;
  pricingUnit?: string;
  discount?: number;
  rentalRate?: number;
  perHeadCost?: number;
  packagePrice?: number;
  refundableDeposit?: number;
  priceOnRequest?: boolean;

  sourceUrl: string;
  images?: Array<{ url: string; attribution?: string; license?: string }>;
}

export interface ClassificationResult {
  category: string;
  subcategory?: string;
  confidence: number;
  explanation: string;
}

export interface DuplicateMatchResult {
  isDuplicate: boolean;
  matchedId?: string;
  matchedType?: 'business' | 'product';
  confidence: number;
  reasons: string[];
}

export class AcquisitionEngine {
  /**
   * Normalizes and cleans phone numbers according to Pakistani phone format standard
   */
  static normalizePakistaniPhone(raw?: string): string | undefined {
    if (!raw) return undefined;
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('923') && digits.length === 12) {
      return `+${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
    }
    if (digits.startsWith('03') && digits.length === 11) {
      return `+92 ${digits.slice(1, 4)} ${digits.slice(4)}`;
    }
    return raw.trim();
  }

  /**
   * Classifies an item into the 21-category taxonomy using keyword analysis & heuristics
   */
  static classifyItem(title: string, description: string = '', categoryHint: string = ''): ClassificationResult {
    const combined = `${title} ${description} ${categoryHint}`.toLowerCase();

    // 1. Direct hint mapping
    if (categoryHint) {
      const resolved = getTaxonomyCategory(categoryHint);
      if (resolved) {
        return {
          category: resolved.code,
          confidence: 0.95,
          explanation: `Explicit source category hint '${categoryHint}' mapped directly to canonical category '${resolved.name}'.`,
        };
      }
    }

    // 2. Keyword rules with weights
    const categoryScores: Record<string, { score: number; matchedWords: string[] }> = {};

    const keywordRules: Record<string, string[]> = {
      venue: ['marquee', 'hall', 'banquet', 'farmhouse', 'lawn', 'rooftop', 'ballroom', 'wedding hall', 'shadi hall', 'palace'],
      catering: ['daig', 'degh', 'biryani', 'qorma', 'catering', 'caterer', 'buffet', 'per head', 'hi-tea', 'pulao', 'pakwan', 'kheer'],
      decor: ['stage', 'floral', 'flower', 'mandap', 'arch', 'backdrop', 'flower decor', 'mehndi decor', 'candelabra', 'centerpiece'],
      furniture: ['shamiana', 'canopy', 'tent', 'chiavari', 'dior chair', 'sofa rental', 'heater rental', 'chafing dish', 'generator'],
      sound: ['sound system', 'jbl', 'speakers', 'mic', 'led screen', 'smd screen', 'sharpie', 'fairy light', 'ambient light', 'stage lights'],
      photography: ['photographer', 'cinematography', 'wedding album', 'drone coverage', 'videography', 'candid photoshoot', 'photobooth'],
      dress: ['lehenga', 'sherwani', 'bridal maxi', 'barat dress', 'walima dress', 'gown', 'kurta', 'pagri', 'turban', 'dress rental'],
      salon: ['bridal makeup', 'makeover', 'mehndi artist', 'party makeup', 'hair styling', 'groom salon', 'facial', 'henna'],
      jewellery: ['kundan', 'bridal set', 'polki', 'zircon', 'choker', 'jhumka', 'matha patti', 'gold plated', 'jewellery rental'],
      invitations: ['wedding card', 'invitation card', 'rsvp', 'digital invite', 'welcome board', 'boxed card', 'acrylic card'],
      gifts_favors: ['bidh', 'favor box', 'mithai box', 'hampers', 'souvenir', 'potli'],
      transport: ['wedding car', 'limo', 'prado rental', 'coaster', 'barat bus', 'decorated car', 'vintage car'],
      planners_staffing: ['wedding planner', 'event coordinator', 'valet parking', 'waiters crew', 'event hostess', 'security guards'],
      entertainment: ['dhol', 'qawwali', 'sufi', 'emcee', 'host', 'anchor', 'musicians'],
      celebrations: ['birthday', 'balloon arch', 'fondant cake', 'theme party', 'kids party'],
      corporate_services: ['conference', 'seminar', 'expo booth', 'trade show', 'shell scheme', 'corporate hi-tea'],
      religious_services: ['milad', 'majlis', 'quran khwani', 'langar', 'niaz', 'tabarruk', 'iftar'],
      funeral_service: ['janazah', 'funeral', 'mayyat', 'soyem', 'chehlum', 'ambulance', 'mortuary', 'shroud'],
      seasonal_outdoor: ['sports day', 'annual function', 'school fair', 'festival stall', 'outdoor exhibition'],
      event_tech: ['wedding website', 'qr checkin', 'live stream', 'digital guestbook', 'rsvp portal'],
      custom_services: ['cold fire', 'dry ice cloud', 'floral chadar', 'pyro', 'specialty entry'],
    };

    for (const [catCode, keywords] of Object.entries(keywordRules)) {
      categoryScores[catCode] = { score: 0, matchedWords: [] };
      for (const kw of keywords) {
        if (combined.includes(kw)) {
          categoryScores[catCode].score += kw.length > 6 ? 2.5 : 1.5;
          categoryScores[catCode].matchedWords.push(kw);
        }
      }
    }

    let bestCat = 'venue';
    let maxScore = 0;
    let bestMatches: string[] = [];

    for (const [code, { score, matchedWords }] of Object.entries(categoryScores)) {
      if (score > maxScore) {
        maxScore = score;
        bestCat = code;
        bestMatches = matchedWords;
      }
    }

    const confidence = maxScore >= 4 ? 0.92 : maxScore >= 2 ? 0.78 : 0.60;
    const catDef = COMPLETE_TAXONOMY.find((c) => c.code === bestCat) || COMPLETE_TAXONOMY[0];

    return {
      category: bestCat,
      confidence,
      explanation:
        bestMatches.length > 0
          ? `Matched canonical keywords [${bestMatches.join(', ')}] in title/description (${(confidence * 100).toFixed(0)}% confidence).`
          : `Default fallback classification to ${catDef.name} based on generic catalog matching.`,
    };
  }

  /**
   * Checks for duplicate businesses or products
   */
  static detectDuplicates(item: RawExtractedItem): DuplicateMatchResult {
    const reasons: string[] = [];

    // 1. Check exact source URL match
    const existingUrl = db.prepare('SELECT id FROM discovered_products WHERE sourceUrl = ?').get(item.sourceUrl) as any;
    if (existingUrl) {
      return {
        isDuplicate: true,
        matchedId: existingUrl.id,
        matchedType: 'product',
        confidence: 1.0,
        reasons: ['Exact source URL match in discovered catalog.'],
      };
    }

    // 2. Check business phone number match
    if (item.contactPhone) {
      const normalizedPhone = this.normalizePakistaniPhone(item.contactPhone);
      if (normalizedPhone) {
        const existingBizPhone = db.prepare('SELECT id, originalBusinessName FROM discovered_businesses WHERE contactPhone = ?').get(normalizedPhone) as any;
        if (existingBizPhone) {
          reasons.push(`Business contact phone (${normalizedPhone}) matches existing registered business '${existingBizPhone.originalBusinessName}'`);
        }

        const existingVendorPhone = db.prepare('SELECT id, businessName FROM vendors WHERE phone = ? OR whatsapp = ?').get(normalizedPhone, normalizedPhone.replace(/\D/g, '')) as any;
        if (existingVendorPhone) {
          reasons.push(`Contact phone matches active verified marketplace vendor '${existingVendorPhone.businessName}'`);
        }
      }
    }

    // 3. Check exact business website domain
    if (item.businessWebsite) {
      try {
        const domain = new URL(item.businessWebsite).hostname.toLowerCase();
        const existingDomain = db.prepare("SELECT id, originalBusinessName FROM discovered_businesses WHERE publicWebsite LIKE '%' || ? || '%'").get(domain) as any;
        if (existingDomain) {
          reasons.push(`Public website domain '${domain}' matches discovered business '${existingDomain.originalBusinessName}'`);
        }
      } catch {}
    }

    // 4. Product title similarity under same business
    const existingTitle = db.prepare('SELECT id, title FROM discovered_products WHERE title = ?').get(item.productTitle) as any;
    if (existingTitle) {
      reasons.push(`Exact product title match '${item.productTitle}' already in staging queue.`);
    }

    if (reasons.length > 0) {
      return {
        isDuplicate: true,
        confidence: reasons.length >= 2 ? 0.95 : 0.85,
        reasons,
      };
    }

    return {
      isDuplicate: false,
      confidence: 0,
      reasons: [],
    };
  }

  /**
   * Ingests a raw extracted item into the staged acquisition tables with provenance & audit
   */
  static ingestItem(item: RawExtractedItem, sourceId: string, jobId?: string): { success: boolean; businessId: string; productId: string; reviewId: string } {
    const now = new Date().toISOString();
    const classification = this.classifyItem(item.productTitle, item.description, item.categoryHint);
    const duplicateCheck = this.detectDuplicates(item);

    const businessId = `biz-${crypto.randomBytes(6).toString('hex')}`;
    const productId = `prod-${crypto.randomBytes(6).toString('hex')}`;
    const reviewId = `rev-${crypto.randomBytes(6).toString('hex')}`;

    // Normalize pricing & attributes
    const isPriceOnRequest = Boolean(item.priceOnRequest || !item.listedPrice || item.listedPrice <= 0);
    const normalizedPricePkr: number | null = isPriceOnRequest ? null : (item.listedPrice ?? null);
    const rentalRate: number | null = item.rentalRate ?? null;
    const perHeadCost: number | null = item.perHeadCost ?? null;
    const packagePrice: number | null = item.packagePrice ?? null;
    const refundableDeposit: number = item.refundableDeposit ?? 0;
    const discount: number = item.discount ?? 0;
    const moq: string | null = item.moq ?? null;
    const pkgInclusions: string | null = item.packageInclusions ?? null;
    const deliveryArea: string | null = item.deliveryArea ?? null;
    const rentalConditions: string | null = item.rentalConditions ?? null;
    const bookingDuration: string | null = item.bookingDuration ?? null;
    const brand: string | null = item.brand ?? null;
    const material: string | null = item.material ?? null;
    const color: string | null = item.color ?? null;
    const size: string | null = item.size ?? null;
    const dimensions: string | null = item.dimensions ?? null;
    const capacity: number | null = item.capacity ?? null;
    const desc: string | null = item.description ?? null;
    const subcat: string | null = item.subcategoryHint ?? null;

    // 1. Ingest Discovered Business
    db.prepare(`
      INSERT OR REPLACE INTO discovered_businesses (
        id, sourceId, originalBusinessName, publicWebsite, sourceUrl, category, subcategory,
        contactPhone, contactEmail, city, area, address, description, status, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DISCOVERED', ?, ?)
    `).run(
      businessId,
      sourceId,
      item.businessName || 'Authorized Supplier Business',
      item.businessWebsite || null,
      item.sourceUrl,
      classification.category,
      subcat,
      this.normalizePakistaniPhone(item.contactPhone) || null,
      item.contactEmail || null,
      item.city || 'Karachi',
      item.area || 'Clifton / DHA',
      item.address || null,
      item.businessDescription || null,
      now,
      now
    );

    // 2. Ingest Discovered Product
    db.prepare(`
      INSERT OR REPLACE INTO discovered_products (
        id, businessId, sourceId, title, category, subcategory, productType, description,
        specificationsJson, brand, material, color, size, dimensions, capacity, moq,
        packageInclusions, deliveryArea, rentalConditions, bookingDuration, listedPrice,
        originalCurrency, normalizedPricePkr, pricingUnit, discount, rentalRate, perHeadCost,
        packagePrice, refundableDeposit, priceOnRequest, availabilityStatus, sourceUrl, status,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published_indication', ?, 'DISCOVERED', ?, ?)
    `).run(
      productId,
      businessId,
      sourceId,
      item.productTitle,
      classification.category,
      subcat,
      item.productType || 'book',
      desc,
      item.specifications ? JSON.stringify(item.specifications) : null,
      brand,
      material,
      color,
      size,
      dimensions,
      capacity,
      moq,
      pkgInclusions,
      deliveryArea,
      rentalConditions,
      bookingDuration,
      normalizedPricePkr,
      item.originalCurrency || 'PKR',
      normalizedPricePkr,
      item.pricingUnit || 'fixed package',
      discount,
      rentalRate,
      perHeadCost,
      packagePrice,
      refundableDeposit,
      isPriceOnRequest ? 1 : 0,
      item.sourceUrl,
      now,
      now
    );

    // 3. Ingest Source Price
    if (normalizedPricePkr) {
      db.prepare(`
        INSERT INTO source_prices (
          id, productId, sourceUrl, listedPrice, currency, normalizedPkr, pricingUnit, priceType, verifiedAt, isStale, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'published_catalog_price', ?, 0, 'Extracted from authorized source')
      `).run(
        `prc-${crypto.randomBytes(6).toString('hex')}`,
        productId,
        item.sourceUrl,
        normalizedPricePkr,
        item.originalCurrency || 'PKR',
        normalizedPricePkr,
        item.pricingUnit || 'fixed package',
        now
      );
    }

    // 4. Ingest Images (with attribution and license flags)
    if (item.images && Array.isArray(item.images)) {
      for (const img of item.images) {
        if (!img.url) continue;
        const hash = crypto.createHash('md5').update(img.url).digest('hex');
        db.prepare(`
          INSERT INTO source_images (
            id, productId, businessId, originalUrl, attribution, licenseType, isPermitted, mimeType, imageHash, isDuplicate, createdAt
          ) VALUES (?, ?, ?, ?, ?, ?, 1, 'image/jpeg', ?, 0, ?)
        `).run(
          `img-${crypto.randomBytes(6).toString('hex')}`,
          productId,
          businessId,
          img.url,
          img.attribution || `Image courtesy of ${item.businessName || 'Source'}`,
          img.license || 'supplier_authorized',
          hash,
          now
        );
      }
    }

    // 5. Ingest Import Review Queue
    db.prepare(`
      INSERT INTO import_review_queue (
        id, targetType, targetId, suggestedCategory, suggestedSubcategory, confidenceScore,
        classificationExplanation, duplicateCandidateId, reviewStatus, adminNotes, createdAt
      ) VALUES (?, 'product', ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
    `).run(
      reviewId,
      productId,
      classification.category,
      item.subcategoryHint || null,
      classification.confidence,
      classification.explanation,
      duplicateCheck.isDuplicate ? `dup-${productId}` : null,
      duplicateCheck.isDuplicate ? `Flagged: ${duplicateCheck.reasons.join('; ')}` : 'Ready for Super Admin evaluation',
      now
    );

    // 6. Ingest Provenance Record
    try {
      const sourceDomain = new URL(item.sourceUrl).hostname;
      db.prepare(`
        INSERT INTO import_provenance (
          id, targetType, targetId, sourceId, sourceUrl, sourceDomain, collectedAt, verifiedAt, licenseStatus, dataConfidence, jobId
        ) VALUES (?, 'product', ?, ?, ?, ?, ?, ?, 'authorized_catalog_feed', ?, ?)
      `).run(
        `prov-${crypto.randomBytes(6).toString('hex')}`,
        productId,
        sourceId,
        item.sourceUrl,
        sourceDomain,
        now,
        now,
        classification.confidence,
        jobId || null
      );
    } catch {}

    // 7. If duplicate candidate detected, record it
    if (duplicateCheck.isDuplicate) {
      db.prepare(`
        INSERT INTO duplicate_candidates (
          id, primaryId, candidateId, targetType, confidenceScore, matchReasonsJson, status, createdAt
        ) VALUES (?, ?, ?, 'product', ?, ?, 'unresolved', ?)
      `).run(
        `dup-${productId}`,
        duplicateCheck.matchedId || productId,
        productId,
        duplicateCheck.confidence,
        JSON.stringify(duplicateCheck.reasons),
        now
      );
    }

    return {
      success: true,
      businessId,
      productId,
      reviewId,
    };
  }

  /**
   * Promotes an approved SOURCE_REVIEWED product into a genuine publishable Marketplace Listing
   */
  static publishApprovedProduct(productId: string, adminUserId: string): { success: boolean; listingId?: string; error?: string } {
    const product = db.prepare('SELECT * FROM discovered_products WHERE id = ?').get(productId) as any;
    if (!product) return { success: false, error: 'Discovered product not found' };

    const business = db.prepare('SELECT * FROM discovered_businesses WHERE id = ?').get(product.businessId) as any;
    if (!business) return { success: false, error: 'Discovered business not found' };

    const now = new Date().toISOString();

    // 1. Check or create corresponding Vendor
    let vendorId = business.matchedVendorId;
    if (!vendorId) {
      vendorId = `v-imp-${crypto.randomBytes(4).toString('hex')}`;
      db.prepare(`
        INSERT INTO vendors (
          id, businessName, category, city, area, phone, whatsapp, rating, reviewCount, verified,
          bio, badge, responseRate, joinedYear, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 4.9, 0, 1, ?, 'Verified Import', '15 mins', 2026, ?)
      `).run(
        vendorId,
        business.originalBusinessName,
        product.category,
        business.city || 'Karachi',
        business.area || 'Central',
        business.contactPhone || '+92 300 0000000',
        business.contactPhone?.replace(/\D/g, '') || '923000000000',
        business.description || `${business.originalBusinessName} - Authentic verified event supplier in ${business.city}.`,
        now
      );

      db.prepare("UPDATE discovered_businesses SET matchedVendorId = ?, status = 'VENDOR_CONFIRMED' WHERE id = ?").run(vendorId, business.id);
    }

    // 2. Collect verified images
    const images = (db.prepare('SELECT originalUrl FROM source_images WHERE productId = ? AND isPermitted = 1').all(productId) as any[]).map((r) => r.originalUrl);
    if (images.length === 0) {
      images.push('/images/categories/decor.jpg');
    }

    // 3. Create Marketplace Listing
    const listingId = `list-imp-${crypto.randomBytes(4).toString('hex')}`;
    db.prepare(`
      INSERT INTO listings (
        id, vendorId, vendorName, vendorRating, vendorWhatsapp, vendorVerified, isDemo,
        title, titleUrdu, category, eventCategories, city, area, price, originalPrice,
        priceUnit, pricingType, rating, reviewCount, images, description, features,
        tags, status, createdAt
      ) VALUES (?, ?, ?, 4.9, ?, 1, 0, ?, ?, ?, '["wedding", "corporate", "family"]', ?, ?, ?, ?, ?, ?, 5.0, 0, ?, ?, ?, '["verified", "authentic"]', 'published', ?)
    `).run(
      listingId,
      vendorId,
      business.originalBusinessName,
      business.contactPhone?.replace(/\D/g, '') || '923000000000',
      product.title,
      product.title, // Urdu or fallback
      product.category,
      business.city || 'Karachi',
      business.area || 'Central',
      product.normalizedPricePkr || 0,
      product.normalizedPricePkr ? product.normalizedPricePkr * 1.1 : null,
      product.pricingUnit || 'fixed package',
      product.productType || 'book',
      JSON.stringify(images),
      product.description || `${product.title} provided by ${business.originalBusinessName}.`,
      product.packageInclusions ? JSON.stringify([product.packageInclusions]) : JSON.stringify(['High Quality Specifications', 'Dedicated Setup Support']),
      now
    );

    // 4. Update status in discovered_products and import_review_queue
    db.prepare("UPDATE discovered_products SET status = 'VENDOR_CONFIRMED', marketplaceListingId = ?, updatedAt = ? WHERE id = ?").run(listingId, now, productId);
    db.prepare("UPDATE import_review_queue SET reviewStatus = 'approved', reviewedBy = ?, reviewedAt = ? WHERE targetId = ?").run(adminUserId, now, productId);

    // 5. Audit Log
    try {
      db.prepare(`
        INSERT INTO audit_logs (id, userId, userName, action, targetType, targetId, details, ipAddress, createdAt)
        VALUES (?, ?, 'Super Admin', 'PUBLISH_ACQUIRED_LISTING', 'listing', ?, ?, '127.0.0.1', ?)
      `).run(
        `log-${Date.now()}`,
        adminUserId,
        listingId,
        `Imported product '${product.title}' approved and published to live marketplace as listing '${listingId}' under vendor '${vendorId}'.`,
        now
      );
    } catch {}

    return { success: true, listingId };
  }
}
