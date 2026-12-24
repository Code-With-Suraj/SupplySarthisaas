import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { useAppStore } from '@/services/engine';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';
import { ProductPreview } from './ProductPreview';

interface HeroSectionProps {
  onOpenDemo: (planName?: string) => void;
}

export function HeroSection({ onOpenDemo }: HeroSectionProps) {
  const { t } = useMarketingLang();
  const plans = useAppStore((s) => s.plans);
  const trialPlan = plans.find((p) => p.code === 'trial');
  const starterPlan =
    plans.find((p) => p.code === 'starter' && p.is_active) ??
    plans.find((p) => p.code !== 'trial' && p.is_active);
  const trialDays = trialPlan?.trial_days ?? 14;
  const startingPrice = starterPlan?.monthly_price ?? 499;
  const startingPriceLabel = `₹${startingPrice.toLocaleString('en-IN')}`;

  return (
    <section id="hero" className="border-b border-emerald-100 bg-gradient-to-br from-white via-white to-emerald-50">
      <div className="mx-auto grid max-w-[1280px] items-center gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:py-16">
        <div id="hero-content-block">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-emerald-700">
            {t('For B2B suppliers & distributors', 'B2B सप्लायर और डिस्ट्रीब्यूटर के लिए')}
          </p>
          <h1 className="mt-4 font-display text-[clamp(2rem,5vw,4.2rem)] font-extrabold leading-[1.12] tracking-[-0.045em] text-slate-950 [&:lang(hi)]:leading-[1.3]">
            {t('Daily deliveries.', 'रोज़ की डिलीवरी।')}
            <span className="block text-emerald-700">{t('One monthly bill.', 'महीने का एक बिल।')}</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg">
            {t('Take orders at each customer’s rates. Turn their delivery challans into one monthly GST invoice, then track what they still owe.',
               'हर ग्राहक के तय रेट पर ऑर्डर लें। पूरे महीने के डिलीवरी चालान से एक GST बिल बनाएं और देखें किसका कितना पैसा बाकी है।')}
          </p>
          <div id="hero-cta-group" className="mt-6 flex gap-2 text-sm font-semibold sm:gap-3 sm:text-base">
            <Link id="hero-trial-btn" to="/onboarding"
              onClick={() => {
                trackMarketingEvent('hero_trial_click', { location: 'hero' });
                trackMarketingEvent('trial_signup_click', { location: 'hero' });
              }}
              className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-2 text-center text-white shadow-sm hover:bg-emerald-800 sm:flex-none sm:px-6">
              {t('Sign up free', 'फ्री साइन अप')} <ArrowRight size={17} />
            </Link>
            <button type="button" id="hero-book-demo-btn" onClick={() => {
              trackMarketingEvent('demo_booking_click', { location: 'hero' });
              onOpenDemo();
            }} className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-white px-2 text-emerald-800 hover:bg-emerald-50 sm:flex-none sm:px-6">
              <CalendarDays size={17} className="hidden min-[360px]:block" />
              {t('Book a demo', 'डेमो बुक करें')}
            </button>
          </div>
          <p className="mt-3 text-sm text-slate-600">
            {t(`${trialDays}-day free trial`, `${trialDays} दिन का फ्री ट्रायल`)} ·{' '}
            <a className="underline underline-offset-4" href="#pricing">
              {t(`Plans from ${startingPriceLabel}/month`, `प्लान ${startingPriceLabel}/माह से`)}
            </a>
          </p>
        </div>
        <div className="mx-auto w-full max-w-xl">
          <ProductPreview />
        </div>
      </div>
    </section>
  );
}
