import { Activity, Building2, CreditCard, Users } from 'lucide-react';
import { Badge, Button, Card, StatCard } from '@/components/ui/primitives';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { PlanCode, Subscription } from '@/types/database';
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

export function PlatformPlansPage() {
  const { plans, adminUpdatePlan } = useAppStore();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Subscription Plans & Limits</h1>
        <p className="text-xs text-[#64748B]">Configure pricing, customer limits, order limits, and staff seats</p>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {plans.map((p) => (
          <Card key={p.id} className="p-5 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">{p.name}</h3>
              <Badge>{p.code}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[#64748B] block">Monthly Price (₹)</span>
                <input
                  type="number"
                  defaultValue={p.monthly_price}
                  onBlur={(e) => {
                    adminUpdatePlan(p.code, { monthly_price: Number(e.target.value) });
                    toast.success(`Updated ${p.name} monthly price`);
                  }}
                  className="mt-1 w-full h-8 px-2 border border-[#E2E8F0] rounded"
                />
              </div>
              <div>
                <span className="text-[#64748B] block">Max Customers</span>
                <input
                  type="number"
                  defaultValue={p.max_customers}
                  onBlur={(e) => {
                    adminUpdatePlan(p.code, { max_customers: Number(e.target.value) });
                    toast.success(`Updated ${p.name} customer limit`);
                  }}
                  className="mt-1 w-full h-8 px-2 border border-[#E2E8F0] rounded"
                />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function PlatformAuditPage() {
  const { auditLogs } = useAppStore();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Platform Audit Logs</h1>
        <p className="text-xs text-[#64748B]">Immutable security and privileged operation trail</p>
      </div>
      {/* Mobile Audit Cards */}
      <div className="md:hidden space-y-2.5">
        {auditLogs.map((a) => (
          <MobileDataCard
            key={a.id}
            title={a.action}
            subtitle={`${a.actor_name} • ${formatDateTimeIN(a.created_at)}`}
            fields={[{ label: 'Entity', value: a.entity_type }]}
          />
        ))}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
            <tr><th className="px-4 py-3">Timestamp</th><th className="px-4 py-3">Actor</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {auditLogs.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2.5">{formatDateTimeIN(a.created_at)}</td>
                <td className="px-4 py-2.5 font-medium">{a.actor_name}</td>
                <td className="px-4 py-2.5 font-mono text-[#15803D] flex items-center gap-1.5"><Activity className="w-3.5 h-3.5" /> {a.action}</td>
                <td className="px-4 py-2.5">{a.entity_type}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
