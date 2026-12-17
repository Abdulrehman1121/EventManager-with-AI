import type { MarketplaceItem } from '../types/index.ts';
import { formatPKR } from './format.ts';

export interface CalculatorOptions {
  deghServingCapacity?: number; // Configurable per-degh guest capacity (default: item.capacity || 35)
  seatingRatio?: number;        // Configurable seating ratio (default: 0.95)
  customQuantity?: number;      // Optional manual quantity override
  deliveryFee?: number;         // Optional delivery/logistics fee
  taxRate?: number;             // Optional tax rate (e.g. 0.05 for 5%)
  depositRate?: number;         // Optional booking deposit rate (default: 0.30)
}

export interface ServiceCostCalculation {
  totalCost: number;
  basePrice: number;
  unit: string;
  quantity: number;
  unitDescription: string;
  formulaExplanation: string;
  depositAmount: number;
  remainingBalance: number;
  deliveryFee: number;
  taxAmount: number;
}

/**
 * Calculates quantity-aware, category-specific realistic costs for any marketplace item
 * based on customer event guest count, duration, and configurable options.
 */
export function calculateEstimatedServiceCost(
  item: MarketplaceItem | null | undefined,
  guests: number = 200,
  durationDays: number = 1,
  options?: CalculatorOptions
): ServiceCostCalculation {
  const depositRate = options?.depositRate !== undefined ? Math.max(0, Math.min(1, options.depositRate)) : 0.30;
  const delivery = Math.max(0, Number(options?.deliveryFee) || 0);
  const taxRate = Math.max(0, Number(options?.taxRate) || 0);

  // Safe baseline for invalid or zero-price items
  if (!item || typeof item.price !== 'number' || isNaN(item.price) || item.price <= 0) {
    return {
      totalCost: 0,
      basePrice: 0,
      unit: 'fixed',
      quantity: 1,
      unitDescription: 'No cost',
      formulaExplanation: 'Free or unpriced',
      depositAmount: 0,
      remainingBalance: 0,
      deliveryFee: 0,
      taxAmount: 0,
    };
  }

  // Safe inputs (zero or negative guests handled deterministically)
  const rawGuests = Number(guests);
  const pax = isNaN(rawGuests) || rawGuests < 0 ? 0 : rawGuests;
  const days = Math.max(1, Number(durationDays) || 1);
  const unitLower = (item.priceUnit || '').toLowerCase();
  const cat = item.category;

  let rawSubtotal = item.price;
  let quantity = 1;
  let unit = item.priceUnit || 'fixed package';
  let unitDescription = item.priceUnit || 'Standard package';
  let formulaExplanation = `Quoted service package: ${formatPKR(item.price)}`;

  // If custom quantity is provided:
  if (options?.customQuantity !== undefined && options.customQuantity >= 0) {
    quantity = options.customQuantity;
    rawSubtotal = item.price * quantity * (unitLower.includes('day') ? days : 1);
    unitDescription = `${quantity} × ${item.priceUnit || 'unit'}`;
    formulaExplanation = `${quantity} units × ${formatPKR(item.price)} = ${formatPKR(rawSubtotal)}`;
  }
  // 1. CATERING & FOOD DEGH CALCULATIONS
  else if (cat === 'catering') {
    if (unitLower.includes('per head') || unitLower.includes('per person') || unitLower.includes('per plate')) {
      quantity = pax;
      rawSubtotal = item.price * pax;
      unit = 'per head';
      unitDescription = `${formatPKR(item.price)} per person`;
      formulaExplanation = `${formatPKR(item.price)} × ${pax} attendees = ${formatPKR(rawSubtotal)}`;
    } else if (unitLower.includes('per degh') || unitLower.includes('degh') || item.title.toLowerCase().includes('degh')) {
      const deghCap = Math.max(1, options?.deghServingCapacity || 35);
      quantity = pax === 0 ? 0 : Math.max(1, Math.ceil(pax / deghCap));
      rawSubtotal = item.price * quantity;
      unit = 'per degh';
      unitDescription = `${formatPKR(item.price)} per 12kg degh (${deghCap} pax/degh)`;
      formulaExplanation = `${quantity} deghs (${pax} guests @ ${deghCap} pax/degh) × ${formatPKR(item.price)} = ${formatPKR(rawSubtotal)}`;
    } else {
      quantity = 1;
      rawSubtotal = item.price;
      unit = item.priceUnit || 'package';
      unitDescription = item.priceUnit || 'Complete catering buffet package';
      formulaExplanation = `Fixed catering package for up to ${item.capacity || pax} guests: ${formatPKR(item.price)}`;
    }
  }
  // 2. FURNITURE & SHAMIANA RENTAL
  else if (cat === 'furniture') {
    if (unitLower.includes('per chair') || unitLower.includes('per seat')) {
      const seatRatio = options?.seatingRatio !== undefined ? Math.max(0, Math.min(1, options.seatingRatio)) : 0.95;
      quantity = pax === 0 ? 0 : Math.round(pax * seatRatio);
      rawSubtotal = item.price * quantity * days;
      unit = 'per chair';
      unitDescription = `${formatPKR(item.price)} per seat`;
      formulaExplanation = `${quantity} chairs (${Math.round(seatRatio * 100)}% of ${pax} guests) × ${formatPKR(item.price)}${days > 1 ? ` × ${days} days` : ''} = ${formatPKR(rawSubtotal)}`;
    } else if (item.title.toLowerCase().includes('100') || item.description.toLowerCase().includes('100 chairs')) {
      quantity = pax === 0 ? 0 : Math.max(1, Math.ceil(pax / 100));
      rawSubtotal = item.price * quantity * days;
      unit = 'per 100-seat set';
      unitDescription = `${formatPKR(item.price)} per 100-chair setup`;
      formulaExplanation = `${quantity} setups (${pax} guests) × ${formatPKR(item.price)} = ${formatPKR(rawSubtotal)}`;
    } else {
      quantity = 1;
      rawSubtotal = item.price * days;
      unit = item.priceUnit || 'package';
      unitDescription = item.priceUnit || 'Standard setup';
      formulaExplanation = `Furniture & Shamiana setup: ${formatPKR(item.price)}`;
    }
  }
  // 3. VENUES & MARQUEES
  else if (cat === 'venue') {
    quantity = 1;
    rawSubtotal = item.price * days;
    unit = item.priceUnit || 'per event slot';
    unitDescription = item.priceUnit || 'Hall rent with HVAC & backup power';
    formulaExplanation = `Marquee/Banquet hall rental slot: ${formatPKR(item.price)}`;
  }
  // 4. BRIDAL & GROOM ATTIRE
  else if (cat === 'dress') {
    quantity = 1;
    rawSubtotal = item.price;
    unit = item.priceUnit || 'rental period';
    unitDescription = item.priceUnit || '3-day rental period with sizing';
    formulaExplanation = `${item.pricingType === 'buy' ? 'Purchase price' : 'Rental period'}: ${formatPKR(item.price)}`;
  }
  // 5. PHOTOGRAPHY & CINEMATOGRAPHY
  else if (cat === 'photography') {
    quantity = 1;
    rawSubtotal = item.price;
    unit = item.priceUnit || 'coverage package';
    unitDescription = item.priceUnit || 'Complete 4K film & album package';
    formulaExplanation = `Cinematography & photography package: ${formatPKR(item.price)}`;
  }
  // 6. TRANSPORT & PROTOCOL
  else if (cat === 'transport') {
    quantity = 1;
    rawSubtotal = item.price * days;
    unit = item.priceUnit || 'per event rental';
    unitDescription = item.priceUnit || 'Chauffeured vehicle with fuel';
    formulaExplanation = `Vehicle rental with chauffeur: ${formatPKR(item.price)}`;
  }
  // 7. FUNERAL & MEMORIAL SERVICES
  else if (cat === 'funeral_service') {
    quantity = 1;
    rawSubtotal = item.price;
    unit = item.priceUnit || 'complete 3-day support';
    unitDescription = item.priceUnit || 'Complete bereavement setup';
    formulaExplanation = `Transparent non-commercial support package: ${formatPKR(item.price)}`;
  }

  // Calculate delivery, taxes, deposits
  const subtotalWithDelivery = Math.round(rawSubtotal + delivery);
  const taxAmount = Math.round(subtotalWithDelivery * taxRate);
  const totalCost = subtotalWithDelivery + taxAmount;
  const depositAmount = Math.round(totalCost * depositRate);
  const remainingBalance = totalCost - depositAmount;

  return {
    totalCost,
    basePrice: item.price,
    unit,
    quantity,
    unitDescription,
    formulaExplanation,
    depositAmount,
    remainingBalance,
    deliveryFee: delivery,
    taxAmount,
  };
}

