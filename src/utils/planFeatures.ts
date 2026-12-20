import { Plan, PlanCode, PlanFeatureFlags, PlanFeatureKey } from '@/types/database';

export interface PlanFeatureAccess {
  procurementStock: boolean;
  inventoryControl: boolean;
  siteWisePricing: boolean;
  tallyExport: boolean;
  advancedAnalytics: boolean;
  auditLogs: boolean;
  digitalPod: boolean;
  deliveryRateOverride: boolean;
  manualInvoice: boolean;
  smartProcurement: boolean;
  procurementPdf: boolean;
  automaticPaymentRecovery: boolean;
  customerProfitability: boolean;
  ewayBill: boolean;
  gstr1Export: boolean;
}

export const ALL_PLAN_FEATURE_KEYS: PlanFeatureKey[] = [
  'procurement_stock',
  'inventory_control',
  'site_wise_pricing',
  'tally_export',
  'advanced_analytics',
  'audit_logs',
  'digital_pod',
  'delivery_rate_override',
  'manual_invoice',
  'smart_procurement',
  'procurement_pdf',
  'automatic_payment_recovery',
  'customer_profitability',
  'eway_bill',
  'gstr1_export',
];

export const PLAN_FEATURE_META: Array<{
  key: PlanFeatureKey;
  label: string;
  description: string;
  defaultScope: 'all' | 'growth_business';
}> = [
  {
    key: 'digital_pod',
    label: 'Digital Proof of Delivery (POD)',
    description: 'Photo evidence, receiver signature, accepted/rejected qty & POD PDF',
    defaultScope: 'all',
  },
  {
    key: 'delivery_rate_override',
    label: 'Delivery-Time Rate Change',
    description: 'Adjust final selling rate at delivery with reason & audit history',
    defaultScope: 'all',
  },
  {
    key: 'manual_invoice',
    label: 'Manual Invoice Generation',
    description: 'Create GST tax invoices or bills of supply without prior order/challan',
    defaultScope: 'all',
  },
  {
    key: 'smart_procurement',
    label: 'Smart Procurement Planning',
    description: 'Exact purchase requirement (Kal kitna maal lena hai) after usable stock & POs',
    defaultScope: 'growth_business',
  },
  {
    key: 'procurement_pdf',
    label: 'Professional Procurement PDF',
    description: '6 print-ready formats including Simple Mandi & Vendor-wise purchase lists',
    defaultScope: 'growth_business',
  },
  {
    key: 'automatic_payment_recovery',
    label: 'Automatic Payment Recovery',
    description: '8-bucket ageing, automated reminders & Promise-to-Pay tracking',
    defaultScope: 'growth_business',
  },
  {
    key: 'customer_profitability',
    label: 'Customer-wise Actual Profitability',
    description: 'True margin after COGS, delivery, packing & direct customer expenses',
    defaultScope: 'growth_business',
  },
  {
    key: 'eway_bill',
    label: 'E-Way Bill Generation',
    description: 'Eligibility validation, Part A/B builder & portal-assisted bulk JSON',
    defaultScope: 'growth_business',
  },
  {
    key: 'gstr1_export',
    label: 'GSTR-1 Export & Validation',
    description: 'B2B, B2CL, B2CS, HSN/Docs tables, Validation Center & CA Excel export',
    defaultScope: 'growth_business',
  },
  {
    key: 'procurement_stock',
    label: 'Procurement & Stock',
    description: 'Purchases, Vendors, GRN & Vendor Ledger',
    defaultScope: 'growth_business',
  },
  {
    key: 'inventory_control',
    label: 'Inventory & Stock Control',
    description: 'Stock levels, adjustments & movement ledger',
    defaultScope: 'growth_business',
  },
  {
    key: 'site_wise_pricing',
    label: 'Site-wise Dynamic Pricing',
    description: 'Different product rates per customer delivery site',
    defaultScope: 'growth_business',
  },
  {
    key: 'tally_export',
    label: 'Tally XML Export',
    description: 'Export Sales, Receipt & Note vouchers to TallyPrime',
    defaultScope: 'growth_business',
  },
  {
    key: 'advanced_analytics',
    label: 'Advanced Analytics',
    description: 'Revenue trends, DSO, customer concentration & cohorts',
    defaultScope: 'growth_business',
  },
  {
    key: 'audit_logs',
    label: 'Audit Logs',
    description: 'Searchable, filterable security & action audit trail',
    defaultScope: 'growth_business',
  },
];

export const FEATURE_UPGRADE_INFO: Partial<
  Record<PlanFeatureKey, { title: string; benefit: string; availablePlans: string }>
