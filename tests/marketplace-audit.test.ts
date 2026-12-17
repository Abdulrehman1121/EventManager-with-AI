import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatPKR, normalizeCategory, matchesRomanUrdu } from '../src/lib/format.ts';
import { MARKETPLACE_ITEMS, SERVICE_CATEGORIES } from '../src/lib/data.ts';

describe('1. Deterministic PKR Formatting (Hydration Safety)', () => {
  it('formats standard PKR amounts with deterministic 3-digit comma grouping', () => {
    assert.equal(formatPKR(0), 'Rs. 0');
    assert.equal(formatPKR(1850), 'Rs. 1,850');
    assert.equal(formatPKR(24000), 'Rs. 24,000');
    assert.equal(formatPKR(180000), 'Rs. 180,000');
    assert.equal(formatPKR(250000), 'Rs. 250,000');
    assert.equal(formatPKR(1500000), 'Rs. 1,500,000');
  });

  it('handles edge cases safely without throwing or returning undefined', () => {
    assert.equal(formatPKR(NaN), 'Rs. 0');
    assert.equal(formatPKR(null as any), 'Rs. 0');
    assert.equal(formatPKR(undefined as any), 'Rs. 0');
  });

  it('formats short notations deterministically', () => {
    assert.equal(formatPKR(85000, true), 'Rs. 85k');
    assert.equal(formatPKR(180000, true), 'Rs. 1.8 Lakh');
    assert.equal(formatPKR(25000000, true), 'Rs. 2.50 Cr');
  });
});

describe('2. Canonical Category Aliases & URL Parameter Normalization', () => {
  it('normalizes venue aliases to canonical "venue"', () => {
    assert.equal(normalizeCategory('venue'), 'venue');
    assert.equal(normalizeCategory('venues'), 'venue');
    assert.equal(normalizeCategory('VENUE'), 'venue');
    assert.equal(normalizeCategory('hall'), 'venue');
    assert.equal(normalizeCategory('halls'), 'venue');
    assert.equal(normalizeCategory('marquee'), 'venue');
    assert.equal(normalizeCategory('marquees'), 'venue');
    assert.equal(normalizeCategory('banquet'), 'venue');
    assert.equal(normalizeCategory('lawn'), 'venue');
  });

  it('normalizes floral and decor aliases to canonical "decor"', () => {
    assert.equal(normalizeCategory('floral'), 'decor');
    assert.equal(normalizeCategory('decor'), 'decor');
    assert.equal(normalizeCategory('FLORAL'), 'decor');
    assert.equal(normalizeCategory('flower'), 'decor');
    assert.equal(normalizeCategory('flowers'), 'decor');
    assert.equal(normalizeCategory('decoration'), 'decor');
    assert.equal(normalizeCategory('stage'), 'decor');
  });

  it('normalizes catering and food aliases to canonical "catering"', () => {
    assert.equal(normalizeCategory('catering'), 'catering');
    assert.equal(normalizeCategory('food'), 'catering');
    assert.equal(normalizeCategory('degh'), 'catering');
    assert.equal(normalizeCategory('biryani'), 'catering');
  });

  it('normalizes attire aliases to canonical "dress"', () => {
    assert.equal(normalizeCategory('dress'), 'dress');
    assert.equal(normalizeCategory('bridal'), 'dress');
    assert.equal(normalizeCategory('groom'), 'dress');
    assert.equal(normalizeCategory('attire'), 'dress');
    assert.equal(normalizeCategory('lehenga'), 'dress');
  });

  it('normalizes photography aliases to canonical "photography"', () => {
    assert.equal(normalizeCategory('photography'), 'photography');
    assert.equal(normalizeCategory('photo'), 'photography');
    assert.equal(normalizeCategory('drone'), 'photography');
    assert.equal(normalizeCategory('video'), 'photography');
  });

  it('normalizes bereavement aliases to canonical "funeral_service"', () => {
    assert.equal(normalizeCategory('funeral'), 'funeral_service');
    assert.equal(normalizeCategory('funeral_service'), 'funeral_service');
    assert.equal(normalizeCategory('janazah'), 'funeral_service');
    assert.equal(normalizeCategory('soyem'), 'funeral_service');
  });

  it('handles empty, null, or "all" correctly', () => {
    assert.equal(normalizeCategory('all'), 'all');
    assert.equal(normalizeCategory(''), 'all');
    assert.equal(normalizeCategory(null), 'all');
    assert.equal(normalizeCategory(undefined), 'all');
  });
});

