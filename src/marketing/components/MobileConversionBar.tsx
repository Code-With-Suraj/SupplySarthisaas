import { MessageCircle } from 'lucide-react';
import { getWhatsAppUrl } from '@/utils/contactLinks';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface MobileConversionBarProps {
  onOpenDemo: (planName?: string) => void;
}

const PREFILLED_MSG =
  'Hello SupplySarthi Team, I am interested in managing my daily supply, delivery challans and monthly billing. Please share a product demo and pricing details.';

export function MobileConversionBar({ onOpenDemo }: MobileConversionBarProps) {
  const waUrl = getWhatsAppUrl(PREFILLED_MSG);

  return (
    <div
      role="region"
      aria-label="Quick actions"
      className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-[#E2E8F0] bg-white/95 backdrop-blur-md px-3 py-2.5 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]"
      style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
    >
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            trackMarketingEvent('demo_booking_click', { location: 'mobile_sticky_bar' });
            onOpenDemo();
          }}
          className="h-11 rounded-[10px] bg-[#047857] text-xs font-semibold text-white active:bg-[#065F46]"
        >
          Book Free Demo
        </button>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackMarketingEvent('whatsapp_click', { location: 'mobile_sticky_bar' })}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-[#047857] bg-[#ECFDF5] text-xs font-semibold text-[#047857] active:bg-[#D1FAE5]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          WhatsApp
        </a>
      </div>
    </div>
  );
}
