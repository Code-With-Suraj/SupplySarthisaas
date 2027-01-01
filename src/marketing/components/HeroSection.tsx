import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';
import { InteractiveHeroPreview } from './InteractiveHeroPreview';

interface HeroSectionProps {
  onOpenDemo: (planName?: string) => void;
}

export function HeroSection({ onOpenDemo }: HeroSectionProps) {
  const { lang, t } = useMarketingLang();
  const plans = useAppStore((s) => s.plans);
  const trialPlan = plans.find((p) => p.code === 'trial');
  const starterPlan =
    plans.find((p) => p.code === 'starter' && p.is_active) ??
    plans.find((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;
  const startingPrice = starterPlan?.monthly_price ?? 499;
  const startingPriceLabel = `₹${startingPrice.toLocaleString('en-IN')}`;

  return (
    <section
      id="hero"
      className="relative overflow-hidden border-b border-[#E2E8F0] bg-white pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20"
    >
      {/* Subtle Mint Radial Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-0 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(236,253,245,0.9)_0%,rgba(255,255,255,0)_72%)]"
      />

      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* LEFT: ~48% Value Proposition */}
          <div id="hero-content-block" className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#047857]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
              {t(
                'Built for Indian B2B Suppliers & Distributors',
                'भारतीय सप्लायर और डिस्ट्रीब्यूटर के लिए'
              )}
            </div>

            <h1 className="font-display text-[clamp(2.2rem,4.5vw,3.9rem)] font-extrabold tracking-[-0.035em] leading-[1.06] text-[#0F172A]">
              {lang === 'hi' ? (
                <>
                  रोज़ की सप्लाई।{' '}
                  <span className="text-[#047857]">महीने का एक बिल।</span>
                </>
              ) : (
                <>
                  Daily Deliveries.{' '}
                  <span className="text-[#047857]">One Monthly Invoice.</span>
                </>
              )}
            </h1>

            <p className="text-[16px] sm:text-[17px] leading-[1.6] text-[#475569] max-w-xl">
              {t(
                'B2B order, challan, GST billing and payment recovery software for Indian distributors, wholesalers, and daily suppliers — dairy, produce, grocery, catering, bakery & FMCG. Stop juggling WhatsApp orders, Excel sheets and manual Tally entries.',
                'भारतीय डिस्ट्रीब्यूटर, थोक विक्रेता और डेली सप्लायर (डेयरी, सब्जी, किराना, कैटरिंग, बेकरी, FMCG) के लिए B2B ऑर्डर, चालान, GST बिलिंग और पेमेंट रिकवरी सॉफ्टवेयर। WhatsApp ऑर्डर, Excel और मैनुअल Tally एंट्री से छुटकारा पाएँ।'
              )}
            </p>

            {/* Primary & Secondary CTAs */}
            <div id="hero-cta-group" className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/onboarding"
                id="hero-trial-btn"
                onClick={() => {
                  trackMarketingEvent('hero_trial_click', { location: 'hero' });
                  trackMarketingEvent('trial_signup_click', { location: 'hero' });
                }}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[12px] bg-[#047857] px-6 py-3 text-[15px] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(4,120,87,0.45)] hover:bg-[#065F46] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
              >
                {t(`Start ${trialDays}-Day Free Trial`, `${trialDays}-दिन का फ्री ट्रायल शुरू करें`)}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <button
                type="button"
                id="hero-book-demo-btn"
                onClick={() => {
                  trackMarketingEvent('hero_demo_click', { location: 'hero' });
                  trackMarketingEvent('demo_booking_click', { location: 'hero' });
                  onOpenDemo();
                }}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[12px] border border-[#CBD5E1] bg-white px-5 py-3 text-[15px] font-semibold text-[#0F172A] shadow-sm hover:border-[#047857] hover:text-[#047857] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
              >
                <CalendarCheck className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                {t('Book a Free Demo', 'फ्री डेमो बुक करें')}
              </button>
            </div>

            {/* Key Reassurance Strip */}
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E2E8F0] pt-4 text-xs sm:text-sm font-medium text-[#334155]">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                {t(`${trialDays}-day free trial`, `${trialDays}-दिन का फ्री ट्रायल`)}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                {t(`From ${startingPriceLabel}/month`, `${startingPriceLabel}/माह से शुरू`)}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#047857]" aria-hidden="true" />
                {t('No customer app install required', 'ग्राहकों को ऐप इंस्टॉल करने की ज़रूरत नहीं')}
              </li>
            </ul>
          </div>

          {/* RIGHT: ~52% Interactive Monthly Billing Preview */}
          <div className="lg:col-span-6">
            <InteractiveHeroPreview />
          </div>
        </div>
      </div>
    </section>
  );
}
