import { Plan, PlanCode, PlanFeatureFlags, PlanFeatureKey } from '@/types/database';

export interface PlanFeatureAccess {
  /** Procurement & Stock module (Purchases, Vendors, Inventory). Disabled on trial & starter by default. */
  procurementStock: boolean;
  /** Full Inventory & Stock Control module (/app/inventory). Disabled on trial & starter by default. */
  inventoryControl: boolean;
  /** Site-wise dynamic pricing matrix (separate rates per delivery site). Disabled on trial & starter by default. */
  siteWisePricing: boolean;
  /** Tally XML Accounting Export (/app/tally). Disabled on trial & starter by default. */
  tallyExport: boolean;
  /** Advanced Analytics dashboard (/app/analytics). Enabled on growth & business by default. */
  advancedAnalytics: boolean;
  /** Tenant Audit Logs (/app/audit-logs). Enabled on growth & business by default. */
  auditLogs: boolean;
  /** Smart Procurement Planning ("Kal kitna maal kharidna hai?"). Growth & Business only by default. */
  smartProcurement: boolean;
  /** Professional Procurement PDF (6 print-ready layouts). Growth & Business only by default. */
  procurementPdf: boolean;
  /** Digital Proof of Delivery (POD) with photos & signature. All active plans by default. */
  digitalPod: boolean;
  /** Automatic Payment Recovery & Reminder Scheduler. Growth & Business only by default. */
  automaticPaymentRecovery: boolean;
  /** Customer-wise Actual Profitability & Expense Allocation. Growth & Business only by default. */
  customerProfitability: boolean;
  /** Delivery Time Rate Change with audit history. All active plans by default. */
  deliveryRateOverride: boolean;
  /** Manual Invoice Generation without order/challan. All active plans by default. */
  manualInvoice: boolean;
  /** E-Way Bill Generation & Register. Growth & Business only by default. */
  ewayBill: boolean;
  /** GSTR-1 Export, Validation & Reconciliation. Growth & Business only by default. */
  gstr1Export: boolean;
}

export type PlanFeatureCategory =
  | 'Delivery & Invoicing'
  | 'Procurement & Stock'
  | 'Collections & Profitability'
  | 'GST & Compliance'
  | 'Pricing, Analytics & Security';

export const PLAN_FEATURE_CATEGORIES: PlanFeatureCategory[] = [
  'Delivery & Invoicing',
  'Procurement & Stock',
  'Collections & Profitability',
  'GST & Compliance',
  'Pricing, Analytics & Security',
];

