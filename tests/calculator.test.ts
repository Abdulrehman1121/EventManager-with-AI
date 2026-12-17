import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEstimatedServiceCost, calculatePlanTotalCost } from '../src/lib/calculator.ts';
import type { MarketplaceItem } from '../src/types/index.ts';

describe('Mehfilo V6 Quantity-Aware Calculator Engine', () => {
  const dummyCateringPerHead: MarketplaceItem = {
    id: 'c-head',
    title: 'Royal Shadi Buffet',
    category: 'catering',
    price: 1500,
    priceUnit: 'per head',
    city: 'Lahore',
    area: 'Gulberg III',
    rating: 4.9,
    reviewCount: 42,
    images: ['/images/catering.jpg'],
    features: ['Buffet setup', 'Waiters'],
    pricingType: 'book',
    vendorId: 'v1',
    vendorName: 'Royal Dawat',
    vendorWhatsapp: '923001234567',
    vendorVerified: true,
    capacity: 500,
    tags: ['catering', 'shadi'],
    description: 'Full buffet menu with live BBQ',
  };

  const dummyCateringPerDegh: MarketplaceItem = {
    id: 'c-degh',
    title: 'Mutton Biryani Shahi Degh (12kg)',
    category: 'catering',
    price: 24000,
    priceUnit: 'per degh',
    city: 'Karachi',
    area: 'Tariq Road',
    rating: 4.8,
    reviewCount: 30,
    images: ['/images/degh.jpg'],
    features: ['12kg Basmati', 'Cooked fresh'],
    pricingType: 'buy',
    vendorId: 'v2',
    vendorName: 'Karachi Degh Center',
    vendorWhatsapp: '923001234567',
    vendorVerified: true,
    capacity: 40,
    tags: ['degh', 'biryani'],
    description: 'Feeds 35-40 persons per degh',
  };

  const dummyChairs: MarketplaceItem = {
    id: 'f-chair',
    title: 'Banquet Chairs with Velvet Covers',
    category: 'furniture',
    price: 30,
    priceUnit: 'per chair / seat',
    city: 'Lahore',
    area: 'DHA Phase 5',
    rating: 4.7,
    reviewCount: 18,
    images: ['/images/chair.jpg'],
    features: ['Golden bow', 'Cushioned'],
    pricingType: 'rent',
    vendorId: 'v3',
    vendorName: 'Al-Madina Tent Service',
    vendorWhatsapp: '923001234567',
    vendorVerified: true,
    capacity: 1000,
    tags: ['chairs', 'furniture'],
    description: 'Luxury velvet seating',
  };

  const dummyVenue: MarketplaceItem = {
    id: 'v-hall',
    title: 'Grand Crystal Marquee',
    category: 'venue',
    price: 350000,
    priceUnit: 'per event slot',
    city: 'Islamabad',
    area: 'Club Road',
    rating: 4.9,
    reviewCount: 55,
    images: ['/images/venue.jpg'],
    features: ['HVAC', 'Generator backup', 'Bridal room'],
    pricingType: 'book',
    vendorId: 'v4',
    vendorName: 'Grand Marquee',
    vendorWhatsapp: '923001234567',
    vendorVerified: true,
    capacity: 800,
    tags: ['venue', 'hall'],
    description: 'Indoor air-conditioned marquee',
  };

  it('1. Catering per-head multiplies exactly by guest count', () => {
    const calc = calculateEstimatedServiceCost(dummyCateringPerHead, 300);
    assert.equal(calc.totalCost, 1500 * 300, '300 pax @ Rs 1,500 = Rs 450,000');
    assert.equal(calc.quantity, 300);
    assert.match(calc.formulaExplanation, /300 attendees/);
  });

  it('2. Catering per-degh calculates deghs needed at 35 pax per degh', () => {
    // 300 guests / 35 = 8.57 -> 9 deghs
    const calc = calculateEstimatedServiceCost(dummyCateringPerDegh, 300);
    const expectedDeghs = Math.ceil(300 / 35); // 9
    assert.equal(calc.quantity, expectedDeghs);
    assert.equal(calc.totalCost, expectedDeghs * 24000); // 9 * 24,000 = 216,000
    assert.match(calc.formulaExplanation, /9 deghs/);
  });

  it('3. Furniture per-chair calculates seating for 95% of attendees', () => {
    // 300 guests * 0.95 = 285 chairs
    const calc = calculateEstimatedServiceCost(dummyChairs, 300);
    const expectedChairs = Math.round(300 * 0.95);
    assert.equal(calc.quantity, expectedChairs);
    assert.equal(calc.totalCost, expectedChairs * 30);
  });

  it('4. Venues treat quoted event slot as package total cost', () => {
    const calc = calculateEstimatedServiceCost(dummyVenue, 500);
    assert.equal(calc.totalCost, 350000);
    assert.equal(calc.quantity, 1);
  });

  it('5. Plan total cost sums selected vendors accurately without double counting', () => {
    const selections = {
      venue: dummyVenue,
      catering: dummyCateringPerHead,
      furniture: dummyChairs,
    };

    const guests = 200;
    const venueCost = 350000;
    const cateringCost = 1500 * 200; // 300,000
    const chairsCost = Math.round(200 * 0.95) * 30; // 190 * 30 = 5,700
    const expectedSum = venueCost + cateringCost + chairsCost; // 655,700

    const total = calculatePlanTotalCost(selections, guests);
    assert.equal(total, expectedSum);

    // Swapping catering to per-degh recalculates immediately
    const updatedSelections = {
      ...selections,
      catering: dummyCateringPerDegh,
    };
    const deghs = Math.ceil(200 / 35); // 6
    const newCateringCost = deghs * 24000; // 144,000
    const expectedSwapped = venueCost + newCateringCost + chairsCost;

    const swappedTotal = calculatePlanTotalCost(updatedSelections, guests);
    assert.equal(swappedTotal, expectedSwapped);
  });

  it('6. Handles null, undefined or zero-price items safely', () => {
    const zeroItem: MarketplaceItem = {
      ...dummyVenue,
      price: 0,
      pricingType: 'quote',
    };
    const calc = calculateEstimatedServiceCost(zeroItem, 200);
    assert.equal(calc.totalCost, 0);

    const nullCalc = calculateEstimatedServiceCost(null, 200);
    assert.equal(nullCalc.totalCost, 0);
  });
});
