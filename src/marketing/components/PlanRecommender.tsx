import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatINR } from '@/utils/formatters';
import { usePlanRecommendation } from '../hooks/usePlanRecommendation';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface PlanRecommenderProps {
  onOpenDemo: (planName?: string) => void;
}

export function PlanRecommender({ onOpenDemo }: PlanRecommenderProps) {
  const {
    customersInput,
    setCustomersInput,
    ordersInput,
    setOrdersInput,
    staffInput,
    setStaffInput,
    requiresSiteWisePricing,
    setRequiresSiteWisePricing,
    requiresInventoryControl,
    setRequiresInventoryControl,
    requiresProcurement,
    setRequiresProcurement,
    requiresTallyExport,
    setRequiresTallyExport,
    requiresAdvancedAnalytics,
    setRequiresAdvancedAnalytics,
    recommendation,
  } = usePlanRecommendation();

  return (
    <section
      id="plan-recommender"
      className="bg-[#F8FAFC] py-16 sm:py-20 border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Plan Finder
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              Find the Right Plan for Your Business
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#475569]">
              Enter your current operational limits to see the smallest SupplySarthi plan that fits.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Inputs */}
            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="rec-customers" className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Active Customers
                  </label>
                  <input
                    id="rec-customers"
                    type="number"
                    min={0}
                    value={customersInput}
                    onChange={(e) => setCustomersInput(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                  <input
                    type="range"
                    min={0}
                    max={600}
                    step={5}
                    aria-label="Customers slider"
                    value={Math.min(600, Math.max(0, Number(customersInput) || 0))}
                    onChange={(e) => setCustomersInput(e.target.value)}
                    className="mt-2 w-full accent-[#15803D]"
                  />
                </div>

                <div>
                  <label htmlFor="rec-orders" className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Monthly Orders
                  </label>
                  <input
                    id="rec-orders"
                    type="number"
                    min={0}
                    value={ordersInput}
                    onChange={(e) => setOrdersInput(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                  <input
                    type="range"
                    min={0}
                    max={6000}
                    step={50}
                    aria-label="Monthly orders slider"
                    value={Math.min(6000, Math.max(0, Number(ordersInput) || 0))}
                    onChange={(e) => setOrdersInput(e.target.value)}
                    className="mt-2 w-full accent-[#15803D]"
                  />
                </div>

                <div>
                  <label htmlFor="rec-staff" className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Staff Seats
                  </label>
                  <input
                    id="rec-staff"
                    type="number"
                    min={0}
                    value={staffInput}
                    onChange={(e) => setStaffInput(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm font-mono font-semibold text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                  />
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    aria-label="Staff seats slider"
                    value={Math.min(20, Math.max(0, Number(staffInput) || 0))}
                    onChange={(e) => setStaffInput(e.target.value)}
                    className="mt-2 w-full accent-[#15803D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresSiteWisePricing}
                    onChange={(e) => setRequiresSiteWisePricing(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#047857]"
                  />
                  Need site-wise dynamic pricing
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresInventoryControl}
                    onChange={(e) => setRequiresInventoryControl(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#047857]"
                  />
                  Need Inventory &amp; Stock Control
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresProcurement}
                    onChange={(e) => setRequiresProcurement(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#047857]"
                  />
                  Need vendor &amp; purchase management
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresTallyExport}
                    onChange={(e) => setRequiresTallyExport(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#047857]"
                  />
                  Need Tally XML export
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requiresAdvancedAnalytics}
                    onChange={(e) => setRequiresAdvancedAnalytics(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#047857]"
                  />
                  Need advanced analytics
                </label>
              </div>
            </div>

            {/* Recommendation Output */}
            <div
              id="recommender-output"
              className="lg:col-span-5 rounded-xl border border-[#DCFCE7] bg-[#F0FDF4] p-6 space-y-4"
            >
              {recommendation.status === 'invalid' && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                    Check Your Inputs
                  </p>
                  <p className="mt-1.5 text-sm text-[#7F1D1D]">{recommendation.reason}</p>
                </div>
              )}

              {recommendation.status === 'contact_sales' && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                    Custom Requirement
                  </p>
                  <p className="font-display text-2xl font-bold text-[#0F172A]">Contact Sales</p>
                  <p className="text-sm text-[#475569] leading-relaxed">{recommendation.reason}</p>
                  <button
                    type="button"
                    id="recommender-cta-btn"
                    onClick={() => {
                      trackMarketingEvent('plan_recommended', { plan: 'contact_sales' });
                      onOpenDemo('Custom High-Volume Plan');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
                  >
                    Request Custom Demo
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {recommendation.status === 'recommended' && recommendation.plan && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                    Recommended Plan
                  </p>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-2xl font-bold text-[#0F172A]">
                      {recommendation.plan.name}
                    </p>
                    <p className="font-mono text-lg font-bold text-[#15803D] tabular-nums">
                      {formatINR(recommendation.plan.monthly_price)}/mo
                    </p>
                  </div>
                  <p className="text-xs text-[#475569]">
                    Yearly: {formatINR(recommendation.plan.yearly_price)}/year (Save{' '}
                    {formatINR(recommendation.annualSavings)})
                  </p>
                  <p className="text-sm text-[#334155] leading-relaxed">{recommendation.reason}</p>
                  {recommendation.nearLimitWarnings && recommendation.nearLimitWarnings.length > 0 && (
                    <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#92400E]">
                      <strong>Close to limit:</strong> {recommendation.nearLimitWarnings.join(', ')}. Consider the next tier if you plan to grow soon.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      id="recommender-cta-btn"
                      onClick={() => {
                        trackMarketingEvent('plan_recommended', { plan: recommendation.plan?.code ?? 'unknown' });
                        onOpenDemo(recommendation.plan?.name);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
                    >
                      Request Demo
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <Link
                      to="/onboarding"
                      className="inline-flex items-center rounded-lg border border-[#15803D]/30 bg-white px-4 py-2.5 text-sm font-semibold text-[#15803D] hover:bg-[#DCFCE7]/50 transition-colors"
                    >
                      Start Trial
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

