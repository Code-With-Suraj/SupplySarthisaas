import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  Copy,
  CreditCard,
  Eye,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Save,
  Search,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, Input, Modal, Select, StatCard } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import {
  PlatformGlobalRecoveryControls,
  TenantFeatureOverridesPanel,
} from '@/platform/RecoveryFeatureControls';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import { useAppStore } from '@/services/engine';
import { Plan, PlanCode, PlanFeatureFlags, PlanFeatureKey, Subscription, Tenant } from '@/types/database';
import { getDefaultPlanFeatureFlags, PLAN_FEATURE_META } from '@/utils/planFeatures';
import { formatDateIN, formatDateTimeIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

function normalizeWhatsAppDigits(mobile?: string): string | null {
  if (!mobile) return null;
  const digits = mobile.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 11) return digits;
  return null;
}

function copyText(value: string, label: string) {
  if (!value) return;
  navigator.clipboard?.writeText(value).then(
    () => toast.success(`${label} copied`),
    () => toast.error(`Could not copy ${label.toLowerCase()}`)
  );
}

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
  const { session, tenants, subscriptions, plans, adminUpdateSubscription } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Subscription['status']>('all');
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      const sub = subscriptions.find((s) => s.tenant_id === t.id);
      const subStatus = sub?.status ?? 'trial';
      if (statusFilter !== 'all' && subStatus !== statusFilter) return false;
      if (!q) return true;
      return `${t.name} ${t.owner_name} ${t.mobile} ${t.email} ${t.city} ${t.state} ${t.gstin} ${t.business_type}`
        .toLowerCase()
        .includes(q);
    });
  }, [tenants, subscriptions, search, statusFilter]);

  const selectedSub = selectedTenant
    ? subscriptions.find((s) => s.tenant_id === selectedTenant.id)
    : undefined;
  const selectedPlan = selectedSub
    ? plans.find((p) => p.code === selectedSub.plan_code)
    : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Supplier Tenants & Subscriptions</h1>
          <p className="text-xs text-[#64748B]">
            View supplier contact details, reach out via Call / WhatsApp / Email, and manage subscriptions
          </p>
        </div>
        <Badge variant="neutral">
          Showing {filteredTenants.length} of {tenants.length} Suppliers
        </Badge>
      </div>

      {/* Search & Status Filter */}
      <Card className="p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by business, owner, phone, email, city, or GSTIN..."
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Filter by subscription status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | Subscription['status'])}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="trial">Trial</option>
            <option value="past_due">Past Due</option>
            <option value="expired">Expired</option>
            <option value="suspended">Suspended</option>
          </Select>
        </div>
      </Card>

      {/* Mobile Tenant Cards */}
      <div className="md:hidden space-y-3">
        {filteredTenants.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">
            No suppliers match your search.
          </Card>
        ) : (
          filteredTenants.map((t) => {
            const sub = subscriptions.find((s) => s.tenant_id === t.id);
            const plan = plans.find((p) => p.code === sub?.plan_code);
            const waDigits = normalizeWhatsAppDigits(t.mobile);
            return (
              <MobileDataCard
                key={t.id}
                title={t.name}
                subtitle={`${t.owner_name} • ${t.city}`}
                badge={<MobileStatusBadge status={sub?.status ?? 'trial'} />}
                fields={[
                  {
                    label: 'Mobile',
                    value: t.mobile ? (
                      <a href={`tel:${t.mobile}`} className="text-[#15803D] font-semibold">
                        {t.mobile}
                      </a>
                    ) : (
                      '—'
                    ),
                  },
                  {
                    label: 'Email',
                    value: t.email ? (
                      <a href={`mailto:${t.email}`} className="text-[#15803D] break-all">
                        {t.email}
                      </a>
                    ) : (
                      '—'
                    ),
                  },
                  { label: 'Plan', value: plan?.name ?? sub?.plan_code ?? '—' },
                  { label: 'Period End', value: formatDateIN(sub?.current_period_end) },
                ]}
                actions={
                  <div className="space-y-2 w-full">
                    <div className="grid grid-cols-3 gap-2">
                      {t.mobile ? (
                        <a
                          href={`tel:${t.mobile}`}
                          className="inline-flex items-center justify-center gap-1 h-8 rounded-lg border border-[#E2E8F0] bg-white text-[11px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#15803D]" /> Call
                        </a>
                      ) : (
                        <span className="inline-flex items-center justify-center h-8 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] text-[#94A3B8]">
                          No Phone
                        </span>
                      )}
                      {waDigits ? (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1 h-8 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[11px] font-medium text-[#15803D]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                      ) : (
                        <span className="inline-flex items-center justify-center h-8 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] text-[#94A3B8]">
                          No WA
                        </span>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-[11px]"
                        onClick={() => setSelectedTenant(t)}
                      >
                        <Eye className="w-3.5 h-3.5" /> Details
                      </Button>
                    </div>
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
                          const nextStatus: Subscription['status'] =
                            sub?.status === 'suspended'
                              ? sub.plan_code === 'trial'
                                ? 'trial'
                                : 'active'
                              : 'suspended';
                          adminUpdateSubscription(t.id, nextStatus);
                          toast.info(`${t.name} marked ${nextStatus}`);
                        }}
                      >
                        {sub?.status === 'suspended' ? 'Activate' : 'Suspend'}
                      </Button>
                    </div>
                  </div>
                }
              />
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Supplier Business</th>
                <th className="px-4 py-3 font-semibold">Contact Details</th>
                <th className="px-4 py-3 font-semibold">Plan</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Period End</th>
                <th className="px-4 py-3 font-semibold text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                    No suppliers match your search.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => {
                  const sub = subscriptions.find((s) => s.tenant_id === t.id);
                  const plan = plans.find((p) => p.code === sub?.plan_code);
                  const waDigits = normalizeWhatsAppDigits(t.mobile);
                  return (
                    <tr key={t.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-medium">
                        <button
                          type="button"
                          onClick={() => setSelectedTenant(t)}
                          className="text-left font-semibold text-[#0F172A] hover:text-[#15803D] transition-colors"
                        >
                          {t.name}
                        </button>
                        <span className="block text-[11px] text-[#64748B] font-normal">
                          {t.owner_name} • {t.city}{t.state ? `, ${t.state}` : ''}
                        </span>
                        {t.gstin && (
                          <span className="block text-[10px] font-mono text-[#94A3B8]">
                            GSTIN: {t.gstin}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          {t.mobile ? (
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-[#64748B] shrink-0" />
                              <a
                                href={`tel:${t.mobile}`}
                                className="font-medium text-[#0F172A] hover:text-[#15803D] tabular-nums"
                              >
                                {t.mobile}
                              </a>
                              {waDigits && (
                                <a
                                  href={`https://wa.me/${waDigits}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`WhatsApp ${t.name}`}
                                  className="inline-flex items-center justify-center rounded bg-[#F0FDF4] px-1.5 py-0.5 text-[10px] font-semibold text-[#15803D] border border-[#BBF7D0] hover:bg-[#DCFCE7]"
                                >
                                  <MessageCircle className="w-2.5 h-2.5 mr-0.5" /> WA
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => copyText(t.mobile, 'Mobile number')}
                                title="Copy mobile number"
                                className="text-[#94A3B8] hover:text-[#0F172A]"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#94A3B8] block">No mobile</span>
                          )}
                          {t.email ? (
                            <div className="flex items-center gap-1.5">
                              <Mail className="w-3 h-3 text-[#64748B] shrink-0" />
                              <a
                                href={`mailto:${t.email}`}
                                className="text-[#475569] hover:text-[#15803D] truncate max-w-[200px]"
                                title={t.email}
                              >
                                {t.email}
                              </a>
                              <button
                                type="button"
                                onClick={() => copyText(t.email, 'Email')}
                                title="Copy email"
                                className="text-[#94A3B8] hover:text-[#0F172A]"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#94A3B8] block">No email</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{plan?.name ?? sub?.plan_code}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={sub?.status === 'active' ? 'success' : sub?.status === 'trial' ? 'info' : 'danger'}>
                          {sub?.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(sub?.current_period_end)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedTenant(t)}
                          title="View full supplier contact details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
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
                            const nextStatus: Subscription['status'] =
                              sub?.status === 'suspended'
                                ? sub.plan_code === 'trial'
                                  ? 'trial'
                                  : 'active'
                                : 'suspended';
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
                            const nextPlan = e.target.value as PlanCode;
                            const nextStatus: Subscription['status'] = nextPlan === 'trial' ? 'trial' : 'active';
                            adminUpdateSubscription(t.id, nextStatus, nextPlan);
                            toast.success(`Plan updated for ${t.name}`);
                          }}
                          className="h-8 px-2 border border-[#E2E8F0] rounded text-xs"
                        >
                          {plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Full Supplier Contact Details Modal */}
      <Modal
        open={Boolean(selectedTenant)}
        onClose={() => setSelectedTenant(null)}
        title={selectedTenant ? `${selectedTenant.name} — Contact Details` : 'Supplier Contact Details'}
      >
        {selectedTenant && (() => {
          const waDigits = normalizeWhatsAppDigits(selectedTenant.mobile);
          const fullAddress = [
            selectedTenant.address,
            selectedTenant.city,
            selectedTenant.state,
            selectedTenant.pin_code ? `- ${selectedTenant.pin_code}` : '',
          ]
            .filter(Boolean)
            .join(', ');

          return (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{selectedTenant.name}</p>
                  <p className="text-[#64748B]">
                    {selectedTenant.business_type} • Joined {formatDateIN(selectedTenant.created_at)}
                  </p>
                </div>
                <Badge variant={selectedSub?.status === 'active' ? 'success' : selectedSub?.status === 'trial' ? 'info' : 'danger'}>
                  {selectedPlan?.name ?? selectedSub?.plan_code ?? '—'} ({selectedSub?.status ?? 'trial'})
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[11px]">Owner / Contact Person</span>
                  <span className="font-semibold text-[#0F172A] mt-0.5 block">
                    {selectedTenant.owner_name || '—'}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[#64748B] block text-[11px]">GSTIN / PAN</span>
                  <span className="font-mono font-semibold text-[#0F172A] mt-0.5 block">
                    {selectedTenant.gstin || 'Unregistered'}
                    {selectedTenant.pan ? ` • ${selectedTenant.pan}` : ''}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Phone className="w-4 h-4 text-[#15803D] shrink-0" />
                    <div>
                      <span className="text-[#64748B] block text-[10px]">Mobile Number</span>
                      <span className="font-semibold text-[#0F172A] tabular-nums">
                        {selectedTenant.mobile || 'Not provided'}
                      </span>
                    </div>
                  </div>
                  {selectedTenant.mobile && (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${selectedTenant.mobile}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-[#E2E8F0] font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                      >
                        <Phone className="w-3 h-3 text-[#15803D]" /> Call
                      </a>
                      {waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#15803D] font-medium text-white hover:bg-[#14532D]"
                        >
                          <MessageCircle className="w-3 h-3" /> WhatsApp
                        </a>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyText(selectedTenant.mobile, 'Mobile number')}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-[#15803D] shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[#64748B] block text-[10px]">Email Address</span>
                      <span className="font-semibold text-[#0F172A] break-all">
                        {selectedTenant.email || 'Not provided'}
                      </span>
                    </div>
                  </div>
                  {selectedTenant.email && (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`mailto:${selectedTenant.email}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-[#E2E8F0] font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
                      >
                        <Mail className="w-3 h-3 text-[#15803D]" /> Email
                      </a>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copyText(selectedTenant.email, 'Email')}
                      >
                        <Copy className="w-3 h-3" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[#64748B] block text-[10px]">Business Address</span>
                    <span className="text-[#0F172A] font-medium">
                      {fullAddress || 'Not provided'}
                    </span>
                  </div>
                </div>
              </div>

              <TenantFeatureOverridesPanel
                tenant={selectedTenant}
                subscription={selectedSub}
                plan={selectedPlan}
                actorName={session?.user.full_name ?? 'Platform Admin'}
              />

              <div className="flex justify-end pt-2 border-t border-[#E2E8F0]">
                <Button variant="outline" onClick={() => setSelectedTenant(null)}>
                  Close
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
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
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastSavedInfo, setLastSavedInfo] = useState<{ at: string; by: string } | null>(null);
  const actorName = useAppStore((s) => s.session?.user.full_name ?? 'Platform Admin');
  const logFeatureAudit = useRecoveryStore((s) => s.logFeatureAudit);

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
        // Log feature entitlement changes to the audit trail
        const changedKeys = (Object.keys(originalFeatures) as PlanFeatureKey[]).filter(
          (k) => featureDraft[k] !== originalFeatures[k]
        );
        for (const k of changedKeys) {
          logFeatureAudit({
            scope: 'plan',
            target_id: plan.code,
            feature_key: k,
            previous_value: originalFeatures[k] ? 'enabled' : 'disabled',
            new_value: featureDraft[k] ? 'enabled' : 'disabled',
            actor_name: actorName,
          });
        }
        setLastSavedInfo({ at: new Date().toISOString(), by: actorName });
        setConfirmOpen(false);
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

      <div className="pt-2 border-t border-[#F1F5F9] space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
          Configurable Module Entitlements
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PLAN_FEATURE_META.map((feat) => (
            <label
              key={feat.key}
              className="flex items-start gap-2 p-2 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={featureDraft[feat.key]}
                onChange={(e) =>
                  setFeatureDraft({ ...featureDraft, [feat.key]: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded accent-[#15803D]"
              />
              <span className="leading-tight">
                <span className="block font-medium text-[#0F172A]">{feat.label}</span>
                <span className="block text-[10px] text-[#64748B]">{feat.description}</span>
              </span>
            </label>
          ))}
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

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
        <div className="text-[10px] text-[#64748B]">
          {lastSavedInfo
            ? `Last modified ${formatDateTimeIN(lastSavedInfo.at)} by ${lastSavedInfo.by}`
            : 'Changes sync dynamically to supplier sidebar, routes & pricing.'}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={saving}
            onClick={() => {
              setFeatureDraft(getDefaultPlanFeatureFlags(plan.code));
              toast.info(`Loaded default feature flags for ${plan.name}. Click Save to apply.`);
            }}
          >
            Restore Defaults
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!isDirty || saving}
            onClick={() => {
              setDraft(plan);
              setFeatureDraft(resolveFeatures(plan));
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Cancel
          </Button>
          <Button
            size="sm"
            disabled={!isDirty || saving}
            onClick={() => (featuresDirty ? setConfirmOpen(true) : void handleSave())}
          >
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={`Confirm Feature Changes — ${draft.name}`}
      >
        <div className="space-y-4 text-xs">
          <p className="text-[#475569]">
            These feature entitlement changes will immediately update supplier sidebars, dashboard
            widgets, module routes, report exports, and automated reminder eligibility for all{' '}
            <strong className="uppercase">{plan.code}</strong> tenants. Existing historical data is
            always preserved.
          </p>
          <div className="rounded-lg border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
            {(Object.keys(originalFeatures) as PlanFeatureKey[])
              .filter((k) => featureDraft[k] !== originalFeatures[k])
              .map((k) => (
                <div key={k} className="px-3 py-2 flex items-center justify-between">
                  <span className="font-mono text-[#0F172A]">{k}</span>
                  <span>
                    <Badge variant={originalFeatures[k] ? 'success' : 'neutral'}>
                      {originalFeatures[k] ? 'ON' : 'OFF'}
                    </Badge>{' '}
                    →{' '}
                    <Badge variant={featureDraft[k] ? 'success' : 'danger'}>
                      {featureDraft[k] ? 'ON' : 'OFF'}
                    </Badge>
                  </span>
                </div>
              ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button disabled={saving} onClick={() => void handleSave()}>
              {saving ? 'Applying...' : 'Confirm & Apply'}
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}

export function PlatformPlansPage() {
  const { session, plans, adminUpdatePlan } = useAppStore();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Subscription Plans &amp; Feature Management</h1>
        <p className="text-xs text-[#64748B]">
          Changes saved here automatically update the Landing Page, Pricing Page, Plan Finder,
          Supplier Portal, Smart Payment Recovery entitlements, and checkout pricing.
        </p>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        {plans.map((p) => (
          <PlanEditorCard key={p.id} plan={p} onSave={adminUpdatePlan} />
        ))}
      </div>
      <PlatformGlobalRecoveryControls actorName={session?.user.full_name ?? 'Platform Admin'} />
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
