import { ArrowRight, CheckCircle2, PlayCircle } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { formatINR } from '@/utils/formatters';
import { trackMarketingEvent } from '../utils/marketingAnalytics';
import { ProductPreview } from './ProductPreview';

interface HeroSectionProps {
  onOpenDemo: (planName?: string) => void;
}

const HIGHLIGHTS = [
  'Customer Ordering Portal',
  'Site-Wise Pricing',
  'Consolidated GST Billing',
  'Outstanding Tracking',
];

export function HeroSection({ onOpenDemo }: HeroSectionProps) {
  const plans = useAppStore((s) => s.plans);
  const trialPlan = plans.find((p) => p.code === 'trial');
  const starterPlan = plans.find((p) => p.code === 'starter' && p.is_active) ?? plans.find((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;
  const startingPrice = starterPlan?.monthly_price ?? 499;

  function scrollToSandbox() {
    trackMarketingEvent('interactive_demo_open', { location: 'hero' });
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
          <div id="hero-content-block" className="lg:col-span-5 space-y-6">
            <p className="inline-flex items-center rounded-full border border-[#DCFCE7] bg-[#F0FDF4] px-3.5 py-1 text-xs font-semibold text-[#15803D]">
              Built for Indian B2B Suppliers &amp; Distributors
            </p>

            <h1 className="font-display text-[clamp(2.25rem,4.6vw,3.75rem)] font-bold tracking-[-0.03em] leading-[1.08] text-[#0F172A]">
              From Customer Orders to Payments.{' '}
              <span className="text-[#15803D]">All in One Place.</span>
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-[#475569]">
              Manage customer orders, site-wise pricing, daily deliveries, GST invoices and
              outstanding payments without juggling WhatsApp chats and Excel sheets.
            </p>

            <div id="hero-cta-group" className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                id="hero-book-demo-btn"
                onClick={() => {
                  trackMarketingEvent('hero_demo_click');
                  onOpenDemo();
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] px-6 py-3 text-[15px] font-semibold text-white shadow-sm hover:bg-[#14532D] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
              >
                Book a Free Demo
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                id="hero-try-sandbox-shortcut"
                onClick={scrollToSandbox}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-5 py-3 text-[15px] font-semibold text-[#0F172A] hover:border-[#15803D] hover:text-[#15803D] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Explore Interactive Demo
              </button>
            </div>

            <p className="text-sm font-medium text-[#64748B]">
              {trialDays}-Day Free Trial &bull; Plans from {formatINR(startingPrice)}/month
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
          <div className="lg:col-span-7">
            <ProductPreview />
          </div>
        </div>
      </div>
    </section>
  );
}

