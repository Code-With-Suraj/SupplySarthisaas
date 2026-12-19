import { MessageCircle } from 'lucide-react';
import { CONTACT_INFO } from '../data/marketingContent';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

export function WhatsAppButton() {
  const message = encodeURIComponent(
    'Hello SupplySarthi Team, I would like to understand how SupplySarthi can help my supply business.'
  );
  const href = `https://wa.me/${CONTACT_INFO.whatsappNumber}?text=${message}`;

  return (
    <a
      id="floating-whatsapp-btn"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with SupplySarthi on WhatsApp"
      title="Chat on WhatsApp"
      onClick={() => trackMarketingEvent('whatsapp_request_click', { location: 'floating_button' })}
      className="fixed bottom-5 right-5 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#15803D] text-white shadow-lg hover:bg-[#14532D] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
    >
      <MessageCircle className="h-5 w-5" aria-hidden="true" />
    </a>
  );
}

