import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, PlayCircle } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { formatINR } from '@/utils/formatters';
import { trackMarketingEvent } from '../utils/marketingAnalytics';
import { ProductPreview } from './ProductPreview';

interface HeroSectionProps {
  onOpenDemo: (planName?: string) => void;
}

const HIGHLIGHTS = [
  'Built for Indian B2B suppliers',
  'Customer ordering portal',
  'Customer & site-wise pricing',
  'Monthly consolidated billing',
];

export function HeroSection({ onOpenDemo }: HeroSectionProps) {
  const plans = useAppStore((s) => s.plans);
  const trialPlan = plans.find((p) => p.code === 'trial');
  const starterPlan = plans.find((p) => p.code === 'starter' && p.is_active) ?? plans.find((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;
  const startingPrice = starterPlan?.monthly_price ?? 499;
  const dailyEquivalent = Math.round(startingPrice / 30);

  function scrollToSandbox() {
    trackMarketingEvent('interactive_demo_start', { location: 'hero' });
    const el = document.getElementById('sandbox');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section
      id="hero"
      className="bg-white pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-24 border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left column ~45% */}
          <div id="hero-content-block" className="lg:col-span-5 space-y-5">
            <p className="inline-flex items-center rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#047857]">
              Built for Indian Suppliers &amp; Distributors
            </p>

            <h1 className="font-display text-[clamp(2rem,3.9vw,3.15rem)] font-bold tracking-[-0.03em] leading-[1.1] text-[#0F172A]">
              From Daily Supply to Monthly Billing.{' '}
              <span className="text-[#047857]">Everything in One Place.</span>
            </h1>

            <p className="text-sm sm:text-base font-semibold text-[#334155]">
              Still Managing Orders on WhatsApp, Challans on Paper and Billing in Excel?
            </p>

            <p className="text-sm sm:text-base leading-relaxed text-[#475569]">
              Manage customer orders, delivery challans, different customer rates, monthly invoices
              and outstanding payments from one simple business platform.
            </p>

            <div id="hero-cta-group" className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/onboarding"
                id="hero-trial-btn"
                onClick={() => trackMarketingEvent('hero_trial_click', { location: 'hero' })}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-6 py-3 text-[15px] font-semibold text-white shadow-sm hover:bg-[#065F46] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
              >
                Start {trialDays}-Day Free Trial
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                id="hero-book-demo-btn"
                onClick={() => {
                  trackMarketingEvent('demo_booking_click', { location: 'hero' });
                  onOpenDemo();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#047857] bg-white px-5 py-3 text-[15px] font-semibold text-[#047857] hover:bg-[#ECFDF5] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
              >
                Book a Free Personal Demo
              </button>
              <button
                type="button"
                id="hero-try-sandbox-shortcut"
                onClick={scrollToSandbox}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#047857] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] rounded-md px-1 py-1"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Explore Interactive Demo
              </button>
            </div>

            <p className="text-xs sm:text-sm font-medium text-[#64748B]">
              Plans from {formatINR(startingPrice)}/month (~₹{dailyEquivalent}/day equivalent) &bull; {trialDays}-day free trial &bull; Tally XML export on Growth+
            </p>

            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-2 border-t border-[#E2E8F0]">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#334155]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right column ~55% */}
          <div className="lg:col-span-7 space-y-4">
            <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] shadow-md group">
              <img
                src="/images/landing/hero-supply-chain.jpg"
                alt="Indian B2B supplier reviewing daily orders on a tablet inside a modern wholesale warehouse"
                className="w-full h-[210px] sm:h-[250px] object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#052E16]/80 via-[#052E16]/20 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-end justify-between gap-2 text-white">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86EFAC]">
                    Live Supply Operations
                  </p>
                  <p className="text-sm sm:text-base font-bold leading-snug">
                    From morning dispatch to monthly GST billing — all on one screen
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-3 py-1 text-[11px] font-semibold">
                  <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
                  Digital POD Ready
                </span>
              </div>
            </div>
            <ProductPreview />
          </div>
        </div>
      </div>
    </section>
  );
}