> = {
  digital_pod: {
    title: 'Digital Proof of Delivery (POD)',
    benefit: 'Capture receiver signatures, photo evidence, and accepted/rejected/short quantities with instant POD PDFs.',
    availablePlans: 'enabled',
  },
  delivery_rate_override: {
    title: 'Delivery-Time Rate Change',
    benefit: 'Adjust final selling rates directly during delivery with reason tracking and full audit history.',
    availablePlans: 'enabled',
  },
  manual_invoice: {
    title: 'Manual Invoice Generation',
    benefit: 'Create standalone GST tax invoices or bills of supply without requiring an existing order or delivery challan.',
    availablePlans: 'enabled',
  },
  smart_procurement: {
    title: 'Smart Procurement Planning',
    benefit: 'Know exactly how much stock you need to purchase for tomorrow’s deliveries after usable inventory, incoming POs, and safety stock.',
    availablePlans: 'Growth and Business',
  },
  procurement_pdf: {
    title: 'Professional Procurement PDF',
    benefit: 'Generate print-ready mandi purchase lists, vendor-wise sheets, and detailed internal procurement PDFs.',
    availablePlans: 'Growth and Business',
  },
  automatic_payment_recovery: {
    title: 'Automatic Payment Recovery',
    benefit: 'Recover overdue receivables faster with 8-bucket ageing, automated reminder rules, and Promise-to-Pay tracking.',
    availablePlans: 'Growth and Business',
  },
  customer_profitability: {
    title: 'Customer-wise Actual Profitability',
    benefit: 'Identify profitable and loss-making customers using true COGS and direct delivery/packing expenses.',
    availablePlans: 'Growth and Business',
  },
  eway_bill: {
    title: 'E-Way Bill Generation',
    benefit: 'Validate GST transport eligibility, generate portal-compatible bulk JSON files, and track E-Way Bills.',
    availablePlans: 'Growth and Business',
  },
  gstr1_export: {
    title: 'GSTR-1 Export & Validation',
    benefit: 'Prepare accounting-grade GSTR-1 returns with B2B, B2CL, B2CS, HSN & Documents tables and CA Excel workbooks.',
    availablePlans: 'Growth and Business',
  },
};

export function getDefaultPlanFeatureFlags(planCode?: PlanCode | null): PlanFeatureFlags {
  const isAdvanced = planCode === 'growth' || planCode === 'business';
  return {
    procurement_stock: isAdvanced,
    inventory_control: isAdvanced,
    site_wise_pricing: isAdvanced,
    tally_export: isAdvanced,
    advanced_analytics: isAdvanced,
    audit_logs: isAdvanced,
    // All active plans by default (Super Admin can toggle per plan)
    digital_pod: true,
    delivery_rate_override: true,
    manual_invoice: true,
    // Growth & Business only by default (Super Admin can toggle per plan)
    smart_procurement: isAdvanced,
    procurement_pdf: isAdvanced,
    automatic_payment_recovery: isAdvanced,
    customer_profitability: isAdvanced,
    eway_bill: isAdvanced,
    gstr1_export: isAdvanced,
  };
}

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
    digital_pod: overrides?.digital_pod ?? defaults.digital_pod,
    delivery_rate_override: overrides?.delivery_rate_override ?? defaults.delivery_rate_override,
    manual_invoice: overrides?.manual_invoice ?? defaults.manual_invoice,
    smart_procurement: overrides?.smart_procurement ?? defaults.smart_procurement,
    procurement_pdf: overrides?.procurement_pdf ?? defaults.procurement_pdf,
    automatic_payment_recovery: overrides?.automatic_payment_recovery ?? defaults.automatic_payment_recovery,
    customer_profitability: overrides?.customer_profitability ?? defaults.customer_profitability,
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
    digitalPod: resolved.digital_pod,
    deliveryRateOverride: resolved.delivery_rate_override,
    manualInvoice: resolved.manual_invoice,
    smartProcurement: resolved.smart_procurement,
    procurementPdf: resolved.procurement_pdf,
    automaticPaymentRecovery: resolved.automatic_payment_recovery,
    customerProfitability: resolved.customer_profitability,
    ewayBill: resolved.eway_bill,
    gstr1Export: resolved.gstr1_export,
  };
}

export function hasFeatureAccess(
  planCode: PlanCode | null | undefined,
  plan: Pick<Plan, 'features'> | null | undefined,
  featureKey: PlanFeatureKey,
  subscriptionStatus?: string | null
): boolean {
  if (subscriptionStatus && ['expired', 'suspended', 'cancelled'].includes(subscriptionStatus)) {
    return false;
  }
  const defaults = getDefaultPlanFeatureFlags(planCode);
  return plan?.features?.[featureKey] ?? defaults[featureKey];
}
