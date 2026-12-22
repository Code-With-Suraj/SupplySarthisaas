import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/services/engine';
import { formatINR } from '@/utils/formatters';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface FinalCTAProps {
  onOpenDemo: (planName?: string) => void;
}

const WHATSAPP_MESSAGE = encodeURIComponent(
  'Hello SupplySarthi Team,\nI am interested in managing my daily supply, delivery challans and monthly billing.\n\nPlease help me understand which plan is suitable for my business.'
);

export function FinalCTA({ onOpenDemo }: FinalCTAProps) {
  const plans = useAppStore((s) => s.plans);
  const trialPlan = plans.find((p) => p.code === 'trial');
  const starterPlan = plans.find((p) => p.code === 'starter' && p.is_active) ?? plans.find((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;
  const startingPrice = starterPlan?.monthly_price ?? 499;

  return (
    <section
      id="final-cta"
      className="bg-[#065F46] py-16 sm:py-20 text-white"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="mx-auto max-w-2xl font-display text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold tracking-[-0.025em] leading-[1.12] text-white">
          Ready to Simplify Your Daily Supply Business?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-base text-emerald-100/90 leading-relaxed">
          Try SupplySarthi with your own customers, products and daily orders. Explore how it fits
          your business before choosing a paid plan.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/onboarding"
            id="final-cta-trial-btn"
            onClick={() => trackMarketingEvent('hero_trial_click', { location: 'final_cta' })}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-[15px] font-semibold text-[#065F46] hover:bg-[#ECFDF5] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#065F46]"
          >
            Start Your {trialDays}-Day Free Trial
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            id="footer-demo-trigger"
            onClick={() => {
              trackMarketingEvent('footer_demo_click');
              onOpenDemo();
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/60 bg-[#047857] px-5 py-3 text-[15px] font-semibold text-white hover:bg-emerald-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Book a Free Personal Demo
          </button>
          <a
            href={`${BRAND.links.whatsapp}?text=${WHATSAPP_MESSAGE}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackMarketingEvent('whatsapp_click', { location: 'final_cta' })}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-300/60 bg-transparent px-5 py-3 text-[15px] font-semibold text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Chat on WhatsApp
          </a>
        </div>

        <p className="mt-5 text-xs font-medium text-emerald-100/85">
          {trialDays}-Day Free Trial &bull; Paid plans start at {formatINR(startingPrice)}/month (~₹{Math.round(startingPrice / 30)}/day equivalent)
        </p>
      </div>
    </section>
  );
}