/**
 * Calculates sum of all selected items in an event plan, preventing double-counting.
 */
export function calculatePlanTotalCost(
  selections: Record<string, MarketplaceItem>,
  guests: number = 200,
  options?: CalculatorOptions
): number {
  return Object.values(selections).reduce((sum, item) => {
    const calc = calculateEstimatedServiceCost(item, guests, 1, options);
    return sum + (calc ? calc.totalCost : 0);
  }, 0);
}

/**
 * Calculates remaining budget and over-budget analytics.
 */
export function calculateRemainingBudget(targetBudget: number, totalCost: number): {
  remaining: number;
  isOverBudget: boolean;
  overBudgetAmount: number;
  percentageUsed: number;
} {
  const budget = Math.max(0, Number(targetBudget) || 0);
  const cost = Math.max(0, Number(totalCost) || 0);
  const remaining = budget - cost;
  const isOverBudget = remaining < 0;
  const overBudgetAmount = isOverBudget ? Math.abs(remaining) : 0;
  const percentageUsed = budget > 0 ? Math.min(999, Math.round((cost / budget) * 100)) : (cost > 0 ? 100 : 0);

  return {
    remaining: Math.max(0, remaining),
    isOverBudget,
    overBudgetAmount,
    percentageUsed,
  };
}
