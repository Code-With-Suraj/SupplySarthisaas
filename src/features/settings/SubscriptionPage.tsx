import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, CreditCard, Loader2, ShieldAlert } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { getSubjectEmailUrl, getUpgradeAssistanceUrl } from '@/utils/contactLinks';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import {
  startCashfreeSubscriptionCheckout,
  verifyCashfreeSubscriptionPayment,
} from '@/services/cashfree';
import { PlanCode } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

export function SubscriptionPage() {
  const {
    session,
    dataSource,
    plans,
    subscriptions,
    customers,
    orders,
    tenantMembers,
    hasPermission,
    activateSubscriptionTest,
    hydrateSupabaseSession,
  } = useAppStore();

  const [searchParams, setSearchParams] = useSearchParams();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const [yearly, setYearly] = useState(false);
  const [busyPlan, setBusyPlan] = useState<PlanCode | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Handle Cashfree return URL redirect verification
  useEffect(() => {
    const cfOrderId = searchParams.get('cf_order_id');
    if (!cfOrderId || dataSource !== 'supabase') return;

    let active = true;
    setVerifying(true);
    verifyCashfreeSubscriptionPayment(cfOrderId)
      .then(async (res) => {
        if (!active) return;
        if (res.ok && (res.status === 'verified_and_activated' || res.status === 'already_activated')) {
          toast.success('Payment verified! Your subscription is now active.');
          await hydrateSupabaseSession();
        } else if (res.ok && res.status === 'pending') {
          toast.info('Payment is still being processed by Cashfree. Please refresh in a moment.');
        } else {
          toast.error(res.error ?? 'Could not verify Cashfree payment.');
        }
      })
      .finally(() => {
        if (!active) return;
        setVerifying(false);
        const next = new URLSearchParams(searchParams);
        next.delete('cf_order_id');
        setSearchParams(next, { replace: true });
      });

    return () => {
      active = false;
    };
  }, [dataSource, hydrateSupabaseSession, searchParams, setSearchParams]);

  if (!hasPermission('manage_subscription')) {
    return (
      <Card className="p-8 text-center">
        <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto mb-2" />
        <h2 className="text-base font-bold">Access Denied</h2>
        <p className="text-xs text-[#64748B] mt-1">
          Only authorized business owners/admins can access subscription settings.
        </p>
      </Card>
    );
  }

  const sub = subscriptions.find((s) => s.tenant_id === tenantId);
  const currentPlan = plans.find((p) => p.code === sub?.plan_code);
  const custCount = customers.filter((c) => c.tenant_id === tenantId).length;
  const orderCount = orders.filter((o) => o.tenant_id === tenantId).length;
  const staffCount = tenantMembers.filter((m) => m.tenant_id === tenantId).length;

  const isLiveSupabase = dataSource === 'supabase';

  const handleCheckout = async (planCode: PlanCode) => {
    const cycle: 'monthly' | 'yearly' = yearly ? 'yearly' : 'monthly';

    if (!isLiveSupabase) {
      const eventId = `cf_evt_test_${tenantId}_${planCode}_${yearly ? 'yr' : 'mo'}_${Date.now()}`;
      const res = activateSubscriptionTest(tenantId, planCode, cycle, eventId);
      if (res.ok) {
        toast.success(`Demo/Test mode: activated ${planCode.toUpperCase()} (${cycle}) plan.`);
      }
      return;
    }

    setBusyPlan(planCode);
    try {
      const checkout = await startCashfreeSubscriptionCheckout({
        tenantId,
        planCode,
        billingCycle: cycle,
      });

      if (!checkout.ok) {
        toast.error(checkout.error ?? 'Cashfree checkout could not be started.');
        return;
      }

      if (checkout.cfOrderId) {
        setVerifying(true);
        const verification = await verifyCashfreeSubscriptionPayment(checkout.cfOrderId);
        if (
          verification.ok &&
          (verification.status === 'verified_and_activated' ||
            verification.status === 'already_activated')
        ) {
          toast.success(`Payment verified via Cashfree! ${planCode.toUpperCase()} plan activated.`);
          await hydrateSupabaseSession();
        } else if (verification.ok && verification.status === 'pending') {
          toast.info('Payment pending confirmation. Subscription will auto-activate via webhook.');
        } else {
          toast.error(verification.error ?? 'Payment verification failed.');
        }
      }
    } finally {
      setBusyPlan(null);
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Subscription &amp; Usage</h1>
          <p className="text-xs text-[#64748B]">
            Manage your SupplySarthi SaaS plan and secure Cashfree billing
          </p>
        </div>
        <div className="inline-flex bg-white border border-[#E2E8F0] p-1 rounded-lg">
          <button
            onClick={() => setYearly(false)}
            className={`px-3 py-1 text-xs font-medium rounded ${!yearly ? 'bg-[#15803D] text-white' : 'text-[#64748B]'}`}
          >
            Monthly
          </button>
          <button
            onClick={() => setYearly(true)}
            className={`px-3 py-1 text-xs font-medium rounded ${yearly ? 'bg-[#15803D] text-white' : 'text-[#64748B]'}`}
          >
            Yearly
          </button>
        </div>
      </div>

      {verifying && (
        <Card className="p-4 flex items-center gap-2.5 text-xs font-medium text-[#14532D] bg-[#F0FDF4] border-[#BBF7D0]">
          <Loader2 className="w-4 h-4 animate-spin text-[#15803D]" />
          Verifying payment status with Cashfree...
        </Card>
      )}

      {sub && currentPlan && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-[#64748B]">Current Plan</p>
              <h2 className="text-lg font-bold text-[#0F172A] flex items-center gap-2">
                {currentPlan.name}
                <Badge
                  variant={
                    sub.status === 'active'
                      ? 'success'
                      : sub.status === 'trial'
                      ? 'info'
                      : 'danger'
                  }
                >
                  {sub.status}
                </Badge>
              </h2>
            </div>
            <p className="text-xs text-[#64748B]">Valid until: {formatDateIN(sub.current_period_end)}</p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            {[
              { label: 'Customers', used: custCount, max: currentPlan.max_customers },
              { label: 'Orders', used: orderCount, max: currentPlan.max_monthly_orders },
              { label: 'Staff Seats', used: staffCount, max: currentPlan.max_staff_seats },
            ].map((u) => {
              const pct = Math.min(100, Math.round((u.used / Math.max(1, u.max)) * 100));
              return (
                <div key={u.label} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="flex justify-between font-medium mb-1.5">
                    <span>{u.label}</span>
                    <span className="tabular-nums">
                      {u.used} / {u.max}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div className="h-full bg-[#15803D]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="grid md:grid-cols-3 gap-5">
        {plans
          .filter((p) => p.code !== 'trial')
          .map((plan) => {
            const isCurrent = sub?.plan_code === plan.code;
            const isBusy = busyPlan === plan.code;
            return (
              <Card
                key={plan.id}
                className={`p-5 flex flex-col ${isCurrent ? 'border-2 border-[#15803D]' : ''}`}
              >
                <h3 className="text-base font-bold">{plan.name}</h3>
                <p className="text-xs text-[#64748B] mt-1">{plan.description}</p>
                <div className="my-4">
                  <span className="text-2xl font-bold tabular-nums">
                    {formatINR(yearly ? plan.yearly_price : plan.monthly_price)}
                  </span>
                  <span className="text-xs text-[#64748B]">/{yearly ? 'year' : 'month'}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#475569] flex-1 mb-5">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" /> {plan.max_customers} Customers
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" /> {plan.max_monthly_orders} Orders/month
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" /> {plan.max_staff_seats} Staff Seats
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                    {plan.code === 'starter'
                      ? 'Customer-wise Pricing only'
                      : 'Customer & Site-wise Dynamic Pricing'}
                  </li>
                  {plan.code !== 'starter' ? (
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" /> Inventory &amp; Stock Control included
                    </li>
                  ) : (
                    <li className="flex items-center gap-1.5 text-[#94A3B8]">
                      <span className="w-3.5 text-center font-bold">—</span> No Site-wise Pricing / Inventory Control
                    </li>
                  )}
                </ul>
                <Button
                  variant={isCurrent ? 'outline' : 'primary'}
                  disabled={isBusy || verifying}
                  onClick={() => void handleCheckout(plan.code)}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Opening Cashfree...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-3.5 h-3.5" />
                      {isLiveSupabase
                        ? isCurrent
                          ? 'Renew with Cashfree'
                          : 'Pay with Cashfree'
                        : isCurrent
                        ? 'Renew (Demo Mode)'
                        : 'Select & Pay (Demo Mode)'}
                    </>
                  )}
                </Button>
              </Card>
            );
          })}
      </div>

      <Card className="p-5 flex flex-wrap items-center justify-between gap-4 bg-[#F0FDF4] border-[#BBF7D0]">
        <div className="text-xs space-y-1">
          <p className="text-sm font-bold text-[#052E16]">Need help with upgrades or renewals?</p>
          <p className="text-[#14532D]">
            Contact {BRAND.productName} Support ({BRAND.contact.phoneDisplay} &middot; {BRAND.contact.email}).{' '}
            <Link to="/refund-policy" className="underline font-medium">
              Refund Policy
            </Link>{' '}
            &middot;{' '}
            <Link to="/terms-and-conditions" className="underline font-medium">
              Terms
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={getUpgradeAssistanceUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D]"
          >
            WhatsApp Support
          </a>
          <a
            href={getSubjectEmailUrl('subscription')}
            className="rounded-lg border border-[#BBF7D0] bg-white px-4 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7]"
          >
            Email Billing Help
          </a>
        </div>
      </Card>
    </div>
  );
}
