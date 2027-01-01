import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, CheckCircle2, ChevronDown, Minus, SlidersHorizontal } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { getPlanFeatures } from '@/utils/planFeatures';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';
import { PlanRecommender } from './PlanRecommender';
import { ROICalculator } from './ROICalculator';

interface PricingSectionProps {
  onOpenDemo: (planName?: string) => void;
}

export function PricingSection({ onOpenDemo }: PricingSectionProps) {
  const { t } = useMarketingLang();
  const [yearly, setYearly] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [showRecommender, setShowRecommender] = useState(false);
  const [showRoi, setShowRoi] = useState(false);

  const plans = useAppStore((s) => s.plans);
  const trialPlan = plans.find((p) => p.code === 'trial');
  const paidPlans = plans.filter((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;

  function handleCycleChange(nextYearly: boolean) {
    setYearly(nextYearly);
    trackMarketingEvent('billing_cycle_change', { cycle: nextYearly ? 'yearly' : 'monthly' });
    trackMarketingEvent('pricing_cycle_change', { cycle: nextYearly ? 'yearly' : 'monthly' });
  }

  return (
    <section id="pricing" className="border-b border-[#E2E8F0] bg-white py-16 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              {t('Transparent Pricing', 'स्पष्ट और किफ़ायती प्राइसिंग')}
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold tracking-[-0.025em] leading-[1.12] text-[#0F172A]">
              {t(
                'Simple Pricing for Growing Supply Businesses.',
                'बढ़ते सप्लाई बिज़नेस के लिए सरल प्राइसिंग।'
              )}
            </h2>
            <p className="mt-3 text-base text-[#475569]">
              {t(
                `Plans synced directly from platform configuration. Every plan begins with a ${trialDays}-day free trial.`,
                `हर प्लान ${trialDays}-दिन के फ्री ट्रायल के साथ शुरू होता है।`
              )}
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing cycle"
            className="inline-flex self-start rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1"
          >
            <button
              type="button"
              id="billing-toggle-monthly"
              aria-pressed={!yearly}
              onClick={() => handleCycleChange(false)}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${!yearly ? 'bg-[#047857] text-white shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
            >
              {t('Monthly', 'मासिक')}
            </button>
            <button
              type="button"
              id="billing-toggle-yearly"
              aria-pressed={yearly}
              onClick={() => handleCycleChange(true)}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${yearly ? 'bg-[#047857] text-white shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
            >
              {t('Yearly', 'वार्षिक')}
            </button>
          </div>
        </div>

        {/* 3 Pricing Cards */}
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
                className={`relative flex flex-col rounded-[22px] p-6 sm:p-8 transition-shadow ${isRecommended
                    ? 'border-2 border-[#059669] bg-white shadow-[0_20px_50px_-15px_rgba(5,150,105,0.2)]'
                    : 'border border-[#E2E8F0] bg-[#F8FAFC]'
                  }`}
              >
                {isRecommended && (
                  <span className="absolute -top-3 left-6 rounded-full bg-[#047857] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                    Recommended for Daily Suppliers
                  </span>
                )}

                <h3 className="font-display text-xl font-bold text-[#0F172A]">{plan.name}</h3>
                <p className="mt-1.5 text-sm text-[#475569]">{plan.description}</p>

                <div className="my-6">
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-4xl font-extrabold text-[#0F172A] tabular-nums">
                      ₹{(yearly ? plan.yearly_price : plan.monthly_price).toLocaleString('en-IN')}
                    </span>
                    <span className="text-sm text-[#64748B]">/{yearly ? 'year' : 'month'}</span>
                  </div>
                  {yearly ? (
                    <p className="mt-1.5 text-xs font-semibold text-[#047857]">
                      Effective ₹{effectiveMonthly.toLocaleString('en-IN')}/month &bull; Save ₹{annualSavings.toLocaleString('en-IN')}/year
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#64748B]">
                      Annual: ₹{plan.yearly_price.toLocaleString('en-IN')}/yr (Save ₹{annualSavings.toLocaleString('en-IN')})
                    </p>
                  )}
                </div>

                <ul className="flex-1 space-y-2.5 text-sm text-[#334155] border-t border-[#E2E8F0] pt-5 mb-7">
                  <li className="flex items-center gap-2 font-semibold text-[#0F172A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    Up to {plan.max_customers} customers
                  </li>
                  <li className="flex items-center gap-2 font-semibold text-[#0F172A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    Up to {plan.max_monthly_orders.toLocaleString('en-IN')} monthly orders
                  </li>
                  <li className="flex items-center gap-2 font-semibold text-[#0F172A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    Up to {plan.max_staff_seats} staff {plan.max_staff_seats === 1 ? 'seat' : 'seats'}
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    Customer-wise pricing &amp; GST billing
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    Customer portal, challans, POD &amp; ledger
                  </li>
                  <li className={`flex items-center gap-2 ${features.siteWisePricing ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.siteWisePricing ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Site-wise dynamic pricing
                  </li>
                  <li className={`flex items-center gap-2 ${features.procurementStock ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.procurementStock ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Procurement &amp; Inventory control
                  </li>
                  <li className={`flex items-center gap-2 ${features.chequeTracking ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.chequeTracking ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Cheque &amp; PDC tracking register
                  </li>
                  <li className={`flex items-center gap-2 ${features.tallyExport ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {features.tallyExport ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    )}
                    Tally XML export
                  </li>
                </ul>

                <div className="space-y-2">
                  <Link
                    to="/onboarding"
                    id={`cta-pricing-${plan.code}`}
                    onClick={() => {
                      trackMarketingEvent('plan_selected', { plan: plan.code, cycle: yearly ? 'yearly' : 'monthly' });
                      trackMarketingEvent('trial_signup_click', { plan: plan.code, location: 'pricing' });
                    }}
                    className={`inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-colors ${isRecommended
                        ? 'bg-[#047857] text-white hover:bg-[#065F46]'
                        : 'border border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#059669] hover:text-[#047857]'
                      }`}
                  >
                    Start {trialDays}-Day Free Trial
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => onOpenDemo(`${plan.name} (${yearly ? 'Yearly' : 'Monthly'})`)}
                    className="w-full py-1.5 text-xs font-semibold text-[#475569] hover:text-[#047857] transition-colors"
                  >
                    Book Demo for {plan.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Expandable Comparison, Plan Recommender & ROI Calculator Buttons */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setShowCompare((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] hover:border-[#BBF7D0] hover:bg-[#ECFDF5] transition-colors"
          >
            <span>Compare All Features</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${showCompare ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowRecommender((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-2 text-xs sm:text-sm font-semibold text-[#047857] hover:bg-[#D1FAE5] transition-colors"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Help Me Choose a Plan</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${showRecommender ? 'rotate-180' : ''}`} />
          </button>

          <button
            type="button"
            id="roi-calculator"
            onClick={() => setShowRoi((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#334155] hover:border-[#BBF7D0] hover:text-[#047857] transition-colors"
          >
            <Calculator className="h-4 w-4" aria-hidden="true" />
            <span>How Much Could Missed Billing Cost?</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${showRoi ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Expandable Feature Comparison Table */}
        {showCompare && (
          <div className="mt-8 overflow-x-auto rounded-[18px] border border-[#E2E8F0] bg-white shadow-sm">
            <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-5 py-3.5 font-bold text-[#0F172A]">Capability</th>
                  {paidPlans.map((p) => (
                    <th key={p.id} className="px-4 py-3.5 font-bold text-[#0F172A] text-center">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {[
                  { label: 'Active Customers', get: (p: typeof paidPlans[0]) => String(p.max_customers) },
                  { label: 'Monthly Orders', get: (p: typeof paidPlans[0]) => p.max_monthly_orders.toLocaleString('en-IN') },
                  { label: 'Staff Seats', get: (p: typeof paidPlans[0]) => String(p.max_staff_seats) },
                  { label: 'Customer-Wise Pricing', get: () => 'Included' },
                  { label: 'Digital Proof of Delivery (POD)', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).digitalPod ? 'Included' : '—') },
                  { label: 'Site-Wise Dynamic Pricing', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).siteWisePricing ? 'Included' : '—') },
                  { label: 'Procurement & Stock', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).procurementStock ? 'Included' : '—') },
                  { label: 'Inventory & Stock Control', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).inventoryControl ? 'Included' : '—') },
                  { label: 'Cheque & PDC Tracking', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).chequeTracking ? 'Included' : '—') },
                  { label: 'Smart Payment Recovery', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).smartRecovery ? 'Included' : '—') },
                  { label: 'Custom Branding & Templates', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).customBranding ? 'Included' : '—') },
                  { label: 'Tally XML Export', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).tallyExport ? 'Included' : '—') },
                  { label: 'Advanced Analytics', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).advancedAnalytics ? 'Included' : '—') },
                  { label: 'Audit Logs', get: (p: typeof paidPlans[0]) => (getPlanFeatures(p.code, p).auditLogs ? 'Included' : '—') },
                ].map((row) => (
                  <tr key={row.label}>
                    <td className="px-5 py-3 font-medium text-[#334155]">{row.label}</td>
                    {paidPlans.map((p) => {
                      const val = row.get(p);
                      return (
                        <td
                          key={p.id}
                          className={`px-4 py-3 text-center font-medium ${val === 'Included' ? 'text-[#047857]' : val === '—' ? 'text-[#CBD5E1]' : 'text-[#0F172A]'
                            }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Collapsible Plan Recommender */}
        {showRecommender && (
          <div className="mt-8 rounded-[20px] border border-[#E2E8F0] overflow-hidden">
            <PlanRecommender onOpenDemo={onOpenDemo} />
          </div>
        )}

        {/* Collapsible ROI Calculator */}
        {showRoi && (
          <div className="mt-8 rounded-[20px] border border-[#E2E8F0] overflow-hidden">
            <ROICalculator onOpenDemo={onOpenDemo} />
          </div>
        )}

        <p className="mt-8 text-center text-xs text-[#64748B]">
          Free trial includes up to {trialPlan?.max_customers ?? 25} customers,{' '}
          {trialPlan?.max_monthly_orders ?? 300} monthly orders, and {trialPlan?.max_staff_seats ?? 2} staff seats.
          Prices and feature access sync automatically from platform configuration.
        </p>
      </div>
    </section>
  );
}
