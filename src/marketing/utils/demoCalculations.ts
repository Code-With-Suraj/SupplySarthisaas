import { calculateGSTLine } from '@/services/businessRules';
import { Plan } from '@/types/database';
import { getPlanFeatures } from '@/utils/planFeatures';
import { round2 } from '@/utils/formatters';

export interface DemoPricingInput {
  defaultRate: number;
  customerRate: number | null;
  siteRate: number | null;
  includeSiteRate: boolean;
}

export interface DemoPricingResult {
  rate: number;
  source: 'site' | 'customer' | 'default';
  savingsVsDefault: number;
}

/**
 * Mirrors src/services/businessRules.ts resolveEffectivePrice() priority:
 * 1. Site-specific rate
 * 2. Customer-specific rate
 * 3. Default product rate
 */
export function resolveDemoRate(input: DemoPricingInput): DemoPricingResult {
  if (input.includeSiteRate && input.siteRate !== null && input.siteRate > 0) {
    return {
      rate: round2(input.siteRate),
      source: 'site',
      savingsVsDefault: round2(input.defaultRate - input.siteRate),
    };
  }
  if (input.customerRate !== null && input.customerRate > 0) {
    return {
      rate: round2(input.customerRate),
      source: 'customer',
      savingsVsDefault: round2(input.defaultRate - input.customerRate),
    };
  }
  return {
    rate: round2(input.defaultRate),
    source: 'default',
    savingsVsDefault: 0,
  };
}

export interface DemoChallanLine {
  challanNo: string;
  dateLabel: string;
  itemsSummary: string;
  taxableAmount: number;
  gstRatePct: number;
}

export interface ConsolidatedInvoiceSummary {
  challanCount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  grandTotal: number;
}

/**
 * Reconciles a consolidated monthly GST invoice strictly using the real
 * calculateGSTLine() helper from src/services/businessRules.ts.
 */
export function computeConsolidatedInvoice(
  challans: DemoChallanLine[],
  options: { isInterState: boolean; gstRegistered?: boolean }
): ConsolidatedInvoiceSummary {
  let taxableAmount = 0;
  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;
  let taxAmount = 0;
  let grandTotal = 0;

  for (const ch of challans) {
    const line = calculateGSTLine({
      quantity: 1,
      rate: ch.taxableAmount,
      discountPct: 0,
      gstRatePct: ch.gstRatePct,
      isInterState: options.isInterState,
      gstRegistered: options.gstRegistered ?? true,
    });
    taxableAmount = round2(taxableAmount + line.taxableAmount);
    cgstAmount = round2(cgstAmount + line.cgstAmount);
    sgstAmount = round2(sgstAmount + line.sgstAmount);
    igstAmount = round2(igstAmount + line.igstAmount);
    taxAmount = round2(taxAmount + line.taxAmount);
    grandTotal = round2(grandTotal + line.lineTotal);
  }

  return {
    challanCount: challans.length,
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxAmount,
    grandTotal,
  };
}

export interface PlanRecommendationInput {
  customers: number;
  monthlyOrders: number;
  staffSeats: number;
  requiresSiteWisePricing?: boolean;
  requiresInventoryControl?: boolean;
  requiresProcurement?: boolean;
  requiresTallyExport?: boolean;
  requiresAdvancedAnalytics?: boolean;
}

export interface PlanRecommendationResult {
  status: 'recommended' | 'contact_sales' | 'invalid';
  plan: Plan | null;
  reason: string;
  annualSavings: number;
  effectiveMonthlyOnYearly: number;
  nearLimitWarnings?: string[];
}

/**
 * Selects the smallest paid plan whose limits strictly cover the requested volume
 * and gated feature flags. Handles exact boundary values and above-limit volumes.
 */
