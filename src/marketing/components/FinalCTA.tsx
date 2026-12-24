import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { getWhatsAppUrl } from '@/utils/contactLinks';
import { formatINR } from '@/utils/formatters';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface FinalCTAProps {
  onOpenDemo: (planName?: string) => void;
}

export function FinalCTA({ onOpenDemo }: FinalCTAProps) {
  const { t } = useMarketingLang();
  const plans = useAppStore((s) => s.plans);
  const trialPlan = plans.find((p) => p.code === 'trial');
  const starterPlan =
    plans.find((p) => p.code === 'starter' && p.is_active) ??
    plans.find((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;
  const startingPrice = starterPlan?.monthly_price ?? 499;

  return (
    <section
      id="final-cta"
      className="relative overflow-hidden bg-[#052E25] py-20 sm:py-24 text-white"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 ss-dark-grid" />

      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#6EE7B7]">
          SupplySarthi &middot; Daily Supply. Monthly Billing. Complete Control.
        </p>
        <h2 className="mx-auto mt-4 max-w-3xl font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-[-0.025em] leading-[1.1] text-white">
          {t(
            'Ready to Simplify Your Daily Supply Business?',
            'क्या आप अपनी डेली सप्लाई को आसान बनाने के लिए तैयार हैं?'
          )}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base sm:text-lg text-emerald-100/85 leading-relaxed">
          {t(
            'Manage orders, deliveries, monthly billing and outstanding payments from one connected platform.',
            'ऑर्डर, डिलीवरी, मासिक बिलिंग और बकाया पेमेंट एक ही जुड़े हुए प्लेटफॉर्म से संभालें।'
          )}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            to="/onboarding"
            id="final-cta-trial-btn"
            onClick={() => {
              trackMarketingEvent('hero_trial_click', { location: 'final_cta' });
              trackMarketingEvent('trial_signup_click', { location: 'final_cta' });
            }}
            className="inline-flex min-h-[50px] items-center gap-2 rounded-[12px] bg-[#059669] px-7 py-3 text-[15px] font-semibold text-white shadow-lg hover:bg-[#10B981] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {t(`Start ${trialDays}-Day Free Trial`, `${trialDays}-दिन का फ्री ट्रायल शुरू करें`)}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            id="footer-demo-trigger"
            onClick={() => {
              trackMarketingEvent('footer_demo_click');
              onOpenDemo();
            }}
            className="inline-flex min-h-[50px] items-center gap-2 rounded-[12px] border border-emerald-400/40 bg-white/5 px-6 py-3 text-[15px] font-semibold text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {t('Book a Free Demo', 'फ्री डेमो बुक करें')}
          </button>
        </div>

        <div className="mt-5">
          <a
            href={getWhatsAppUrl('Hello SupplySarthi Team, I would like to know more about SupplySarthi for my B2B supply business.')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackMarketingEvent('whatsapp_click', { location: 'final_cta' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6EE7B7] hover:text-white transition-colors underline underline-offset-4"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {t('Talk to Our Team on WhatsApp', 'WhatsApp पर हमारी टीम से बात करें')}
          </a>
        </div>

        <p className="mt-6 text-xs sm:text-sm font-medium text-emerald-200/80">
          {trialDays}-Day Free Trial &bull; Starting at {formatINR(startingPrice)}/month &bull; No mandatory buyer app install
        </p>
      </div>
    </section>
  );
}