export const PLAN_FEATURE_META: Array<{
  key: PlanFeatureKey;
  label: string;
  description: string;
  category: PlanFeatureCategory;
  allPlansDefault?: boolean;
}> = [
  {
    key: 'digital_pod',
    label: 'Digital Proof of Delivery (POD)',
    description: 'Delivery photos, receiver signature, accepted/rejected qty & POD PDF',
    category: 'Delivery & Invoicing',
    allPlansDefault: true,
  },
  {
    key: 'delivery_rate_override',
    label: 'Delivery Time Rate Change',
    description: 'Edit selling rate at delivery with reason & full audit history',
    category: 'Delivery & Invoicing',
    allPlansDefault: true,
  },
  {
    key: 'manual_invoice',
    label: 'Manual Invoice Generation',
    description: 'Create GST invoices directly without order or delivery challan',
    category: 'Delivery & Invoicing',
    allPlansDefault: true,
  },
  {
    key: 'smart_procurement',
    label: 'Smart Procurement Planning',
    description: 'Net purchase calculation ("Kal kitna maal kharidna hai?")',
    category: 'Procurement & Stock',
  },
  {
    key: 'procurement_pdf',
    label: 'Professional Procurement PDF',
    description: 'Mandi list, vendor-wise, category-wise & detailed A4 PDFs',
    category: 'Procurement & Stock',
  },
  {
    key: 'procurement_stock',
    label: 'Procurement & Stock',
    description: 'Purchases, Vendors, GRN & Vendor Ledger',
    category: 'Procurement & Stock',
  },
  {
    key: 'inventory_control',
    label: 'Inventory & Stock Control',
    description: 'Stock levels, adjustments & movement ledger',
    category: 'Procurement & Stock',
  },
  {
    key: 'automatic_payment_recovery',
    label: 'Automatic Payment Recovery',
    description: 'Reminder rules, 8-bucket ageing, promise-to-pay & WhatsApp/Email queue',
    category: 'Collections & Profitability',
  },
  {
    key: 'customer_profitability',
    label: 'Customer-wise Actual Profitability',
    description: 'COGS, direct/shared expenses, contribution profit & margin reports',
    category: 'Collections & Profitability',
  },
  {
    key: 'eway_bill',
    label: 'E-Way Bill Generation',
    description: 'Part A/B validation, NIC JSON bulk upload & E-Way Bill register',
    category: 'GST & Compliance',
  },
  {
    key: 'gstr1_export',
    label: 'GSTR-1 Export & Validation',
    description: 'Accounting-grade B2B/B2CL/B2CS/HSN Table 12A/12B JSON & CA Excel',
    category: 'GST & Compliance',
  },
  {
    key: 'tally_export',
    label: 'Tally XML Export',
    description: 'Export Sales, Receipt & Note vouchers to TallyPrime',
    category: 'GST & Compliance',
  },
  {
    key: 'site_wise_pricing',
    label: 'Site-wise Dynamic Pricing',
    description: 'Different product rates per customer delivery site',
    category: 'Pricing, Analytics & Security',
  },
  {
    key: 'advanced_analytics',
    label: 'Advanced Analytics',
    description: 'Revenue trends, DSO, customer concentration & cohorts',
    category: 'Pricing, Analytics & Security',
  },
  {
    key: 'audit_logs',
    label: 'Audit Logs',
    description: 'Searchable, filterable security & action audit trail',
    category: 'Pricing, Analytics & Security',
  },
];

/**
 * Resolves a plan's feature flags as a raw Record keyed by PlanFeatureKey
 * (handy for dynamic rendering in Super Admin, SubscriptionPage, and Landing Page).
 */
export function resolvePlanFeatureFlags(
  planCode?: PlanCode | null,
  plan?: Pick<Plan, 'features'> | null
): PlanFeatureFlags {
  const defaults = getDefaultPlanFeatureFlags(planCode);
  const overrides = plan?.features;
  return {
    procurement_stock: overrides?.procurement_stock ?? defaults.procurement_stock,
    inventory_control: overrides?.inventory_control ?? defaults.inventory_control,
    site_wise_pricing: overrides?.site_wise_pricing ?? defaults.site_wise_pricing,
    tally_export: overrides?.tally_export ?? defaults.tally_export,
    advanced_analytics: overrides?.advanced_analytics ?? defaults.advanced_analytics,
    audit_logs: overrides?.audit_logs ?? defaults.audit_logs,
    smart_procurement: overrides?.smart_procurement ?? defaults.smart_procurement,
    procurement_pdf: overrides?.procurement_pdf ?? defaults.procurement_pdf,
    digital_pod: overrides?.digital_pod ?? defaults.digital_pod,
    automatic_payment_recovery: overrides?.automatic_payment_recovery ?? defaults.automatic_payment_recovery,
    customer_profitability: overrides?.customer_profitability ?? defaults.customer_profitability,
    delivery_rate_override: overrides?.delivery_rate_override ?? defaults.delivery_rate_override,
    manual_invoice: overrides?.manual_invoice ?? defaults.manual_invoice,
    eway_bill: overrides?.eway_bill ?? defaults.eway_bill,
    gstr1_export: overrides?.gstr1_export ?? defaults.gstr1_export,
  };
}