export function recommendSupplySarthiPlan(
  paidPlans: Plan[],
  input: PlanRecommendationInput
): PlanRecommendationResult {
  if (
    !Number.isFinite(input.customers) ||
    !Number.isFinite(input.monthlyOrders) ||
    !Number.isFinite(input.staffSeats) ||
    input.customers < 0 ||
    input.monthlyOrders < 0 ||
    input.staffSeats < 0
  ) {
    return {
      status: 'invalid',
      plan: null,
      reason: 'Please enter non-negative numbers for customers, monthly orders, and staff seats.',
      annualSavings: 0,
      effectiveMonthlyOnYearly: 0,
    };
  }

  const sorted = [...paidPlans]
    .filter((p) => p.code !== 'trial' && p.is_active)
    .sort((a, b) => a.monthly_price - b.monthly_price);

  const match = sorted.find((p) => {
    const withinLimits =
      input.customers <= p.max_customers &&
      input.monthlyOrders <= p.max_monthly_orders &&
      input.staffSeats <= p.max_staff_seats;
    if (!withinLimits) return false;
    const features = getPlanFeatures(p.code, p);
    if (input.requiresSiteWisePricing && !features.siteWisePricing) return false;
    if (input.requiresInventoryControl && !features.inventoryControl) return false;
    if (input.requiresProcurement && !features.procurementStock) return false;
    if (input.requiresTallyExport && !features.tallyExport) return false;
    if (input.requiresAdvancedAnalytics && !features.advancedAnalytics) return false;
    return true;
  });

  if (!match) {
    return {
      status: 'contact_sales',
      plan: null,
      reason:
        'Your business requirements exceed our standard plans. Contact us for a personalized discussion.',
      annualSavings: 0,
      effectiveMonthlyOnYearly: 0,
    };
  }

  const annualSavings = round2(match.monthly_price * 12 - match.yearly_price);
  const effectiveMonthlyOnYearly = Math.round(match.yearly_price / 12);

  const nearLimitWarnings: string[] = [];
  if (match.max_customers > 0 && input.customers / match.max_customers >= 0.85) {
    nearLimitWarnings.push(`Customers (${input.customers}/${match.max_customers})`);
  }
  if (match.max_monthly_orders > 0 && input.monthlyOrders / match.max_monthly_orders >= 0.85) {
    nearLimitWarnings.push(`Monthly orders (${input.monthlyOrders.toLocaleString('en-IN')}/${match.max_monthly_orders.toLocaleString('en-IN')})`);
  }
  if (match.max_staff_seats > 0 && input.staffSeats / match.max_staff_seats >= 0.85) {
    nearLimitWarnings.push(`Staff seats (${input.staffSeats}/${match.max_staff_seats})`);
  }

  const reasons: string[] = [];
  if (input.customers > 0) reasons.push(`${input.customers} customers`);
  if (input.monthlyOrders > 0) reasons.push(`${input.monthlyOrders.toLocaleString('en-IN')} monthly orders`);
  if (input.staffSeats > 0) reasons.push(`${input.staffSeats} staff ${input.staffSeats === 1 ? 'seat' : 'seats'}`);

  const featLabels: string[] = [];
  if (input.requiresSiteWisePricing) featLabels.push('site-wise pricing');
  if (input.requiresInventoryControl) featLabels.push('inventory control');
  if (input.requiresProcurement) featLabels.push('vendor & purchase management');
  if (input.requiresTallyExport) featLabels.push('Tally XML export');
  if (input.requiresAdvancedAnalytics) featLabels.push('advanced analytics');

  const reason = featLabels.length
    ? `Based on your ${reasons.join(', ')} and ${featLabels.join(', ')} requirement, ${match.name} is the lowest-priced suitable plan.`
    : `Based on your ${reasons.join(', ') || 'entered inputs'}, ${match.name} is the lowest-priced suitable plan (up to ${match.max_customers} customers, ${match.max_monthly_orders.toLocaleString('en-IN')} orders/month, ${match.max_staff_seats} staff seats).`;

  return {
    status: 'recommended',
    plan: match,
    reason,
    annualSavings,
    effectiveMonthlyOnYearly,
    nearLimitWarnings,
  };
}

/**
 * Validates Indian mobile numbers (10 digits starting 6-9, optionally prefixed with +91 or 0).
 */
export function isValidIndianMobile(raw: string): boolean {
  const digits = raw.replace(/[\s()-]/g, '');
  const normalized = digits.startsWith('+91')
    ? digits.slice(3)
    : digits.startsWith('91') && digits.length === 12
    ? digits.slice(2)
    : digits.startsWith('0') && digits.length === 11
    ? digits.slice(1)
    : digits;
  return /^[6-9]\d{9}$/.test(normalized);
}

/**
 * Computes today's date string (YYYY-MM-DD) in Asia/Kolkata timezone.
 */
export function getTodayIST(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

/**
 * Builds an encoded WhatsApp URL with structured demo request details.
 */
export function buildDemoWhatsAppUrl(params: {
  whatsappNumber: string;
  name: string;
  businessName: string;
  industry: string;
  mobile: string;
  preferredDate: string;
  preferredTime: string;
  interestedPlan?: string;
}): string {
  const message = [
    'Hello SupplySarthi Team,',
    '',
    'I would like to request a product demo.',
    '',
    `Name: ${params.name.trim()}`,
    `Business Name: ${params.businessName.trim()}`,
    `Industry: ${params.industry}`,
    `WhatsApp Number: ${params.mobile.trim()}`,
    `Preferred Date: ${params.preferredDate}`,
    `Preferred Time: ${params.preferredTime}`,
    `Interested Plan: ${params.interestedPlan || '14-Day Free Trial / General Walkthrough'}`,
    '',
    'Please confirm the available demo slot.',
  ].join('\n');

  return `https://wa.me/${params.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

