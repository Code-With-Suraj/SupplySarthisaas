import { Plan, PlanFeatureKey, Subscription, Tenant } from '@/types/database';
import { TenantFeatureOverride } from '@/types/recovery';
import { getDefaultPlanFeatureFlags } from '@/utils/planFeatures';
import { evaluateSubscription } from '@/utils/subscriptionStatus';

export interface FeatureAccessEvaluation {
  allowed: boolean;
  source: 'plan_default' | 'plan_override' | 'supplier_force_enable' | 'supplier_force_disable' | 'subscription_blocked' | 'platform_disabled' | 'parent_disabled';
  reason: string;
  activeOverride?: TenantFeatureOverride;
  expiredOverrideIgnored?: boolean;
}

const PARENT_FEATURE_MAP: Partial<Record<PlanFeatureKey, PlanFeatureKey>> = {
  automated_payment_reminders: 'smart_payment_recovery',
  recovery_report_exports: 'smart_payment_recovery',
};

export function isOverrideCurrentlyActive(
  override: TenantFeatureOverride | undefined,
  nowIso: string = new Date().toISOString()
): { active: boolean; expired: boolean; notStarted: boolean } {
  if (!override || override.mode === 'inherit') {
    return { active: false, expired: false, notStarted: false };
  }
  const nowMs = new Date(nowIso).getTime();
  if (override.starts_at) {
    const startMs = new Date(override.starts_at).getTime();
    if (nowMs < startMs) return { active: false, expired: false, notStarted: true };
  }
  if (override.expires_at) {
    const expMs = new Date(override.expires_at).getTime();
    if (nowMs > expMs) return { active: false, expired: true, notStarted: false };
  }
  return { active: true, expired: false, notStarted: false };
}

/**
 * Evaluates effective access for a feature key respecting:
 * 1. Active subscription (blocked/expired/suspended denies access)
 * 2. Platform restrictions (global disable switch)
 * 3. Parent feature dependency (e.g., automated reminders & exports require smart_payment_recovery)
 * 4. Individual supplier override (force_enable / force_disable, respecting start & expiry)
 * 5. Subscription plan entitlement (Super Admin plan configuration or defaults)
 */
export function evaluateEffectiveFeatureAccess(params: {
  featureKey: PlanFeatureKey;
  tenant?: Pick<Tenant, 'id' | 'status'> | null;
  subscription?: Subscription | null;
  plan?: Pick<Plan, 'code' | 'features'> | null;
  overrides?: TenantFeatureOverride[];
  globalDisabledKeys?: PlanFeatureKey[];
  nowIso?: string;
}): FeatureAccessEvaluation {
  const {
    featureKey,
    tenant,
    subscription,
    plan,
    overrides = [],
    globalDisabledKeys = [],
    nowIso = new Date().toISOString(),
  } = params;

  // 1. Platform restriction / global disable switch
  if (tenant?.status === 'suspended' || tenant?.status === 'archived') {
    return {
      allowed: false,
      source: 'platform_disabled',
      reason: 'Tenant account is suspended or archived by platform administration.',
    };
  }
  if (globalDisabledKeys.includes(featureKey)) {
    return {
      allowed: false,
      source: 'platform_disabled',
      reason: 'Feature is globally disabled by Super Admin.',
    };
  }

  // 2. Active subscription check
  const subEval = evaluateSubscription(subscription ?? undefined, 7);
  if (subscription && subEval.isBlocked) {
    return {
      allowed: false,
      source: 'subscription_blocked',
      reason: `Subscription is ${subEval.state}. Renew to restore access.`,
    };
  }

  // 3. Parent feature dependency check
  const parentKey = PARENT_FEATURE_MAP[featureKey];
  if (parentKey) {
    const parentEval = evaluateEffectiveFeatureAccess({
      featureKey: parentKey,
      tenant,
      subscription,
      plan,
      overrides,
      globalDisabledKeys,
      nowIso,
    });
    if (!parentEval.allowed) {
      return {
        allowed: false,
        source: 'parent_disabled',
        reason: `Requires parent module (${parentKey.replace(/_/g, ' ')}) to be enabled.`,
      };
    }
  }

  // 4. Individual supplier override (highest priority over plan entitlement)
  const matchingOverride = tenant
    ? overrides.find((o) => o.tenant_id === tenant.id && o.feature_key === featureKey)
    : undefined;
  const ovStatus = isOverrideCurrentlyActive(matchingOverride, nowIso);

  if (matchingOverride && ovStatus.active) {
    if (matchingOverride.mode === 'force_enable') {
      return {
        allowed: true,
        source: 'supplier_force_enable',
        reason: matchingOverride.reason || 'Force-enabled by Super Admin override.',
        activeOverride: matchingOverride,
      };
    }
    if (matchingOverride.mode === 'force_disable') {
      return {
        allowed: false,
        source: 'supplier_force_disable',
        reason: matchingOverride.reason || 'Force-disabled by Super Admin override.',
        activeOverride: matchingOverride,
      };
    }
  }

  // 5. Plan entitlement
  const planCode = subscription?.plan_code ?? plan?.code ?? 'trial';
  const defaults = getDefaultPlanFeatureFlags(planCode);
  const hasExplicitPlanFlag = plan?.features && plan.features[featureKey] !== undefined;
  const enabledByPlan = hasExplicitPlanFlag
    ? Boolean(plan.features?.[featureKey])
    : defaults[featureKey];

  return {
    allowed: enabledByPlan,
    source: hasExplicitPlanFlag ? 'plan_override' : 'plan_default',
    reason: enabledByPlan
      ? `Enabled on ${planCode.toUpperCase()} plan.`
      : `Not included in ${planCode.toUpperCase()} plan. Upgrade or contact support.`,
    expiredOverrideIgnored: ovStatus.expired,
  };
}
