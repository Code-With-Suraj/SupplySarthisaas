import { describe, expect, it } from 'vitest';
import { INITIAL_PLANS } from '@/services/seedData';
import { MONTHLY_BILLING_CHALLANS } from '@/marketing/data/demoData';
import {
  buildDemoWhatsAppUrl,
  computeConsolidatedInvoice,
  isValidIndianMobile,
  recommendSupplySarthiPlan,
  resolveDemoRate,
} from '@/marketing/utils/demoCalculations';
import { LANDING_FAQS } from '@/marketing/data/marketingContent';
import { calculateSupplySarthiROI } from '@/marketing/utils/roiCalculations';

const paidPlans = INITIAL_PLANS.filter((p) => p.code !== 'trial' && p.is_active);

describe('SupplySarthi Marketing — Calculations & Validation', () => {
  it('resolves 3-level demo pricing in strict Site > Customer > Default priority', () => {
    expect(
      resolveDemoRate({ defaultRate: 40, customerRate: 38, siteRate: 35, includeSiteRate: true })
    ).toEqual({ rate: 35, source: 'site', savingsVsDefault: 5 });

    expect(
      resolveDemoRate({ defaultRate: 40, customerRate: 38, siteRate: null, includeSiteRate: true })
    ).toEqual({ rate: 38, source: 'customer', savingsVsDefault: 2 });

    expect(
      resolveDemoRate({ defaultRate: 40, customerRate: 38, siteRate: 35, includeSiteRate: false })
    ).toEqual({ rate: 38, source: 'customer', savingsVsDefault: 2 });

    expect(
      resolveDemoRate({ defaultRate: 40, customerRate: null, siteRate: null, includeSiteRate: true })
    ).toEqual({ rate: 40, source: 'default', savingsVsDefault: 0 });
  });

  it('reconciles all 31 December delivery challans into exact CGST/SGST and IGST totals', () => {
    const intra = computeConsolidatedInvoice(MONTHLY_BILLING_CHALLANS, { isInterState: false });
    expect(intra.challanCount).toBe(31);
    expect(intra.igstAmount).toBe(0);
    expect(intra.cgstAmount).toBe(intra.sgstAmount);
    expect(intra.grandTotal).toBe(Math.round((intra.taxableAmount + intra.taxAmount) * 100) / 100);

    const inter = computeConsolidatedInvoice(MONTHLY_BILLING_CHALLANS, { isInterState: true });
    expect(inter.challanCount).toBe(31);
    expect(inter.cgstAmount).toBe(0);
    expect(inter.sgstAmount).toBe(0);
    expect(inter.igstAmount).toBe(inter.taxAmount);
    expect(inter.grandTotal).toBe(intra.grandTotal);
  });

  it('recommends the smallest suitable plan across exact limits, feature gates, and above-limit values', () => {
    // Exact Starter boundary (no site-wise pricing or inventory required)
    const starter = recommendSupplySarthiPlan(paidPlans, {
      customers: 25,
      monthlyOrders: 300,
      staffSeats: 3,
      requiresSiteWisePricing: false,
      requiresInventoryControl: false,
    });
    expect(starter.status).toBe('recommended');
    expect(starter.plan?.code).toBe('starter');
    expect(starter.annualSavings).toBe(499 * 12 - 4999);

    // 4 staff seats exceeds Starter limit (3) and upgrades to Growth
    const growthSeats = recommendSupplySarthiPlan(paidPlans, {
      customers: 10,
      monthlyOrders: 100,
      staffSeats: 4,
      requiresSiteWisePricing: false,
      requiresInventoryControl: false,
    });
    expect(growthSeats.plan?.code).toBe('growth');

    // Same volume but requiring site-wise pricing upgrades to Growth
    const growthGate = recommendSupplySarthiPlan(paidPlans, {
      customers: 10,
      monthlyOrders: 100,
      staffSeats: 1,
      requiresSiteWisePricing: true,
    });
    expect(growthGate.plan?.code).toBe('growth');

    // Exact Business boundary
    const business = recommendSupplySarthiPlan(paidPlans, {
      customers: 500,
      monthlyOrders: 5000,
      staffSeats: 15,
      requiresInventoryControl: true,
    });
    expect(business.plan?.code).toBe('business');

    // Above Business limits -> Contact Sales
    const over = recommendSupplySarthiPlan(paidPlans, {
      customers: 501,
      monthlyOrders: 5000,
      staffSeats: 15,
    });
    expect(over.status).toBe('contact_sales');
    expect(over.plan).toBeNull();

    // Negative / NaN -> invalid
    expect(
      recommendSupplySarthiPlan(paidPlans, { customers: -1, monthlyOrders: 100, staffSeats: 1 }).status
    ).toBe('invalid');
    expect(
      recommendSupplySarthiPlan(paidPlans, { customers: Number.NaN, monthlyOrders: 100, staffSeats: 1 }).status
    ).toBe('invalid');
  });

  it('validates Indian mobile numbers and encodes WhatsApp demo URLs', () => {
    expect(isValidIndianMobile('9811111111')).toBe(true);
    expect(isValidIndianMobile('+91 98111 11111')).toBe(true);
    expect(isValidIndianMobile('09811111111')).toBe(true);
    expect(isValidIndianMobile('1234567890')).toBe(false);
    expect(isValidIndianMobile('98111')).toBe(false);

    const url = buildDemoWhatsAppUrl({
      whatsappNumber: '919355337839',
      name: 'Rajesh Gupta',
      businessName: 'Fresh Supply Traders',
      industry: 'Vegetable & Fruit Suppliers',
      mobile: '9811111111',
      preferredDate: '2026-12-20',
      preferredTime: '11:00 AM - 12:00 PM IST',
      interestedPlan: 'Growth (Yearly)',
    });
    expect(url.startsWith('https://wa.me/919355337839?text=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('Fresh Supply Traders');
    expect(decodeURIComponent(url)).toContain('Growth (Yearly)');
  });

  it('provides 18 factual FAQ entries', () => {
    expect(LANDING_FAQS.length).toBe(18);
  });

  it('calculates ROI accurately for positive, negative, zero, and invalid scenarios', () => {
    const pos = calculateSupplySarthiROI({
      dailyCustomers: 25,
      workingDaysPerMonth: 26,
      dailyManualMinutes: 60,
      dailyMinutesSaved: 20,
      monthlyBillingHours: 12,
      monthlyBillingHoursSaved: 5,
      hourlyStaffCost: 150,
      monthlyAvoidableBillingLosses: 1500,
      billingLossReductionPct: 25,
      monthlyPlanPrice: 999,
      yearlyPlanPrice: 9999,
      billingCycle: 'monthly',
    });
    expect(pos.isValid).toBe(true);
    expect(pos.outcome).toBe('positive');
    expect(pos.monthlyAdminHoursSaved).toBe(8.67);
    expect(pos.totalHoursSaved).toBe(13.67);
    expect(pos.estimatedNetMonthlyBenefit).toBeGreaterThan(0);

    // Negative ROI scenario is reported honestly
    const neg = calculateSupplySarthiROI({
      dailyCustomers: 3,
      workingDaysPerMonth: 20,
      dailyManualMinutes: 10,
      dailyMinutesSaved: 2,
      monthlyBillingHours: 1,
      monthlyBillingHoursSaved: 0,
      hourlyStaffCost: 100,
      monthlyAvoidableBillingLosses: 0,
      billingLossReductionPct: 0,
      monthlyPlanPrice: 999,
      yearlyPlanPrice: 9999,
      billingCycle: 'monthly',
    });
    expect(neg.isValid).toBe(true);
    expect(neg.outcome).toBe('negative');
    expect(neg.estimatedNetMonthlyBenefit).toBeLessThan(0);
    expect(neg.estimatedRoiPct).toBeLessThan(0);

    // Invalid: saved time exceeds manual time
    const invalid = calculateSupplySarthiROI({
      dailyCustomers: 10,
      workingDaysPerMonth: 26,
      dailyManualMinutes: 15,
      dailyMinutesSaved: 30,
      monthlyBillingHours: 4,
      monthlyBillingHoursSaved: 2,
      hourlyStaffCost: 150,
      monthlyAvoidableBillingLosses: 0,
      billingLossReductionPct: 0,
      monthlyPlanPrice: 499,
      yearlyPlanPrice: 4999,
      billingCycle: 'yearly',
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.outcome).toBe('invalid');
    expect(invalid.validationErrors.length).toBeGreaterThan(0);
  });
});

