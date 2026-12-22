import { useMemo, useState } from 'react';
import { ArrowRight, Calculator, Info } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { formatINR } from '@/utils/formatters';
import { calculateSupplySarthiROI } from '../utils/roiCalculations';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface ROICalculatorProps {
  onOpenDemo: (planName?: string) => void;
}

export function ROICalculator({ onOpenDemo }: ROICalculatorProps) {
  const plans = useAppStore((s) => s.plans);
  const paidPlans = useMemo(
    () => plans.filter((p) => p.code !== 'trial' && p.is_active).sort((a, b) => a.monthly_price - b.monthly_price),
    [plans]
  );

  const [selectedPlanCode, setSelectedPlanCode] = useState<string>('growth');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  // Clearly labeled illustrative example defaults — editable by user
  const [dailyCustomers, setDailyCustomers] = useState('25');
  const [workingDays, setWorkingDays] = useState('26');
  const [dailyManualMinutes, setDailyManualMinutes] = useState('60');
  const [dailyMinutesSaved, setDailyMinutesSaved] = useState('20');
  const [monthlyBillingHours, setMonthlyBillingHours] = useState('12');
  const [monthlyBillingHoursSaved, setMonthlyBillingHoursSaved] = useState('5');
  const [hourlyStaffCost, setHourlyStaffCost] = useState('150');
  const [monthlyAvoidableLosses, setMonthlyAvoidableLosses] = useState('1500');
  const [reductionPct, setReductionPct] = useState('25');
  const [hasInteracted, setHasInteracted] = useState(false);

  const activePlan =
    paidPlans.find((p) => p.code === selectedPlanCode) ?? paidPlans[0];

  const markInteracted = (field: string) => {
    if (!hasInteracted) {
      setHasInteracted(true);
      trackMarketingEvent('roi_calculator_interaction', { field });
    }
  };

  const toNum = (val: string) => (val.trim() === '' ? 0 : Number(val));

  const roi = useMemo(
    () =>
      calculateSupplySarthiROI({
        dailyCustomers: toNum(dailyCustomers),
        workingDaysPerMonth: toNum(workingDays),
        dailyManualMinutes: toNum(dailyManualMinutes),
        dailyMinutesSaved: toNum(dailyMinutesSaved),
        monthlyBillingHours: toNum(monthlyBillingHours),
        monthlyBillingHoursSaved: toNum(monthlyBillingHoursSaved),
        hourlyStaffCost: toNum(hourlyStaffCost),
        monthlyAvoidableBillingLosses: toNum(monthlyAvoidableLosses),
        billingLossReductionPct: toNum(reductionPct),
        monthlyPlanPrice: activePlan?.monthly_price ?? 0,
        yearlyPlanPrice: activePlan?.yearly_price ?? 0,
        billingCycle,
      }),
    [
      dailyCustomers,
      workingDays,
      dailyManualMinutes,
      dailyMinutesSaved,
      monthlyBillingHours,
      monthlyBillingHoursSaved,
      hourlyStaffCost,
      monthlyAvoidableLosses,
      reductionPct,
      activePlan?.monthly_price,
      activePlan?.yearly_price,
      billingCycle,
    ]
  );

  const outcomeStyles =
    roi.outcome === 'positive'
      ? 'border-[#BBF7D0] bg-[#ECFDF5]'
      : roi.outcome === 'negative'
        ? 'border-[#FDE68A] bg-[#FFFBEB]'
        : 'border-[#E2E8F0] bg-[#F8FAFC]';

  return (
    <section
      id="roi-calculator"
      className="bg-white py-16 sm:py-24 border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#047857]">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            Interactive Business Savings Calculator
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            Is SupplySarthi Worth the Monthly Cost?
          </h2>
          <p className="mt-3 text-base text-[#475569] leading-relaxed">
            Enter your own business numbers to estimate whether SupplySarthi could justify its
            subscription cost. Default values below are editable illustrative examples.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Inputs */}
          <div className="lg:col-span-7 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs font-semibold text-[#0F172A]">Subscription Plan to Compare</p>
                <p className="text-[11px] text-[#64748B]">Pulled directly from live plan pricing</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select plan for ROI comparison"
                  value={activePlan?.code ?? 'growth'}
                  onChange={(e) => {
                    setSelectedPlanCode(e.target.value);
                    markInteracted('plan');
                  }}
                  className="h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A]"
                >
                  {paidPlans.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} ({formatINR(billingCycle === 'yearly' ? p.yearly_price : p.monthly_price)}/{billingCycle === 'yearly' ? 'yr' : 'mo'})
                    </option>
                  ))}
                </select>
                <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-white p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setBillingCycle('monthly');
                      markInteracted('cycle');
                    }}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      billingCycle === 'monthly' ? 'bg-[#047857] text-white' : 'text-[#475569]'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBillingCycle('yearly');
                      markInteracted('cycle');
                    }}
                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                      billingCycle === 'yearly' ? 'bg-[#047857] text-white' : 'text-[#475569]'
                    }`}
                  >
                    Yearly
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="roi-customers" className="block text-xs font-semibold text-[#334155] mb-1">
                  Daily Customers (example)
                </label>
                <input
                  id="roi-customers"
                  type="number"
                  min={0}
                  value={dailyCustomers}
                  onChange={(e) => { setDailyCustomers(e.target.value); markInteracted('dailyCustomers'); }}
                  className="w-full h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="roi-days" className="block text-xs font-semibold text-[#334155] mb-1">
                  Working Days / Month
                </label>
                <input
                  id="roi-days"
                  type="number"
                  min={0}
                  max={31}
                  value={workingDays}
                  onChange={(e) => { setWorkingDays(e.target.value); markInteracted('workingDays'); }}
                  className="w-full h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="roi-manual-min" className="block text-xs font-semibold text-[#334155] mb-1">
                  Daily Manual Admin Time (mins)
                </label>
                <input
                  id="roi-manual-min"
                  type="number"
                  min={0}
                  value={dailyManualMinutes}
                  onChange={(e) => { setDailyManualMinutes(e.target.value); markInteracted('dailyManualMinutes'); }}
                  className="w-full h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="roi-saved-min" className="block text-xs font-semibold text-[#334155] mb-1">
                  Estimated Daily Time Saved (mins)
                </label>
                <input
                  id="roi-saved-min"
                  type="number"
                  min={0}
                  value={dailyMinutesSaved}
                  onChange={(e) => { setDailyMinutesSaved(e.target.value); markInteracted('dailyMinutesSaved'); }}
                  className="w-full h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="roi-billing-hrs" className="block text-xs font-semibold text-[#334155] mb-1">
                  Monthly Billing &amp; Reconciliation (hrs)
                </label>
                <input
                  id="roi-billing-hrs"
                  type="number"
                  min={0}
                  value={monthlyBillingHours}
                  onChange={(e) => { setMonthlyBillingHours(e.target.value); markInteracted('monthlyBillingHours'); }}
                  className="w-full h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="roi-billing-saved" className="block text-xs font-semibold text-[#334155] mb-1">
                  Estimated Monthly Billing Hours Saved
                </label>
                <input
                  id="roi-billing-saved"
                  type="number"
                  min={0}
                  value={monthlyBillingHoursSaved}
                  onChange={(e) => { setMonthlyBillingHoursSaved(e.target.value); markInteracted('monthlyBillingHoursSaved'); }}
                  className="w-full h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="roi-staff-cost" className="block text-xs font-semibold text-[#334155] mb-1">
                  Estimated Staff Cost / Hour (₹)
                </label>
                <input
                  id="roi-staff-cost"
                  type="number"
                  min={0}
                  value={hourlyStaffCost}
                  onChange={(e) => { setHourlyStaffCost(e.target.value); markInteracted('hourlyStaffCost'); }}
                  className="w-full h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A]"
                />
              </div>
              <div>
                <label htmlFor="roi-losses" className="block text-xs font-semibold text-[#334155] mb-1">
                  Monthly Avoidable Billing Losses (₹)
                </label>
                <input
                  id="roi-losses"
                  type="number"
                  min={0}
                  value={monthlyAvoidableLosses}
                  onChange={(e) => { setMonthlyAvoidableLosses(e.target.value); markInteracted('monthlyAvoidableLosses'); }}
                  className="w-full h-9 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm font-mono text-[#0F172A]"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="roi-reduction" className="text-xs font-semibold text-[#334155]">
                    Expected Reduction in Avoidable Billing Losses (%)
                  </label>
                  <span className="font-mono text-xs font-bold text-[#047857]">{reductionPct || 0}%</span>
                </div>
                <input
                  id="roi-reduction"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.min(100, Math.max(0, Number(reductionPct) || 0))}
                  onChange={(e) => { setReductionPct(e.target.value); markInteracted('reductionPct'); }}
                  className="w-full accent-[#047857]"
                />
              </div>
            </div>
          </div>

          {/* Results */}
          <div id="roi-results" className={`lg:col-span-5 rounded-[14px] border p-6 space-y-4 ${outcomeStyles}`}>
            {!roi.isValid ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  Please Adjust Your Inputs
                </p>
                <ul className="space-y-1 text-xs text-[#92400E] list-disc pl-4">
                  {roi.validationErrors.map((err) => (
                    <li key={err}>{err}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
                    Illustrative Monthly Estimate
                  </p>
                  <p className="mt-1 font-display text-3xl font-bold text-[#0F172A] tabular-nums">
                    {roi.estimatedNetMonthlyBenefit < 0 ? '-' : ''}
                    {formatINR(Math.abs(roi.estimatedNetMonthlyBenefit))}
                    <span className="text-sm font-medium text-[#475569]"> / month net</span>
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">
                    {roi.outcome === 'positive' &&
                      'Based on your inputs, estimated monthly value exceeds the subscription cost.'}
                    {roi.outcome === 'negative' &&
                      'Based on your inputs, the subscription costs more than the estimated monthly value. Consider a smaller plan or Excel if your volume is very low.'}
                    {roi.outcome === 'breakeven' &&
                      'Based on your inputs, estimated monthly value roughly equals the subscription cost.'}
                  </p>
                </div>

                <dl className="divide-y divide-[#0F172A]/10 text-xs border-t border-[#0F172A]/10 pt-3">
                  <div className="flex justify-between py-2">
                    <dt className="text-[#475569]">Estimated Hours Saved / Month</dt>
                    <dd className="font-mono font-semibold text-[#0F172A]">{roi.totalHoursSaved} hrs</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-[#475569]">Estimated Value of Time Saved</dt>
                    <dd className="font-mono font-semibold text-[#0F172A]">{formatINR(roi.estimatedTimeValue)}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-[#475569]">Est. Billing Loss Reduction</dt>
                    <dd className="font-mono font-semibold text-[#0F172A]">{formatINR(roi.estimatedBillingLossReduction)}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-[#475569]">Subscription Cost ({billingCycle})</dt>
                    <dd className="font-mono font-semibold text-[#0F172A]">-{formatINR(roi.monthlySubscriptionCost)}</dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-[#475569]">Estimated Annual Net Benefit</dt>
                    <dd className="font-mono font-bold text-[#0F172A]">
                      {roi.estimatedAnnualNetBenefit < 0 ? '-' : ''}
                      {formatINR(Math.abs(roi.estimatedAnnualNetBenefit))}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-[#475569]">Estimated ROI</dt>
                    <dd className={`font-mono font-bold ${roi.estimatedRoiPct >= 0 ? 'text-[#047857]' : 'text-[#B45309]'}`}>
                      {roi.estimatedRoiPct}%
                    </dd>
                  </div>
                  <div className="flex justify-between py-2">
                    <dt className="text-[#475569]">Break-even Hours Required</dt>
                    <dd className="font-mono font-semibold text-[#0F172A]">
                      {roi.breakEvenHours !== null ? `${roi.breakEvenHours} hrs/mo` : '—'}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => {
                    trackMarketingEvent('demo_booking_click', { location: 'roi_calculator' });
                    onOpenDemo(activePlan?.name);
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors"
                >
                  See How SupplySarthi Can Work for You
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            )}

            <p className="flex items-start gap-1.5 text-[11px] text-[#64748B] leading-snug pt-2 border-t border-[#0F172A]/10">
              <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                These are illustrative estimates based on your inputs. Time savings are not guaranteed
                cash savings. Actual business results may vary.
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

