import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { INDUSTRY_SOLUTIONS } from '../data/marketingContent';

interface IndustrySolutionsProps {
  onOpenDemo: (planName?: string) => void;
}

export function IndustrySolutions({ onOpenDemo }: IndustrySolutionsProps) {
  const [activeId, setActiveId] = useState(INDUSTRY_SOLUTIONS[0].id);
  const active = INDUSTRY_SOLUTIONS.find((i) => i.id === activeId) ?? INDUSTRY_SOLUTIONS[0];

  return (
    <section id="industries" className="bg-white py-16 sm:py-24 border-b border-[#E2E8F0]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-10">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Industry Solutions
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
              Built for Businesses That Supply Every Day
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#475569] leading-relaxed">
              Fresh vegetables, dairy, FMCG groceries, poultry, bakery, and hotel &amp; catering
              distributors rely on SupplySarthi for daily order discipline.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] shadow-sm">
              <img
                src="/images/landing/industries-showcase.jpg"
                alt="Fresh vegetables, dairy bottles, grains, and packaged groceries arranged neatly for B2B wholesale supply"
                loading="lazy"
                className="w-full h-[180px] sm:h-[200px] object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* Accessible Tabs */}
        <div
          id="industries-tabs-grid"
          role="tablist"
          aria-label="Industries supported by SupplySarthi"
          className="flex flex-wrap gap-2 mb-8"
        >
          {INDUSTRY_SOLUTIONS.map((ind) => {
            const isActive = ind.id === activeId;
            return (
              <button
                key={ind.id}
                type="button"
                role="tab"
                id={`industry-tab-${ind.id}`}
                aria-selected={isActive}
                aria-controls={`industry-panel-${ind.id}`}
                onClick={() => setActiveId(ind.id)}
                className={`rounded-lg border px-4 py-2 text-xs sm:text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] ${
                  isActive
                    ? 'border-[#15803D] bg-[#15803D] text-white'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#15803D]/50 hover:text-[#0F172A]'
                }`}
              >
                {ind.label}
              </button>
            );
          })}
        </div>

        <div
          id={`industry-panel-${active.id}`}
          role="tabpanel"
          aria-labelledby={`industry-tab-${active.id}`}
          className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                {active.label}
              </p>
              <h3 className="font-display text-2xl font-bold text-[#0F172A]">
                {active.headline}
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {active.problem}
              </p>
              <ul className="space-y-2.5 pt-2">
                {active.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm text-[#334155]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                {active.exampleLabel} (Illustrative)
              </p>
              <p className="text-sm font-medium text-[#0F172A] leading-relaxed">
                {active.exampleSummary}
              </p>
              <button
                type="button"
                onClick={() => onOpenDemo()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
              >
                Request Walkthrough
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

