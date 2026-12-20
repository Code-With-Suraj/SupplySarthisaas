import { useEffect, useState } from 'react';
import { Activity, Building2, CreditCard, RotateCcw, Save, Users } from 'lucide-react';
import { Badge, Button, Card, StatCard } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { Plan, PlanCode, PlanFeatureFlags, PlanFeatureKey, Subscription } from '@/types/database';
import { CheckCircle2, Minus } from 'lucide-react';
import { getDefaultPlanFeatureFlags, PLAN_FEATURE_CATEGORIES, PLAN_FEATURE_META, resolvePlanFeatureFlags } from '@/utils/planFeatures';
import { formatDateIN, formatDateTimeIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

export function PlatformOverviewPage() {
  const { tenants, subscriptions, plans, customers } = useAppStore();

  const activeSubs = subscriptions.filter((s) => s.status === 'active');
  const trialSubs = subscriptions.filter((s) => s.status === 'trial');
  const expiredSubs = subscriptions.filter((s) => ['expired', 'suspended'].includes(s.status));

  const mrr = activeSubs.reduce((sum, s) => {
    const p = plans.find((x) => x.code === s.plan_code);
    if (!p) return sum;
    return sum + (s.billing_cycle === 'yearly' ? p.yearly_price / 12 : p.monthly_price);
  }, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Platform Super Admin — Suraj Automation</h1>
        <p className="text-xs text-[#64748B]">SaaS tenant health, MRR/ARR, and subscription governance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Suppliers" value={tenants.length} icon={<Building2 className="w-4 h-4" />} />
        <StatCard label="Active Paid" value={activeSubs.length} tone="success" icon={<CreditCard className="w-4 h-4" />} />
        <StatCard label="On 14-Day Trial" value={trialSubs.length} tone="info" />
        <StatCard label="Expired / Suspended" value={expiredSubs.length} tone="danger" />
        <StatCard label="Monthly Recurring Revenue" value={formatINR(mrr)} tone="success" />
        <StatCard label="Annual Run Rate (ARR)" value={formatINR(mrr * 12)} />
        <StatCard label="Registered Customers" value={customers.length} icon={<Users className="w-4 h-4" />} />
        <StatCard label="Trial Conversion" value={`${tenants.length ? Math.round((activeSubs.length / tenants.length) * 100) : 0}%`} />
      </div>
    </div>
  );
}

export function PlatformTenantsPage() {
  const { tenants, subscriptions, plans, adminUpdateSubscription } = useAppStore();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Supplier Tenants & Subscriptions</h1>
        <p className="text-xs text-[#64748B]">Activate, suspend, extend trials, or change plans with audit logging</p>
      </div>

      {/* Mobile Tenant Cards */}
      <div className="md:hidden space-y-3">
        {tenants.map((t) => {
          const sub = subscriptions.find((s) => s.tenant_id === t.id);
          const plan = plans.find((p) => p.code === sub?.plan_code);
          return (
            <MobileDataCard
              key={t.id}
              title={t.name}
              subtitle={`${t.owner_name} • ${t.city}`}
              badge={<MobileStatusBadge status={sub?.status ?? 'trial'} />}
              fields={[
                { label: 'Plan', value: plan?.name ?? sub?.plan_code ?? '—' },
                { label: 'Period End', value: formatDateIN(sub?.current_period_end) },
              ]}
              actions={
                <div className="grid grid-cols-2 gap-2 w-full">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-xs"
                    onClick={() => {
                      adminUpdateSubscription(t.id, sub?.status ?? 'trial', undefined, 7);
                      toast.success(`Extended trial/period by 7 days for ${t.name}`);
                    }}
                  >
                    +7d Trial
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-xs"
                    onClick={() => {
                      const nextStatus: Subscription['status'] = sub?.status === 'suspended' ? 'active' : 'suspended';
                      adminUpdateSubscription(t.id, nextStatus);
                      toast.info(`${t.name} marked ${nextStatus}`);
                    }}
                  >
                    {sub?.status === 'suspended' ? 'Activate' : 'Suspend'}
                  </Button>
                </div>
              }
            />
          );
        })}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Supplier Business</th>
                <th className="px-4 py-3 font-semibold">Plan</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Period End</th>
                <th className="px-4 py-3 font-semibold text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tenants.map((t) => {
                const sub = subscriptions.find((s) => s.tenant_id === t.id);
                const plan = plans.find((p) => p.code === sub?.plan_code);
                return (
                  <tr key={t.id}>
                    <td className="px-4 py-3 font-medium">
                      {t.name}
                      <span className="block text-[11px] text-[#64748B]">{t.owner_name} • {t.city}</span>
                    </td>
                    <td className="px-4 py-3">{plan?.name ?? sub?.plan_code}</td>
                    <td className="px-4 py-3">
                      <Badge variant={sub?.status === 'active' ? 'success' : sub?.status === 'trial' ? 'info' : 'danger'}>
                        {sub?.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">{formatDateIN(sub?.current_period_end)}</td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          adminUpdateSubscription(t.id, sub?.status ?? 'trial', undefined, 7);
                          toast.success(`Extended trial/period by 7 days for ${t.name}`);
                        }}
                      >
                        +7d Trial
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const nextStatus: Subscription['status'] = sub?.status === 'suspended' ? 'active' : 'suspended';
                          adminUpdateSubscription(t.id, nextStatus);
                          toast.info(`${t.name} marked ${nextStatus}`);
                        }}
                      >
                        {sub?.status === 'suspended' ? 'Activate' : 'Suspend'}
                      </Button>
                      <select
                        aria-label={`Change plan for ${t.name}`}
                        value={sub?.plan_code}
                        onChange={(e) => {
                          adminUpdateSubscription(t.id, 'active', e.target.value as PlanCode);
                          toast.success(`Plan updated for ${t.name}`);
                        }}
                        className="h-8 px-2 border border-[#E2E8F0] rounded text-xs"
                      >
                        {plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function PlanEditorCard({
  plan,
  onSave,
}: {
  plan: Plan;
  onSave: (planCode: PlanCode, patch: Partial<Plan>) => Promise<{ ok: boolean; error?: string }>;
}) {
  const resolveFeatures = (p: Plan): PlanFeatureFlags => ({
    ...getDefaultPlanFeatureFlags(p.code),
    ...(p.features ?? {}),
  });

  const [draft, setDraft] = useState<Plan>(plan);
  const [featureDraft, setFeatureDraft] = useState<PlanFeatureFlags>(() => resolveFeatures(plan));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(plan);
    setFeatureDraft(resolveFeatures(plan));
  }, [plan]);

  const originalFeatures = resolveFeatures(plan);
  const featuresDirty = (Object.keys(originalFeatures) as PlanFeatureKey[]).some(
    (k) => featureDraft[k] !== originalFeatures[k]
  );

  const isDirty =
    draft.name !== plan.name ||
    draft.description !== plan.description ||
    draft.monthly_price !== plan.monthly_price ||
    draft.yearly_price !== plan.yearly_price ||
    draft.trial_days !== plan.trial_days ||
    draft.grace_period_days !== plan.grace_period_days ||
    draft.max_customers !== plan.max_customers ||
    draft.max_monthly_orders !== plan.max_monthly_orders ||
    draft.max_staff_seats !== plan.max_staff_seats ||
    draft.is_active !== plan.is_active ||
    featuresDirty;

  const annualSavings = draft.monthly_price * 12 - draft.yearly_price;

  const handleSave = async () => {
    if (!draft.name.trim()) {
      toast.error('Plan name cannot be empty.');
      return;
    }
    if (draft.monthly_price < 0 || draft.yearly_price < 0) {
      toast.error('Prices cannot be negative.');
      return;
    }
    if (draft.trial_days < 0 || draft.grace_period_days < 0) {
      toast.error('Trial and grace days cannot be negative.');
      return;
    }
    if (draft.max_customers < 1 || draft.max_monthly_orders < 1 || draft.max_staff_seats < 1) {
      toast.error('Limits must be at least 1.');
      return;
    }

    setSaving(true);
    try {
      const res = await onSave(plan.code, {
        name: draft.name.trim(),
        description: draft.description.trim(),
        monthly_price: Number(draft.monthly_price),
        yearly_price: Number(draft.yearly_price),
        trial_days: Number(draft.trial_days),
        grace_period_days: Number(draft.grace_period_days),
        max_customers: Number(draft.max_customers),
        max_monthly_orders: Number(draft.max_monthly_orders),
        max_staff_seats: Number(draft.max_staff_seats),
        is_active: draft.is_active,
        features: featureDraft,
      });
      if (res.ok) {
        toast.success(
          `${draft.name} updated — synced automatically to Supplier Portal & Landing Page.`
        );
      } else {
        toast.error(res.error ?? 'Failed to save plan changes.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className={`p-5 space-y-4 text-xs ${isDirty ? 'border-[#15803D] ring-1 ring-[#15803D]/20' : ''}`}>
      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#F1F5F9] pb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-[#0F172A]">{draft.name}</h3>
          <Badge>{plan.code}</Badge>
          {isDirty && <Badge variant="warning">Unsaved</Badge>}
        </div>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334155] cursor-pointer">
          <input
            type="checkbox"
            checked={draft.is_active}
            onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
            className="h-4 w-4 rounded accent-[#15803D]"
          />
          Active on site
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <span className="text-[#475569] font-medium block mb-1">Plan Name</span>
          <input
            type="text"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className="w-full h-8 px-2.5 border border-[#CBD5E1] rounded-md text-[#0F172A]"
          />
        </div>
        <div>
          <span className="text-[#475569] font-medium block mb-1">Description</span>
          <input
            type="text"
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            className="w-full h-8 px-2.5 border border-[#CBD5E1] rounded-md text-[#0F172A]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div>
          <span className="text-[#475569] font-medium block mb-1">Monthly (₹)</span>
          <input
            type="number"
            min={0}
            value={draft.monthly_price}
            onChange={(e) => setDraft({ ...draft, monthly_price: Number(e.target.value) })}
            className="w-full h-8 px-2 border border-[#CBD5E1] rounded-md font-mono text-[#0F172A]"
          />
        </div>
        <div>
          <span className="text-[#475569] font-medium block mb-1">Yearly (₹)</span>
          <input
            type="number"
            min={0}
            value={draft.yearly_price}
            onChange={(e) => setDraft({ ...draft, yearly_price: Number(e.target.value) })}
            className="w-full h-8 px-2 border border-[#CBD5E1] rounded-md font-mono text-[#0F172A]"
          />
        </div>
        <div>
          <span className="text-[#475569] font-medium block mb-1">Trial Days</span>
          <input
            type="number"
            min={0}
            value={draft.trial_days}
            onChange={(e) => setDraft({ ...draft, trial_days: Number(e.target.value) })}
            className="w-full h-8 px-2 border border-[#CBD5E1] rounded-md font-mono text-[#0F172A]"
          />
        </div>
        <div>
          <span className="text-[#475569] font-medium block mb-1">Grace Days</span>
          <input
            type="number"
            min={0}
            value={draft.grace_period_days}
            onChange={(e) => setDraft({ ...draft, grace_period_days: Number(e.target.value) })}
            className="w-full h-8 px-2 border border-[#CBD5E1] rounded-md font-mono text-[#0F172A]"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <span className="text-[#475569] font-medium block mb-1">Max Customers</span>
          <input
            type="number"
            min={1}
            value={draft.max_customers}
            onChange={(e) => setDraft({ ...draft, max_customers: Number(e.target.value) })}
            className="w-full h-8 px-2 border border-[#CBD5E1] rounded-md font-mono text-[#0F172A]"
          />
        </div>
        <div>
          <span className="text-[#475569] font-medium block mb-1">Max Orders / mo</span>
          <input
            type="number"
            min={1}
            value={draft.max_monthly_orders}
            onChange={(e) => setDraft({ ...draft, max_monthly_orders: Number(e.target.value) })}
            className="w-full h-8 px-2 border border-[#CBD5E1] rounded-md font-mono text-[#0F172A]"
          />
        </div>
        <div>
          <span className="text-[#475569] font-medium block mb-1">Max Staff Seats</span>
          <input
            type="number"
            min={1}
            value={draft.max_staff_seats}
            onChange={(e) => setDraft({ ...draft, max_staff_seats: Number(e.target.value) })}
            className="w-full h-8 px-2 border border-[#CBD5E1] rounded-md font-mono text-[#0F172A]"
          />
        </div>
      </div>

      <div className="pt-2 border-t border-[#F1F5F9] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
              Configurable Module Entitlements
            </p>
            <Badge variant="success">
              {Object.values(featureDraft).filter(Boolean).length} / {PLAN_FEATURE_META.length} enabled
            </Badge>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                setFeatureDraft(
                  PLAN_FEATURE_META.reduce(
                    (acc, f) => ({ ...acc, [f.key]: true }),
                    {} as PlanFeatureFlags
                  )
                )
              }
              className="text-[10px] font-semibold px-2 py-1 rounded border border-[#CBD5E1] text-[#15803D] hover:bg-emerald-50"
            >
              Enable All
            </button>
            <button
              type="button"
              onClick={() => setFeatureDraft(getDefaultPlanFeatureFlags(plan.code))}
              className="text-[10px] font-semibold px-2 py-1 rounded border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9]"
            >
              Plan Defaults
            </button>
            <button
              type="button"
              onClick={() =>
                setFeatureDraft(
                  PLAN_FEATURE_META.reduce(
                    (acc, f) => ({ ...acc, [f.key]: false }),
                    {} as PlanFeatureFlags
                  )
                )
              }
              className="text-[10px] font-semibold px-2 py-1 rounded border border-[#CBD5E1] text-[#DC2626] hover:bg-red-50"
            >
              Disable All
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {PLAN_FEATURE_CATEGORIES.map((category) => {
            const catFeatures = PLAN_FEATURE_META.filter((f) => f.category === category);
            return (
              <div key={category} className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#475569] bg-[#F8FAFC] px-2 py-1 rounded border border-[#E2E8F0]">
                  {category}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {catFeatures.map((feat) => (
                    <label
                      key={feat.key}
                      className={`flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                        featureDraft[feat.key]
                          ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/70'
                          : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={featureDraft[feat.key]}
                        onChange={(e) =>
                          setFeatureDraft({ ...featureDraft, [feat.key]: e.target.checked })
                        }
                        className="mt-0.5 h-4 w-4 rounded accent-[#15803D]"
                      />
                      <span className="leading-tight flex-1 min-w-0">
                        <span className="flex items-start justify-between gap-2">
                          <span className="font-medium text-[#0F172A]">{feat.label}</span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 uppercase tracking-wide ${
                              featureDraft[feat.key]
                                ? 'bg-emerald-100 text-[#15803D]'
                                : 'bg-slate-100 text-[#64748B]'
                            }`}
                          >
                            {featureDraft[feat.key] ? 'ON' : 'OFF'}
                          </span>
                        </span>
                        <span className="block text-[10px] text-[#64748B] mt-0.5">{feat.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {plan.code !== 'trial' && (
        <p className="text-[11px] text-[#64748B]">
          Annual savings preview:{' '}
          <strong className={annualSavings >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'}>
            {formatINR(annualSavings)}
          </strong>{' '}
          (Effective {formatINR(Math.round(draft.yearly_price / 12))}/month)
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
        <Button
          size="sm"
          variant="outline"
          disabled={!isDirty || saving}
          onClick={() => {
            setDraft(plan);
            setFeatureDraft(resolveFeatures(plan));
          }}
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </Button>
        <Button
          size="sm"
          disabled={!isDirty || saving}
          onClick={() => void handleSave()}
        >
          <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>
    </Card>
  );
}

export function PlatformPlansPage() {
  const { plans, adminUpdatePlan } = useAppStore();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Subscription Plans &amp; Limits</h1>
          <p className="text-xs text-[#64748B]">
            Full Super Admin control — choose exactly which of the {PLAN_FEATURE_META.length} features belong in each plan.
            Changes sync live to Supplier Portal, Subscription Page, Landing Page &amp; Pricing Page.
          </p>
        </div>
        <Badge variant="success">{PLAN_FEATURE_META.length} Configurable Modules Synced Live</Badge>
      </div>

      {/* Quick Side-by-Side Feature Access Matrix */}
      <Card className="overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
          <p className="text-xs font-semibold text-[#0F172A]">Live Feature Access Matrix (All Plans)</p>
          <p className="text-[10px] text-[#64748B]">Mirrors Supplier Portal &amp; Landing Page</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
              <tr>
                <th className="px-3 py-2 font-semibold">Module / Feature</th>
                <th className="px-3 py-2 font-semibold">Category</th>
                {plans.map((p) => (
                  <th key={p.code} className="px-3 py-2 font-semibold text-center uppercase">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {PLAN_FEATURE_META.map((feat) => (
                <tr key={feat.key} className="hover:bg-[#F8FAFC]">
                  <td className="px-3 py-1.5 font-medium text-[#0F172A]">{feat.label}</td>
                  <td className="px-3 py-1.5 text-[#64748B]">{feat.category}</td>
                  {plans.map((p) => {
                    const enabled = resolvePlanFeatureFlags(p.code, p)[feat.key];
                    return (
                      <td key={p.code} className="px-3 py-1.5 text-center">
                        {enabled ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] inline" />
                        ) : (
                          <Minus className="w-3.5 h-3.5 text-[#CBD5E1] inline" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid xl:grid-cols-2 gap-4">
        {plans.map((p) => (
          <PlanEditorCard key={p.id} plan={p} onSave={adminUpdatePlan} />
        ))}
      </div>
    </div>
  );
}

export function PlatformAuditPage() {
  const { auditLogs } = useAppStore();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const visibleLogs = paginateSlice(auditLogs, page, pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Platform Audit Logs</h1>
        <p className="text-xs text-[#64748B]">Immutable security and privileged operation trail</p>
      </div>
      {/* Mobile Audit Cards */}
      <div className="md:hidden space-y-2.5">
        {visibleLogs.map((a) => (
          <MobileDataCard
            key={a.id}
            title={a.action}
            subtitle={`${a.actor_name} • ${formatDateTimeIN(a.created_at)}`}
            fields={[{ label: 'Entity', value: a.entity_type }]}
          />
        ))}
        <Card className="overflow-hidden">
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={auditLogs.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
            <tr><th className="px-4 py-3">Timestamp</th><th className="px-4 py-3">Actor</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {visibleLogs.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2.5">{formatDateTimeIN(a.created_at)}</td>
                <td className="px-4 py-2.5 font-medium">{a.actor_name}</td>
                <td className="px-4 py-2.5 font-mono text-[#15803D] flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" /> {a.action}</td>
                <td className="px-4 py-2.5">{a.entity_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={auditLogs.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>
    </div>
  );
}
