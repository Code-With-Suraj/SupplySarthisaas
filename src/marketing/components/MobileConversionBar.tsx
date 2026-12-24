import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

export function MobileConversionBar({ onOpenDemo }: { onOpenDemo: () => void }) {
  const { t } = useMarketingLang();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const actions = document.getElementById('hero-cta-group');
    if (!actions || !window.IntersectionObserver) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting), {
      rootMargin: '-64px 0px 0px 0px',
    });
    observer.observe(actions);
    return () => observer.disconnect();
  }, []);

  if (!visible) return null;
  return (
    <div role="region" aria-label="Quick actions"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-2 border-t bg-white p-3 text-sm font-semibold shadow-lg lg:hidden"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <Link to="/onboarding" className="flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 text-white"
        onClick={() => trackMarketingEvent('trial_signup_click', { location: 'mobile_sticky_bar' })}>
        {t('Sign up free', 'फ्री साइन अप')}
      </Link>
      <button type="button" className="rounded-xl border border-emerald-700 text-emerald-800"
        onClick={() => {
          trackMarketingEvent('demo_booking_click', { location: 'mobile_sticky_bar' });
          onOpenDemo();
        }}>
        {t('Book a demo', 'डेमो बुक करें')}
      </button>
    </div>
  );
}
