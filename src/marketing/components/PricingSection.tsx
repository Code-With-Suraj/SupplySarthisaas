import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Minus } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { formatINR } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface PricingSectionProps {
  onOpenDemo: (planName?: string) => void;
}

export function PricingSection({ onOpenDemo }: PricingSectionProps) {
  const [yearly, setYearly] = useState(false);
  const plans = useAppStore((s) => s.plans);

  const trialPlan = plans.find((p) => p.code === 'trial');
  const paidPlans = plans.filter((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;

  function handleCycleChange(nextYearly: boolean) {
    setYearly(nextYearly);
    trackMarketingEvent('billing_cycle_change', { cycle: nextYearly ? 'yearly' : 'monthly' });
  }

  return (
    <section id="pricing" className="bg-white py-16 sm:py-24 border-b border-[#E2E8F0]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Pricing Plans
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
              Simple Pricing for Growing Supply Businesses
            </h2>
            <p className="mt-3 text-base text-[#475569]">
              Choose a plan that fits your customer base and monthly supply operations. All plans
              begin with a {trialDays}-day free trial.
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing cycle"
            className="inline-flex self-start rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-1"
          >
            <button
              type="button"
              id="billing-toggle-monthly"
              aria-pressed={!yearly}
              onClick={() => handleCycleChange(false)}
              className={`rounded-md px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                !yearly
                  ? 'bg-[#15803D] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              id="billing-toggle-yearly"
              aria-pressed={yearly}
              onClick={() => handleCycleChange(true)}
              className={`rounded-md px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                yearly
                  ? 'bg-[#15803D] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Yearly
            </button>
          </div>
        </div>

        <div id="pricing-plans-cards" className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {paidPlans.map((plan) => {
            const isRecommended = plan.code === 'growth';
            const features = getPlanFeatures(plan.code, plan);
            const annualSavings = plan.monthly_price * 12 - plan.yearly_price;
            const effectiveMonthly = Math.round(plan.yearly_price / 12);

            return (
              <div
                key={plan.id}
                id={`pricing-card-${plan.code}`}
                className={`relative flex flex-col rounded-[14px] p-6 sm:p-7 ${
                  isRecommended
                    ? 'border-2 border-[#15803D] bg-white shadow-lg'
                    : 'border border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-[#0F172A]">{plan.name}</h3>
                  {isRecommended && (
                    <span className="rounded-full bg-[#DCFCE7] border border-[#BBF7D0] px-2.5 py-0.5 text-[11px] font-semibold text-[#14532D]">
                      Recommended
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-[#475569]">{plan.description}</p>

                <div className="my-6">
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-4xl font-bold text-[#0F172A] tabular-nums">
                      {formatINR(yearly ? plan.yearly_price : plan.monthly_price)}
                    </span>
                    <span className="text-sm text-[#64748B]">/{yearly ? 'year' : 'month'}</span>
                  </div>
                  {yearly ? (
                    <p className="mt-1.5 text-xs font-semibold text-[#15803D]">
                      Effective {formatINR(effectiveMonthly)}/month &bull; Save {formatINR(annualSavings)}/year
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#64748B]">
                      Yearly billing: {formatINR(plan.yearly_price)}/year (Save {formatINR(annualSavings)})
                    </p>
                  )}
                </div>

                <ul className="flex-1 space-y-2.5 text-sm text-[#334155] border-t border-[#E2E8F0] pt-5 mb-7">
                  <li className="flex items-center gap-2 font-medium text-[#0F172A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    Up to {plan.max_customers} customers
                  </li>
                  <li className="flex items-center gap-2 font-medium text-[#0F172A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    Up to {plan.max_monthly_orders.toLocaleString('en-IN')} monthly orders
                  </li>
                  <li className="flex items-center gap-2 font-medium text-[#0F172A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    Up to {plan.max_staff_seats} staff {plan.max_staff_seats === 1 ? 'seat' : 'seats'}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    Customer-wise pricing &amp; GST billing
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    Customer portal, challans &amp; ledger
                  </li>
                  <li className={`flex items-center gap-2 ${features.digitalPod ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.digitalPod ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Digital Proof of Delivery (POD)
                  </li>
                  <li className={`flex items-center gap-2 ${features.deliveryRateOverride ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.deliveryRateOverride ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Delivery-Time Rate Change
                  </li>
                  <li className={`flex items-center gap-2 ${features.manualInvoice ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.manualInvoice ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Manual Invoice Generation
                  </li>
                  <li className={`flex items-center gap-2 ${features.smartProcurement ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.smartProcurement ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Smart Procurement Planning
                  </li>
                  <li className={`flex items-center gap-2 ${features.procurementPdf ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.procurementPdf ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Professional Procurement PDF
                  </li>
                  <li className={`flex items-center gap-2 ${features.automaticPaymentRecovery ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.automaticPaymentRecovery ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Automatic Payment Recovery
                  </li>
                  <li className={`flex items-center gap-2 ${features.customerProfitability ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.customerProfitability ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Customer-wise Actual Profitability
                  </li>
                  <li className={`flex items-center gap-2 ${features.ewayBill ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.ewayBill ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    E-Way Bill Generation
                  </li>
                  <li className={`flex items-center gap-2 ${features.gstr1Export ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.gstr1Export ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    GSTR-1 Export &amp; Validation
                  </li>
                  <li className={`flex items-center gap-2 ${features.procurementStock ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.procurementStock ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Procurement &amp; Stock module
                  </li>
                  <li className={`flex items-center gap-2 ${features.inventoryControl ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.inventoryControl ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Inventory &amp; Stock Control
                  </li>
                  <li className={`flex items-center gap-2 ${features.siteWisePricing ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.siteWisePricing ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Site-wise dynamic pricing
                  </li>
                  <li className={`flex items-center gap-2 ${features.tallyExport ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.tallyExport ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Tally XML export
                  </li>
                  <li className={`flex items-center gap-2 ${features.advancedAnalytics ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.advancedAnalytics ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Advanced Analytics
                  </li>
                  <li className={`flex items-center gap-2 ${features.auditLogs ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.auditLogs ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Audit Logs
                  </li>
                </ul>

                <div className="space-y-2">
                  <Link
                    to="/onboarding"
                    id={`cta-pricing-${plan.code}`}
                    onClick={() => trackMarketingEvent('plan_selected', { plan: plan.code, cycle: yearly ? 'yearly' : 'monthly' })}
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                      isRecommended
                        ? 'bg-[#15803D] text-white hover:bg-[#14532D]'
                        : 'border border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#15803D] hover:text-[#15803D]'
                    }`}
                  >
                    Start {trialDays}-Day Free Trial
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      trackMarketingEvent('plan_selected', { plan: plan.code, action: 'demo' });
                      onOpenDemo(`${plan.name} (${yearly ? 'Yearly' : 'Monthly'})`);
                    }}
                    className="w-full py-1.5 text-xs font-semibold text-[#475569] hover:text-[#15803D] transition-colors"
                  >
                    Request Demo for {plan.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-xs text-[#64748B]">
          Note: The {trialDays}-day free trial supports up to {trialPlan?.max_customers ?? 25} customers,{' '}
          {trialPlan?.max_monthly_orders ?? 300} monthly orders, and {trialPlan?.max_staff_seats ?? 2} staff seats.
          Plan pricing, limits, and module availability sync automatically from platform configuration.
        </p>
      </div>
    </section>
  );
}