describe('3. Category Filtering & Marketplace Isolation', () => {
  it('filtering by "venue" returns ONLY venues and NEVER decor or birthday items', () => {
    const canonical = normalizeCategory('venue');
    const venueListings = MARKETPLACE_ITEMS.filter((i) => i.category === canonical);

    assert.ok(venueListings.length >= 3, 'Should have at least 3 venue listings');
    assert.ok(
      venueListings.every((i) => i.category === 'venue'),
      'All listings must have category "venue"'
    );

    // Explicitly verify birthday decor (item-st2) is excluded
    const hasBirthdayDecor = venueListings.some((i) => i.id === 'item-st2');
    assert.equal(hasBirthdayDecor, false, 'Birthday decor must NEVER appear in venues');

    // Explicitly verify floral stage (item-st1) is excluded
    const hasFloralStage = venueListings.some((i) => i.id === 'item-st1');
    assert.equal(hasFloralStage, false, 'Floral stage must NEVER appear in venues');

    // Explicitly verify venue IDs are present
    const venueIds = venueListings.map((i) => i.id);
    assert.ok(venueIds.includes('item-v1'));
    assert.ok(venueIds.includes('item-v2'));
    assert.ok(venueIds.includes('item-v3'));
  });

  it('filtering by "floral" (URL param) maps to "decor" and returns floral listings', () => {
    const canonical = normalizeCategory('floral');
    assert.equal(canonical, 'decor');

    const decorListings = MARKETPLACE_ITEMS.filter((i) => i.category === canonical);
    assert.ok(decorListings.length >= 2, 'Should have decor listings');
    assert.ok(
      decorListings.every((i) => i.category === 'decor'),
      'All listings must have category "decor"'
    );

    // Decor listings should contain floral stage and balloon decor
    const decorIds = decorListings.map((i) => i.id);
    assert.ok(decorIds.includes('item-st1'));
    assert.ok(decorIds.includes('item-st2'));

    // Must NOT contain venues
    assert.equal(decorListings.some((i) => i.category === 'venue'), false);
  });

  it('filtering by "catering" returns catering items only', () => {
    const canonical = normalizeCategory('catering');
    const cateringListings = MARKETPLACE_ITEMS.filter((i) => i.category === canonical);

    assert.ok(cateringListings.length >= 3);
    assert.ok(cateringListings.every((i) => i.category === 'catering'));
    const cateringIds = cateringListings.map((i) => i.id);
    assert.ok(cateringIds.includes('item-c1'));
    assert.ok(cateringIds.includes('item-c2'));
    assert.ok(cateringIds.includes('item-c3'));
  });
});

