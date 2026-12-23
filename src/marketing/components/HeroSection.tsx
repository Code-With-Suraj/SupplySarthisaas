import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, PlayCircle } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';
import { ProductPreview } from './ProductPreview';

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

  function scrollToSandbox() {
    trackMarketingEvent('hero_demo_click', { location: 'hero' });
    trackMarketingEvent('interactive_demo_start', { location: 'hero' });
    const el = document.getElementById('sandbox');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <section
      id="hero"
      className="relative overflow-hidden border-b border-[#E2E8F0] bg-white pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-24"
    >
      {/* Subtle Mint Gradient + Restrained Grid Pattern */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ss-hero-grid [mask-image:radial-gradient(ellipse_at_top_right,black_30%,transparent_80%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(236,253,245,0.95)_0%,rgba(255,255,255,0)_72%)]"
      />

      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* LEFT: ~45% Content */}
          <div id="hero-content-block" className="lg:col-span-5 space-y-6 animate-hero-rise">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-semibold text-[#047857]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" aria-hidden="true" />
              {t('Built for Indian B2B Suppliers', 'भारतीय B2B सप्लायर्स के लिए बनाया गया')}
            </div>

            <h1 className="font-display text-[clamp(2.25rem,4.6vw,4.15rem)] font-extrabold tracking-[-0.035em] leading-[1.06] text-[#0F172A]">
              {lang === 'hi' ? (
                <>
                  रोज़ की सप्लाई का हिसाब।{' '}
                  <span className="text-[#059669]">महीने की बिलिंग आसान।</span>
                </>
              ) : (
                <>
                  Deliver Every Day.{' '}
                  <span className="text-[#059669]">Bill Once a Month.</span>
                </>
              )}
            </h1>

            <p className="text-[17px] leading-[1.6] text-[#475569] max-w-xl">
              {t(
                'Manage daily orders, customer-specific rates, delivery challans, monthly GST invoices and outstanding payments from one simple business platform.',
                'ऑर्डर, डिलीवरी चालान, अलग-अलग ग्राहकों के रेट, मासिक GST बिलिंग और बकाया पेमेंट एक ही जगह मैनेज करें।'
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
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[12px] bg-[#047857] px-6 py-3 text-[15px] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(4,120,87,0.45)] hover:bg-[#065F46] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
              >
                {t(`Start ${trialDays}-Day Free Trial`, `${trialDays}-दिन का फ्री ट्रायल शुरू करें`)}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <button
                type="button"
                id="hero-try-sandbox-shortcut"
                onClick={scrollToSandbox}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-[12px] border border-[#E2E8F0] bg-white px-5 py-3 text-[15px] font-semibold text-[#0F172A] shadow-sm hover:border-[#059669]/50 hover:text-[#047857] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
              >
                <PlayCircle className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                {t('Explore Interactive Demo', 'इंटरैक्टिव डेमो देखें')}
              </button>
            </div>

            {/* Subtle Demo Link + Key Benefit Line */}
            <div className="space-y-3 pt-1">
              <p className="text-xs sm:text-sm text-[#64748B]">
                <button
                  type="button"
                  id="hero-book-demo-btn"
                  onClick={() => {
                    trackMarketingEvent('demo_booking_click', { location: 'hero' });
                    onOpenDemo();
                  }}
                  className="font-semibold text-[#047857] underline underline-offset-4 hover:text-[#065F46]"
                >
                  {t('Book a personal demo', 'पर्सनल डेमो बुक करें')}
                </button>{' '}
                &middot;{' '}
                {t(
                  `Starting at ${startingPriceLabel}/month`,
                  `${startingPriceLabel}/माह से शुरू`
                )}
              </p>

              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E2E8F0] pt-4 text-xs sm:text-sm font-medium text-[#334155]">
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                  {t('No mandatory customer app install', 'ग्राहकों के लिए अनिवार्य ऐप नहीं')}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                  {t('Customer-specific pricing', 'ग्राहक-वार रेट मैनेजमेंट')}
                </li>
              </ul>
            </div>
          </div>

          {/* RIGHT: ~55% Product Visualization */}
          <div className="lg:col-span-7 lg:pl-4">
            <ProductPreview />
          </div>
        </div>
      </div>
    </section>
  );
}