export function getDefaultPlanFeatureFlags(planCode?: PlanCode | null): PlanFeatureFlags {
  const isAdvanced = planCode === 'growth' || planCode === 'business';
  return {
    procurement_stock: isAdvanced,
    inventory_control: isAdvanced,
    site_wise_pricing: isAdvanced,
    tally_export: isAdvanced,
    advanced_analytics: isAdvanced,
    audit_logs: isAdvanced,
    smart_procurement: isAdvanced,
    procurement_pdf: isAdvanced,
    digital_pod: true,
    automatic_payment_recovery: isAdvanced,
    customer_profitability: isAdvanced,
    delivery_rate_override: true,
    manual_invoice: true,
    eway_bill: isAdvanced,
    gstr1_export: isAdvanced,
  };
}

/**
 * Single source of truth for plan-gated features.
 * Reads dynamic feature overrides configured by Super Admin (`plan.features`),
 * falling back to plan-code defaults:
 * - Trial (`trial`) & Starter (`starter`): Digital POD, Delivery Rate Change, Manual Invoice = ON;
 *   Smart Procurement, Procurement PDF, Payment Recovery, Customer Profitability, E-Way Bill, GSTR-1 = OFF.
 * - Growth (`growth`) & Business (`business`): All enabled by default.
 */
export function getPlanFeatures(
  planCode?: PlanCode | null,
  plan?: Pick<Plan, 'features'> | null
): PlanFeatureAccess {
  const defaults = getDefaultPlanFeatureFlags(planCode);
  const overrides = plan?.features;
  const resolved: PlanFeatureFlags = {
    procurement_stock: overrides?.procurement_stock ?? defaults.procurement_stock,
    inventory_control: overrides?.inventory_control ?? defaults.inventory_control,
    site_wise_pricing: overrides?.site_wise_pricing ?? defaults.site_wise_pricing,
    tally_export: overrides?.tally_export ?? defaults.tally_export,
    advanced_analytics: overrides?.advanced_analytics ?? defaults.advanced_analytics,
    audit_logs: overrides?.audit_logs ?? defaults.audit_logs,
    smart_procurement: overrides?.smart_procurement ?? defaults.smart_procurement,
    procurement_pdf: overrides?.procurement_pdf ?? defaults.procurement_pdf,
    digital_pod: overrides?.digital_pod ?? defaults.digital_pod,
    automatic_payment_recovery: overrides?.automatic_payment_recovery ?? defaults.automatic_payment_recovery,
    customer_profitability: overrides?.customer_profitability ?? defaults.customer_profitability,
    delivery_rate_override: overrides?.delivery_rate_override ?? defaults.delivery_rate_override,
    manual_invoice: overrides?.manual_invoice ?? defaults.manual_invoice,
    eway_bill: overrides?.eway_bill ?? defaults.eway_bill,
    gstr1_export: overrides?.gstr1_export ?? defaults.gstr1_export,
  };

  return {
    procurementStock: resolved.procurement_stock,
    inventoryControl: resolved.inventory_control,
    siteWisePricing: resolved.site_wise_pricing,
    tallyExport: resolved.tally_export,
    advancedAnalytics: resolved.advanced_analytics,
    auditLogs: resolved.audit_logs,
    smartProcurement: resolved.smart_procurement,
    procurementPdf: resolved.procurement_pdf,
    digitalPod: resolved.digital_pod,
    automaticPaymentRecovery: resolved.automatic_payment_recovery,
    customerProfitability: resolved.customer_profitability,
    deliveryRateOverride: resolved.delivery_rate_override,
    manualInvoice: resolved.manual_invoice,
    ewayBill: resolved.eway_bill,
    gstr1Export: resolved.gstr1_export,
  };
}

/**
 * Centralized feature entitlement check helper.
 */
export function hasFeatureAccess(
  planCode: PlanCode | null | undefined,
  featureKey: PlanFeatureKey,
  plan?: Pick<Plan, 'features'> | null,
  subscriptionStatus?: string | null
): boolean {
  if (subscriptionStatus && ['expired', 'suspended', 'cancelled'].includes(subscriptionStatus)) {
    return false;
  }
  const defaults = getDefaultPlanFeatureFlags(planCode);
  return plan?.features?.[featureKey] ?? defaults[featureKey];
}
