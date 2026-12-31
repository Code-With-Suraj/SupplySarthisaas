import {
  Invitation,
  Order,
  Plan,
  PlanCode,
  Subscription,
  SupplierCustomer,
  TenantMember,
} from '@/types/database';

export type PlanLimitMetric = 'customers' | 'orders' | 'staff';

export type PlanLimitStatus = 'ok' | 'near' | 'reached';

export interface MetricLimitSummary {
  metric: PlanLimitMetric;
  label: string;
  used: number;
  limit: number;
  pct: number;
  status: PlanLimitStatus;
  recommendedPlan: Plan | null;
  recommendedLimit: number | null;
}

export interface TenantPlanLimits {
  currentPlan: Plan | null;
  currentPlanCode: PlanCode;
  customers: MetricLimitSummary;
  orders: MetricLimitSummary;
  staff: MetricLimitSummary;
}

const PLAN_RANK: Record<PlanCode, number> = {
  trial: 0,
  starter: 1,
  growth: 2,
  business: 3,
};

function getMetricLimit(plan: Plan, metric: PlanLimitMetric): number {
  if (metric === 'customers') return plan.max_customers;
  if (metric === 'orders') return plan.max_monthly_orders;
  return plan.max_staff_seats;
}

function getRecommendedUpgradePlan(
  currentPlan: Plan | null,
  currentCode: PlanCode,
  plans: Plan[],
  metric: PlanLimitMetric,
  used: number
): { plan: Plan | null; limit: number | null } {
  const currentLimit = currentPlan ? getMetricLimit(currentPlan, metric) : 0;
  const currentRank = PLAN_RANK[currentCode] ?? 0;

  const candidates = plans
    .filter((p) => p.is_active && (PLAN_RANK[p.code] ?? 0) > currentRank)
    .sort((a, b) => (PLAN_RANK[a.code] ?? 0) - (PLAN_RANK[b.code] ?? 0));

  for (const cand of candidates) {
    const candLimit = getMetricLimit(cand, metric);
    if (candLimit > Math.max(currentLimit, used)) {
      return { plan: cand, limit: candLimit };
    }
  }
  return { plan: null, limit: null };
}

function buildMetricSummary(
  metric: PlanLimitMetric,
  label: string,
  used: number,
  currentPlan: Plan | null,
  currentCode: PlanCode,
  plans: Plan[]
): MetricLimitSummary {
  const limit = currentPlan ? getMetricLimit(currentPlan, metric) : Number.MAX_SAFE_INTEGER;
  const safeLimit = limit > 0 ? limit : 1;
  const pct = limit === Number.MAX_SAFE_INTEGER ? 0 : Math.min(100, Math.round((used / safeLimit) * 100));
  const status: PlanLimitStatus =
    limit === Number.MAX_SAFE_INTEGER
      ? 'ok'
      : used >= limit
        ? 'reached'
        : pct >= 80
          ? 'near'
          : 'ok';

  const rec = getRecommendedUpgradePlan(currentPlan, currentCode, plans, metric, used);

  return {
    metric,
    label,
    used,
    limit: limit === Number.MAX_SAFE_INTEGER ? 0 : limit,
    pct,
    status,
    recommendedPlan: rec.plan,
    recommendedLimit: rec.limit,
  };
}

export function evaluatePlanLimits(params: {
  tenantId: string;
  plans: Plan[];
  subscriptions: Subscription[];
  customers: SupplierCustomer[];
  orders: Order[];
  tenantMembers: TenantMember[];
  invitations: Invitation[];
}): TenantPlanLimits {
  const { tenantId, plans, subscriptions, customers, orders, tenantMembers, invitations } = params;
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const currentPlanCode: PlanCode = activeSub?.plan_code ?? 'trial';
  const currentPlan = plans.find((p) => p.code === currentPlanCode) ?? null;

  const customerCount = customers.filter((c) => c.tenant_id === tenantId).length;

  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthlyOrderCount = orders.filter(
    (o) =>
      o.tenant_id === tenantId &&
      o.status !== 'cancelled' &&
      (o.order_date?.startsWith(currentMonth) || o.created_at?.startsWith(currentMonth))
  ).length;

  const activeStaffCount = tenantMembers.filter((m) => m.tenant_id === tenantId && m.is_active).length;
  const pendingStaffInvites = invitations.filter(
    (i) => i.tenant_id === tenantId && !i.customer_id && i.status === 'pending'
  ).length;
  const staffUsed = activeStaffCount + pendingStaffInvites;

  return {
    currentPlan,
    currentPlanCode,
    customers: buildMetricSummary('customers', 'Customers', customerCount, currentPlan, currentPlanCode, plans),
    orders: buildMetricSummary('orders', 'Monthly Orders', monthlyOrderCount, currentPlan, currentPlanCode, plans),
    staff: buildMetricSummary('staff', 'Staff Seats', staffUsed, currentPlan, currentPlanCode, plans),
  };
}
