import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, ArrowRight } from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface MobileConversionBarProps {
  onOpenDemo: (planName?: string) => void;
  hidden?: boolean;
}

export function MobileConversionBar({ onOpenDemo, hidden = false }: MobileConversionBarProps) {
  const { t } = useMarketingLang();
  const [heroVisible, setHeroVisible] = useState(true);

  useEffect(() => {
    const heroCta = document.getElementById('hero-cta-group');
    if (!heroCta || typeof IntersectionObserver === 'undefined') {
      setHeroVisible(false);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setHeroVisible(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.1 }
    );
    observer.observe(heroCta);
    return () => observer.disconnect();
  }, []);

  if (hidden || heroVisible) return null;

  return (
    <div
      role="region"
      aria-label="Quick actions"
      className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md px-3 py-2.5 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]"
      style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          to="/onboarding"
          onClick={() => {
            trackMarketingEvent('hero_trial_click', { location: 'mobile_sticky_bar' });
            trackMarketingEvent('trial_signup_click', { location: 'mobile_sticky_bar' });
          }}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] bg-[#047857] text-xs font-semibold text-white active:bg-[#065F46]"
        >
          {t('Start Free Trial', 'फ्री ट्रायल शुरू करें')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <button
          type="button"
          onClick={() => {
            trackMarketingEvent('demo_booking_click', { location: 'mobile_sticky_bar' });
            onOpenDemo();
          }}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-[#047857] bg-[#ECFDF5] text-xs font-semibold text-[#047857] active:bg-[#D1FAE5]"
        >
          <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {t('Book a Demo', 'डेमो बुक करें')}
        </button>
      </div>
    </div>
  );
}
