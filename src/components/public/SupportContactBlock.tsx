import { BRAND } from '@/config/brand';
import { CallButton, EmailButton, WhatsAppButton } from './ContactButtons';
import type { SupportEmailSubjectKey } from '@/utils/contactLinks';
import { cn } from '@/utils/cn';

export function SupportContactBlock({
  title = 'Need assistance from the SupplySarthi team?',
  description = `Reach out to ${BRAND.productName} (${BRAND.brandAttribution}) via WhatsApp, phone, or email for product, account, or policy enquiries.`,
  whatsappMessage,
  emailSubjectKey = 'general',
  className,
}: {
  title?: string;
  description?: string;
  whatsappMessage?: string;
  emailSubjectKey?: SupportEmailSubjectKey;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 sm:p-7',
        className
      )}
    >
      <div className="max-w-2xl">
        <h2 className="text-lg font-bold text-[#052E16]">{title}</h2>
        <p className="mt-1.5 text-sm text-[#14532D] leading-relaxed">{description}</p>
        <p className="mt-2 text-xs text-[#15803D]">
          Phone / WhatsApp: <strong className="whitespace-nowrap">{BRAND.contact.phoneDisplay}</strong>
          {' • '}
          Email: <strong className="break-all">{BRAND.contact.email}</strong>
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <WhatsAppButton message={whatsappMessage} label="Chat on WhatsApp" variant="primary" />
        <CallButton label="Call Us" variant="secondary" />
        <EmailButton subjectKey={emailSubjectKey} label="Send Email" variant="secondary" />
      </div>
    </div>
  );
}

