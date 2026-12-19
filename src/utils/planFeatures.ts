import { PlanCode } from '@/types/database';

export interface PlanFeatureAccess {
  /** Site-wise dynamic pricing matrix (separate rates per delivery site). Disabled on trial & starter. */
  siteWisePricing: boolean;
  /** Full Inventory & Stock Control module (/app/inventory). Disabled on trial & starter. */
  inventoryControl: boolean;
}

/**
 * Single source of truth for plan-gated features.
 * - 14-Day Free Trial (`trial`) & Starter (`starter`): Customer-wise pricing only, no Inventory & Stock Control.
 * - Growth (`growth`) & Business (`business`): Full Site-wise pricing + Inventory & Stock Control.
 */
export function getPlanFeatures(planCode?: PlanCode | null): PlanFeatureAccess {
  const isAdvanced = planCode === 'growth' || planCode === 'business';
  return {
    siteWisePricing: isAdvanced,
    inventoryControl: isAdvanced,
  };
}