describe('4. Multi-Filter Combination & Accuracy', () => {
  it('combines category="venue" and city="Karachi"', () => {
    const targetCat = normalizeCategory('venue');
    const targetCity = 'Karachi';

    const results = MARKETPLACE_ITEMS.filter(
      (item) => item.category === targetCat && (item.city === targetCity || item.city === 'All Pakistan')
    );

    assert.ok(results.length >= 1);
    assert.ok(results.some((r) => r.id === 'item-v2' && r.city === 'Karachi'));
  });

  it('combines category="venue" and city="Lahore"', () => {
    const targetCat = normalizeCategory('venue');
    const targetCity = 'Lahore';

    const results = MARKETPLACE_ITEMS.filter(
      (item) => item.category === targetCat && (item.city === targetCity || item.city === 'All Pakistan')
    );

    assert.ok(results.length >= 1);
    assert.ok(results.some((r) => r.id === 'item-v1' && r.city === 'Lahore'));
  });

  it('combines category="catering" and pricingType="buy"', () => {
    const targetCat = normalizeCategory('catering');
    const results = MARKETPLACE_ITEMS.filter(
      (item) => item.category === targetCat && item.pricingType === 'buy'
    );

    assert.ok(results.length >= 1);
    assert.ok(results.some((r) => r.id === 'item-c2'));
  });

  it('filters by maxPrice ceiling correctly', () => {
    const venueListings = MARKETPLACE_ITEMS.filter((i) => i.category === 'venue');
    const affordableVenues = venueListings.filter((i) => i.price <= 200000);

    assert.ok(affordableVenues.length >= 1);
    assert.ok(affordableVenues.every((v) => v.price <= 200000));
    assert.ok(affordableVenues.some((v) => v.id === 'item-v2'));
  });
});

describe('5. Roman Urdu Synonym Matching', () => {
  it('matches "shadi hall" query to marquee venues', () => {
    const item = MARKETPLACE_ITEMS.find((i) => i.id === 'item-v1')!;
    const searchable = `${item.title} ${item.description} ${item.tags.join(' ')}`;
    assert.ok(matchesRomanUrdu(searchable, 'shadi hall'));
  });

  it('matches "khana" query to catering items', () => {
    const item = MARKETPLACE_ITEMS.find((i) => i.id === 'item-c1')!;
    const searchable = `${item.title} ${item.description} ${item.tags.join(' ')}`;
    assert.ok(matchesRomanUrdu(searchable, 'khana'));
  });

  it('matches "dulhan" query to bridal lehenga', () => {
    const item = MARKETPLACE_ITEMS.find((i) => i.id === 'item-d1')!;
    const searchable = `${item.title} ${item.description} ${item.tags.join(' ')}`;
    assert.ok(matchesRomanUrdu(searchable, 'dulhan'));
  });

  it('matches "gaari" query to car rentals', () => {
    const item = MARKETPLACE_ITEMS.find((i) => i.id === 'item-t1')!;
    const searchable = `${item.title} ${item.description} ${item.tags.join(' ')}`;
    assert.ok(matchesRomanUrdu(searchable, 'gaari'));
  });

  it('matches "tasveer" query to photography', () => {
    const item = MARKETPLACE_ITEMS.find((i) => i.id === 'item-p1')!;
    const searchable = `${item.title} ${item.description} ${item.tags.join(' ')}`;
    assert.ok(matchesRomanUrdu(searchable, 'tasveer'));
  });

  it('matches "janazah" and "mayyat" to bereavement services', () => {
    const item = MARKETPLACE_ITEMS.find((i) => i.id === 'item-fn1')!;
    const searchable = `${item.title} ${item.description} ${item.tags.join(' ')}`;
    assert.ok(matchesRomanUrdu(searchable, 'janazah'));
    assert.ok(matchesRomanUrdu(searchable, 'mayyat'));
  });
});

describe('6. Product Verification Integrity', () => {
  it('verified status is boolean and authentic', () => {
    for (const item of MARKETPLACE_ITEMS) {
      assert.equal(typeof item.vendorVerified, 'boolean');
      assert.ok(item.price > 0, `Price must be positive for ${item.title}`);
      assert.ok(item.priceUnit.length > 0, `Price unit must exist for ${item.title}`);
      assert.ok(item.images.length > 0, `Images must exist for ${item.title}`);
      assert.ok(SERVICE_CATEGORIES.some((c) => c.id === item.category), `Category ${item.category} must be in SERVICE_CATEGORIES`);
    }
  });
});
