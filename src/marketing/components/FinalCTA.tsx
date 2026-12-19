import { ArrowRight, PlayCircle } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { formatINR } from '@/utils/formatters';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface FinalCTAProps {
  onOpenDemo: (planName?: string) => void;
}

export function FinalCTA({ onOpenDemo }: FinalCTAProps) {
  const plans = useAppStore((s) => s.plans);
  const trialPlan = plans.find((p) => p.code === 'trial');
  const starterPlan = plans.find((p) => p.code === 'starter' && p.is_active) ?? plans.find((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;
  const startingPrice = starterPlan?.monthly_price ?? 499;

  function scrollToSandbox() {
    trackMarketingEvent('interactive_demo_open', { location: 'final_cta' });
    const el = document.getElementById('sandbox');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section
      id="final-cta"
      className="bg-[#052E16] py-16 sm:py-20 text-white"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="mx-auto max-w-2xl font-display text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold tracking-[-0.025em] leading-[1.12] text-white">
          Ready to Simplify Your Daily Supply Operations?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-base text-emerald-100/90 leading-relaxed">
          Bring your customer orders, deliveries, billing and payments together with SupplySarthi.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            id="footer-demo-trigger"
            onClick={() => {
              trackMarketingEvent('footer_demo_click');
              onOpenDemo();
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-[15px] font-semibold text-[#052E16] hover:bg-[#F0FDF4] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#052E16]"
          >
            Book a Free Demo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={scrollToSandbox}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-[#14532D]/50 px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#14532D] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            Explore Interactive Demo
          </button>
        </div>

        <p className="mt-5 text-xs font-medium text-emerald-200/80">
          {trialDays}-Day Free Trial &bull; Paid plans start at {formatINR(startingPrice)}/month
        </p>
      </div>
    </section>
  );
}

