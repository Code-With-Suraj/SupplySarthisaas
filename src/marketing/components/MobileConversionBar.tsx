import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface MobileConversionBarProps {
  onOpenDemo: (planName?: string) => void;
}

export function MobileConversionBar({ onOpenDemo }: MobileConversionBarProps) {
  return (
    <div
      role="region"
      aria-label="Quick actions"
      className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-[#E2E8F0] bg-white/95 backdrop-blur-sm px-3 py-2.5 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
      style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            trackMarketingEvent('demo_booking_click', { location: 'mobile_sticky_bar' });
            onOpenDemo();
          }}
          className="h-10 rounded-lg border border-[#047857] bg-white text-xs font-semibold text-[#047857] active:bg-[#ECFDF5]"
        >
          Book Free Demo
        </button>
        <Link
          to="/onboarding"
          onClick={() => trackMarketingEvent('hero_trial_click', { location: 'mobile_sticky_bar' })}
          className="inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-[#047857] text-xs font-semibold text-white active:bg-[#065F46]"
        >
          Start Free Trial
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

