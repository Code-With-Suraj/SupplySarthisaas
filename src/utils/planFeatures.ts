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
  /** Advanced Analytics dashboard (/app/analytics). Enabled on growth & business by default. */
  advancedAnalytics: boolean;
  /** Tenant Audit Logs (/app/audit-logs). Enabled on growth & business by default. */
  auditLogs: boolean;
  /** Smart Payment Recovery module (/app/recovery/*). Disabled on trial & starter by default. */
  smartPaymentRecovery: boolean;
  /** Automated Payment Reminders & scheduling. Requires smart_payment_recovery. Disabled on trial & starter by default. */
  automatedPaymentReminders: boolean;
  /** Recovery Report PDF/Excel exports. Requires smart_payment_recovery. Disabled on trial & starter by default. */
  recoveryReportExports: boolean;
}

export const PLAN_FEATURE_META: Array<{
  key: PlanFeatureKey;
  label: string;
  description: string;
  parentKey?: PlanFeatureKey;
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
    key: 'advanced_analytics',
    label: 'Advanced Analytics',
    description: 'Revenue trends, DSO, customer concentration & cohorts',
  },
  {
    key: 'audit_logs',
    label: 'Audit Logs',
    description: 'Searchable, filterable security & action audit trail',
  },
  {
    key: 'smart_payment_recovery',
    label: 'Smart Payment Recovery',
    description: 'Collection dashboard, follow-ups, promise-to-pay, priority scoring & calendar',
  },
  {
    key: 'automated_payment_reminders',
    label: 'Automated Payment Reminders',
    description: 'Scheduled WhatsApp, Email & internal payment reminders (requires Smart Payment Recovery)',
    parentKey: 'smart_payment_recovery',
  },
  {
    key: 'recovery_report_exports',
    label: 'Recovery Report Exports',
    description: 'PDF, Excel & print exports for all 12 recovery reports (requires Smart Payment Recovery)',
    parentKey: 'smart_payment_recovery',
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
    advanced_analytics: isAdvanced,
    audit_logs: isAdvanced,
    smart_payment_recovery: isAdvanced,
    automated_payment_reminders: isAdvanced,
    recovery_report_exports: isAdvanced,
  };
}

/**
 * Single source of truth for plan-gated features.
 * Reads dynamic feature overrides configured by Super Admin (`plan.features`),
 * falling back to plan-code defaults:
 * - Digital POD (`digital_pod`): Enabled on ALL plans by default (Super Admin configurable).
 * - Trial (`trial`) & Starter (`starter`): No Procurement & Stock, no Tally XML Export,
 *   no Site-wise Pricing, no Advanced Analytics, no Audit Logs, no Smart Payment Recovery.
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
    advanced_analytics: overrides?.advanced_analytics ?? defaults.advanced_analytics,
    audit_logs: overrides?.audit_logs ?? defaults.audit_logs,
    smart_payment_recovery: overrides?.smart_payment_recovery ?? defaults.smart_payment_recovery,
    automated_payment_reminders: overrides?.automated_payment_reminders ?? defaults.automated_payment_reminders,
    recovery_report_exports: overrides?.recovery_report_exports ?? defaults.recovery_report_exports,
  };

  // Enforce parent feature dependency for Smart Payment Recovery sub-features
  const recoveryParent = resolved.smart_payment_recovery;

  return {
    digitalPod: resolved.digital_pod,
    procurementStock: resolved.procurement_stock,
    inventoryControl: resolved.inventory_control,
    siteWisePricing: resolved.site_wise_pricing,
    tallyExport: resolved.tally_export,
    advancedAnalytics: resolved.advanced_analytics,
    auditLogs: resolved.audit_logs,
    smartPaymentRecovery: recoveryParent,
    automatedPaymentReminders: recoveryParent && resolved.automated_payment_reminders,
    recoveryReportExports: recoveryParent && resolved.recovery_report_exports,
  };
}
