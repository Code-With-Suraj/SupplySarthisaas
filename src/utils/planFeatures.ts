import { Plan, PlanCode, PlanFeatureFlags, PlanFeatureKey } from '@/types/database';

export interface PlanFeatureAccess {
  /** Digital Proof of Delivery (POD) capture & verification. Enabled on ALL plans by default; configurable by Super Admin. */
  digitalPod: boolean;
  /** Procurement & Stock module (Purchases, Vendors, Inventory). Disabled on trial & starter by default. */
  procurementStock: boolean;
  /** Full Inventory & Stock Control module (/app/inventory). Disabled on trial & starter by default. */
  inventoryControl: boolean;
  /** Site-wise dynamic pricing matrix (separate rates per delivery site). Disabled on trial & starter by default. */
  siteWisePricing: boolean;
  /** Tally XML Accounting Export (/app/tally). Disabled on trial & starter by default. */
  tallyExport: boolean;
  /** Accounting-standard Cheque & PDC Tracking Register (/app/cheques). Enabled on growth & business by default. */
  chequeTracking: boolean;
  /** Accounting-standard Bank Reconciliation Statement (/app/brs). Enabled on growth & business by default. */
  brsReconciliation: boolean;
  /** Advanced Analytics dashboard (/app/analytics). Enabled on growth & business by default. */
  advancedAnalytics: boolean;
  /** Tenant Audit Logs (/app/audit-logs). Enabled on growth & business by default. */
  auditLogs: boolean;
}

export const PLAN_FEATURE_META: Array<{
  key: PlanFeatureKey;
  label: string;
  description: string;
}> = [
  {
    key: 'digital_pod',
    label: 'Digital Proof of Delivery (POD)',
    description: 'Receiver sign-off, photo proof & delivery verification (all plans by default)',
  },
  {
    key: 'procurement_stock',
    label: 'Procurement & Stock',
    description: 'Purchases, Vendors, GRN & Vendor Ledger',
  },
  {
    key: 'inventory_control',
    label: 'Inventory & Stock Control',
    description: 'Stock levels, adjustments & movement ledger',
  },
  {
    key: 'site_wise_pricing',
    label: 'Site-wise Dynamic Pricing',
    description: 'Different product rates per customer delivery site',
  },
  {
    key: 'tally_export',
    label: 'Tally XML Export',
    description: 'Export Sales, Receipt & Note vouchers to TallyPrime',
  },
  {
    key: 'cheque_tracking',
    label: 'Cheque & PDC Tracking',
    description: 'Accounting-standard cheque register, deposit/clearing dates, PDC alerts & bounce reversals',
  },
  {
    key: 'brs_reconciliation',
    label: 'Bank Reconciliation (BRS)',
    description: 'Multi-bank BRS matching books, deposited cheques & bank statements',
  },
  {
    key: 'advanced_analytics',
    label: 'Advanced Analytics',
    description: 'Revenue trends, DSO, customer concentration & cohorts',
  },
  {
    key: 'audit_logs',
    label: 'Audit Logs',
    description: 'Searchable, filterable security & action audit trail',
  },
];

export function getDefaultPlanFeatureFlags(planCode?: PlanCode | null): PlanFeatureFlags {
  const isAdvanced = planCode === 'growth' || planCode === 'business';
  return {
    digital_pod: true,
    procurement_stock: isAdvanced,
    inventory_control: isAdvanced,
    site_wise_pricing: isAdvanced,
    tally_export: isAdvanced,
    cheque_tracking: isAdvanced,
    brs_reconciliation: isAdvanced,
    advanced_analytics: isAdvanced,
    audit_logs: isAdvanced,
  };
}

/**
 * Single source of truth for plan-gated features.
 * Reads dynamic feature overrides configured by Super Admin (`plan.features`),
 * falling back to plan-code defaults:
 * - Digital POD (`digital_pod`): Enabled on ALL plans by default (Super Admin configurable).
 * - Trial (`trial`) & Starter (`starter`): No Procurement & Stock, no Tally XML Export,
 *   no Site-wise Pricing, no Advanced Analytics, no Audit Logs.
 * - Growth (`growth`) & Business (`business`): All enabled by default.
 */
export function getPlanFeatures(
  planCode?: PlanCode | null,
  plan?: Pick<Plan, 'features'> | null
): PlanFeatureAccess {
  const defaults = getDefaultPlanFeatureFlags(planCode);
  const overrides = plan?.features;
  const resolved: PlanFeatureFlags = {
    digital_pod: overrides?.digital_pod ?? defaults.digital_pod,
    procurement_stock: overrides?.procurement_stock ?? defaults.procurement_stock,
    inventory_control: overrides?.inventory_control ?? defaults.inventory_control,
    site_wise_pricing: overrides?.site_wise_pricing ?? defaults.site_wise_pricing,
    tally_export: overrides?.tally_export ?? defaults.tally_export,
    cheque_tracking: overrides?.cheque_tracking ?? defaults.cheque_tracking,
    brs_reconciliation: overrides?.brs_reconciliation ?? defaults.brs_reconciliation,
    advanced_analytics: overrides?.advanced_analytics ?? defaults.advanced_analytics,
    audit_logs: overrides?.audit_logs ?? defaults.audit_logs,
  };

  return {
    digitalPod: resolved.digital_pod,
    procurementStock: resolved.procurement_stock,
    inventoryControl: resolved.inventory_control,
    siteWisePricing: resolved.site_wise_pricing,
    tallyExport: resolved.tally_export,
    chequeTracking: resolved.cheque_tracking,
    brsReconciliation: resolved.brs_reconciliation,
    advancedAnalytics: resolved.advanced_analytics,
    auditLogs: resolved.audit_logs,
  };
}
