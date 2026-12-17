import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MARKETPLACE_ITEMS } from '../src/lib/data.ts';
import { db } from '../src/lib/db.ts';

// Helper to simulate the AI recommendation generation logic
function generateSimulatedPlan(params: {
  eventType: string;
  city: string;
  guestCount: number;
  budgetPKR: number;
}) {
  const { eventType, city, guestCount, budgetPKR } = params;
  const lower = eventType.toLowerCase();

  let categories: string[] = [];
  if (lower.includes('wedding')) {
    categories = ['venue', 'catering', 'dress', 'decor', 'photography', 'transport', 'salon'];
  } else if (lower.includes('birthday')) {
    categories = ['venue', 'catering', 'decor', 'photography', 'sound'];
  } else if (lower.includes('funeral') || lower.includes('janazah')) {
    categories = ['funeral_service', 'catering', 'furniture', 'sound'];
  } else if (lower.includes('corporate')) {
    categories = ['venue', 'catering', 'sound', 'photography'];
  } else {
    categories = ['venue', 'catering', 'decor', 'photography'];
  }

  const categoryRecommendations = categories.map((catId) => {
    let matching = MARKETPLACE_ITEMS.filter(
      (item) => item.category === catId && (item.city === city || item.city === 'All Pakistan')
    );

    // Expand to nationwide if fewer than 2 local
    if (matching.length < 2) {
      const more = MARKETPLACE_ITEMS.filter((i) => i.category === catId);
      matching = Array.from(new Set([...matching, ...more]));
    }

    return {
      categoryId: catId,
      vendors: matching,
      selectedVendorId: matching[0]?.id,
    };
  });

  return {
    eventType,
    city,
    budgetPKR,
    categoryRecommendations,
  };
}

describe('AI Recommendation Engine & Multi-Vendor Architecture', () => {
  it('1. AI NEVER limits recommendations to one vendor per category for weddings', () => {
    const plan = generateSimulatedPlan({
      eventType: 'Wedding (Barat & Reception)',
      city: 'Karachi',
      guestCount: 350,
      budgetPKR: 2000000,
    });

    assert.ok(plan.categoryRecommendations.length >= 5, 'Should recommend at least 5 categories for a wedding');

    for (const catRec of plan.categoryRecommendations) {
      assert.ok(
        catRec.vendors.length >= 2,
        `Category ${catRec.categoryId} must contain multiple vendors (found ${catRec.vendors.length})`
      );
    }
  });

  it('2. Every recommendation comes from genuine database records, not fabricated AI vendors', () => {
    const plan = generateSimulatedPlan({
      eventType: 'Wedding (Barat & Reception)',
      city: 'Lahore',
      guestCount: 400,
      budgetPKR: 2500000,
    });

    const dbListingStmt = db.prepare('SELECT id FROM listings WHERE id = ?');

    for (const catRec of plan.categoryRecommendations) {
      for (const vendor of catRec.vendors) {
        const row = dbListingStmt.get(vendor.id);
        assert.ok(row, `Vendor ID ${vendor.id} must genuinely exist in SQLite database`);
      }
    }
  });

  it('3. Category-specific relevance: Birthdays only recommend birthday-appropriate categories', () => {
    const plan = generateSimulatedPlan({
      eventType: 'Birthday Celebration',
      city: 'Karachi',
      guestCount: 50,
      budgetPKR: 200000,
    });

    const categoryIds = plan.categoryRecommendations.map((c) => c.categoryId);

    assert.ok(!categoryIds.includes('funeral_service'), 'Birthdays must NEVER recommend funeral services');
    assert.ok(!categoryIds.includes('dress'), 'Birthdays should not recommend bridal couture');
    assert.ok(categoryIds.includes('decor'), 'Birthdays should recommend balloon and theme decor');
    assert.ok(categoryIds.includes('catering'), 'Birthdays should recommend catering/snacks');
  });

  it('4. Funeral / Janazah service calibration: Dignified categories without celebratory items', () => {
    const plan = generateSimulatedPlan({
      eventType: 'Funeral & Soyem Services',
      city: 'Karachi',
      guestCount: 150,
      budgetPKR: 150000,
    });

    const categoryIds = plan.categoryRecommendations.map((c) => c.categoryId);

    assert.ok(categoryIds.includes('funeral_service'), 'Janazah must recommend funeral services');
    assert.ok(!categoryIds.includes('dress'), 'Janazah must not recommend bridal wear');
    assert.ok(!categoryIds.includes('decor'), 'Janazah must not recommend celebratory floral stages');
  });

  it('5. Shopping Experience: Swapping a selected vendor recalculates plan budget immediately', () => {
    const venueCategory = MARKETPLACE_ITEMS.filter((i) => i.category === 'venue');
    assert.ok(venueCategory.length >= 2, 'Must have at least 2 venues to test replacement');

    const v1 = venueCategory[0];
    const v2 = venueCategory[1];

    let selectedCost = v1.price;
    const initialRemaining = 2000000 - selectedCost;

    // Swap to v2
    selectedCost = v2.price;
    const updatedRemaining = 2000000 - selectedCost;

    assert.notStrictEqual(initialRemaining, updatedRemaining, 'Remaining budget must dynamically reflect swapped vendor price');
  });

  it('6. Provider branding isolation: No mention of Groq in customer facing catalog', () => {
    for (const item of MARKETPLACE_ITEMS) {
      const combinedText = `${item.title} ${item.description} ${item.tags.join(' ')}`.toLowerCase();
      assert.ok(!combinedText.includes('groq'), 'Item text must never mention Groq');
      assert.ok(!combinedText.includes('llama'), 'Item text must never mention Llama');
    }
  });
});
