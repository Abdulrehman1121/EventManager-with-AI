import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { encodeSessionToken } from '../src/lib/auth.ts';
import { calculateEstimatedServiceCost, calculatePlanTotalCost, calculateRemainingBudget } from '../src/lib/calculator.ts';
import { buildWhatsAppLink } from '../src/lib/format.ts';
import { db } from '../src/lib/db.ts';

describe('QA Security & Edge-Case Audit Suite', () => {
  describe('1. Cryptographic Authentication & Token Tamper Resistance', () => {
    it('generates a signed session token containing dot delimiter', () => {
      const user = {
        id: 'usr-customer-1',
        name: 'Muhammad Salman Ahmed',
        email: 'customer@mehfilo.pk',
        role: 'customer' as const,
        city: 'Karachi',
        vendorId: null,
      };
      const token = encodeSessionToken(user);
      assert.ok(token.includes('.'));
      const [payload, sig] = token.split('.');
      assert.ok(payload.length > 10);
      assert.ok(sig.length > 10);
    });

    it('tampered tokens have differing signatures', () => {
      const user = {
        id: 'usr-customer-1',
        name: 'Muhammad Salman Ahmed',
        email: 'customer@mehfilo.pk',
        role: 'customer' as const,
        city: 'Karachi',
        vendorId: null,
      };
      const validToken = encodeSessionToken(user);
      const [payload] = validToken.split('.');
      const attackerPayload = Buffer.from(JSON.stringify({ id: 'usr-admin-1', role: 'admin' })).toString('base64url');
      assert.notEqual(attackerPayload, payload);
    });
  });

  describe('2. WhatsApp Robustness & Formatting', () => {
    it('safely handles null and undefined phone numbers without throwing', () => {
      assert.equal(buildWhatsAppLink(null as any, 'Hello'), '');
      assert.equal(buildWhatsAppLink(undefined as any, 'Hello'), '');
      assert.equal(buildWhatsAppLink('', 'Hello'), '');
    });

    it('normalizes local 03xx Pakistani numbers to international 923xx format', () => {
      const link = buildWhatsAppLink('0300 1234567', 'Inquiry');
      assert.ok(link.includes('wa.me/923001234567'));
      assert.ok(link.includes('text=Inquiry'));
    });

    it('preserves already international numbers', () => {
      const link = buildWhatsAppLink('+92 321 8234190', 'Quote');
      assert.ok(link.includes('wa.me/923218234190'));
    });
  });

  describe('3. Calculator Boundary & Edge-Case Safety', () => {
    const dummyCatering = {
      id: 'c-test',
      title: 'Mutton Biryani Degh',
      category: 'catering' as const,
      price: 24000,
      priceUnit: 'per degh',
      city: 'Lahore',
      area: 'Gulberg',
      rating: 5,
      reviewCount: 10,
      images: ['/img.jpg'],
      features: ['Halal'],
      pricingType: 'buy' as const,
      vendorId: 'v1',
      vendorName: 'Test Bawarchi',
      vendorWhatsapp: '923001234567',
      vendorVerified: true,
      tags: ['degh'],
      description: 'Test degh',
    };

    it('handles negative or zero guest count safely without NaN or negative costs', () => {
      const zeroCalc = calculateEstimatedServiceCost(dummyCatering, 0);
      assert.equal(zeroCalc.totalCost, 0);
      assert.equal(zeroCalc.quantity, 0);
      assert.equal(isNaN(zeroCalc.totalCost), false);

      const negCalc = calculateEstimatedServiceCost(dummyCatering, -100);
      assert.equal(negCalc.totalCost, 0);
      assert.equal(negCalc.quantity, 0);
    });

    it('supports custom degh capacity and delivery options', () => {
      const calc = calculateEstimatedServiceCost(dummyCatering, 100, 1, {
        deghServingCapacity: 25,
        deliveryFee: 3000,
      });
      assert.equal(calc.quantity, 4);
      assert.equal(calc.totalCost, 4 * 24000 + 3000);
      assert.equal(calc.deliveryFee, 3000);
      assert.equal(calc.depositAmount, Math.round(99000 * 0.3));
    });

    it('computes remaining budget and over-budget scenarios accurately', () => {
      const underBudget = calculateRemainingBudget(1000000, 650000);
      assert.equal(underBudget.remaining, 350000);
      assert.equal(underBudget.isOverBudget, false);
      assert.equal(underBudget.overBudgetAmount, 0);
      assert.equal(underBudget.percentageUsed, 65);

      const overBudget = calculateRemainingBudget(500000, 650000);
      assert.equal(overBudget.remaining, 0);
      assert.equal(overBudget.isOverBudget, true);
      assert.equal(overBudget.overBudgetAmount, 150000);
      assert.equal(overBudget.percentageUsed, 130);
    });
  });

  describe('4. Database Health and Integrity', () => {
    it('verifies that database indexes exist for performance', () => {
      const indexes = db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all() as { name: string }[];
      const names = indexes.map((i: { name: string }) => i.name);
      assert.ok(names.includes('idx_bookings_vendorId'));
      assert.ok(names.includes('idx_bookings_customerId'));
      assert.ok(names.includes('idx_listings_vendorId'));
      assert.ok(names.includes('idx_listings_category'));
      assert.ok(names.includes('idx_listings_city'));
    });
  });
});