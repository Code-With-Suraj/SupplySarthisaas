import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Loader2, ShieldAlert } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { getSubjectEmailUrl, getUpgradeAssistanceUrl } from '@/utils/contactLinks';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { startRazorpaySubscriptionCheckout } from '@/services/razorpay';
import { PlanCode } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { getPlanFeatures, PLAN_FEATURE_META } from '@/utils/planFeatures';
import { toast } from 'sonner';

export function SubscriptionPage() {
  const {
    session,
    dataSource,
    tenants,
    plans,
    subscriptions,
    customers,
    orders,
    tenantMembers,
    hasPermission,
    activateSubscriptionTest,
    hydrateSupabaseSession,
  } = useAppStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const [yearly, setYearly] = useState(false);
  const [busyPlan, setBusyPlan] = useState<PlanCode | null>(null);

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

  const tenant = tenants.find((t) => t.id === tenantId);
  const sub = subscriptions.find((s) => s.tenant_id === tenantId);
  const currentPlan = plans.find((p) => p.code === sub?.plan_code);
  const custCount = customers.filter((c) => c.tenant_id === tenantId).length;
  const orderCount = orders.filter((o) => o.tenant_id === tenantId).length;
  const staffCount = tenantMembers.filter((m) => m.tenant_id === tenantId).length;

  const isLiveSupabase = dataSource === 'supabase';

  const handleCheckout = async (planCode: PlanCode, planName: string) => {
    const cycle: 'monthly' | 'yearly' = yearly ? 'yearly' : 'monthly';

    if (!isLiveSupabase) {
      const eventId = `rzp_evt_test_${tenantId}_${planCode}_${yearly ? 'yr' : 'mo'}_${Date.now()}`;
      const res = activateSubscriptionTest(tenantId, planCode, cycle, eventId);
      if (res.ok) {
        toast.success(`Demo/Test mode: activated ${planCode.toUpperCase()} (${cycle}) plan.`);
      }
      return;
    }

    setBusyPlan(planCode);
    try {
      const result = await startRazorpaySubscriptionCheckout({
        tenantId,
        planCode,
        planName,
        billingCycle: cycle,
        prefill: {
          name: session?.user.full_name || tenant?.owner_name,
          email: session?.user.email || tenant?.email,
          contact: tenant?.mobile,
        },
      });

      if (result.ok) {
        toast.success(`Payment verified via Razorpay! ${planName} plan activated.`);
        await hydrateSupabaseSession();
      } else if (result.status === 'dismissed') {
        toast.info('Payment checkout closed.');
      } else {
        toast.error(result.error ?? 'Razorpay checkout could not be completed.');
      }
    } finally {
      setBusyPlan(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Subscription &amp; Usage</h1>
          <p className="text-xs text-[#64748B]">
            Manage your SupplySarthi SaaS plan and secure Razorpay billing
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
          .filter((p) => p.code !== 'trial' && p.is_active)
          .map((plan) => {
            const isCurrent = sub?.plan_code === plan.code;
            const isBusy = busyPlan === plan.code;
            const planFeat = getPlanFeatures(plan.code, plan);
            const featureAccessMap = {
              procurement_stock: planFeat.procurementStock,
              inventory_control: planFeat.inventoryControl,
              site_wise_pricing: planFeat.siteWisePricing,
              tally_export: planFeat.tallyExport,
              advanced_analytics: planFeat.advancedAnalytics,
              audit_logs: planFeat.auditLogs,
              digital_pod: planFeat.digitalPod,
              delivery_rate_override: planFeat.deliveryRateOverride,
              manual_invoice: planFeat.manualInvoice,
              smart_procurement: planFeat.smartProcurement,
              procurement_pdf: planFeat.procurementPdf,
              automatic_payment_recovery: planFeat.automaticPaymentRecovery,
              customer_profitability: planFeat.customerProfitability,
              eway_bill: planFeat.ewayBill,
              gstr1_export: planFeat.gstr1Export,
            };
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
                  {PLAN_FEATURE_META.map((feat) => {
                    const enabled = featureAccessMap[feat.key];
                    return (
                      <li
                        key={feat.key}
                        className={`flex items-center gap-1.5 ${enabled ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}
                      >
                        {enabled ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                        ) : (
                          <span className="w-3.5 text-center font-bold shrink-0">—</span>
                        )}
                        {feat.label}
                      </li>
                    );
                  })}
                </ul>
                <Button
                  variant={isCurrent ? 'outline' : 'primary'}
                  disabled={isBusy}
                  onClick={() => void handleCheckout(plan.code, plan.name)}
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Opening Razorpay...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-3.5 h-3.5" />
                      {isLiveSupabase
                        ? isCurrent
                          ? 'Renew with Razorpay'
                          : 'Pay with Razorpay'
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
