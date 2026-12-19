import { useEffect, useState } from 'react';
import { ArrowUp, Calendar, Check, Copy, Mail, MessageCircle, Phone } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';
import {
  getCallUrl,
  getSubjectEmailUrl,
  getSupportEmailUrl,
  getWhatsAppUrl,
  type SupportEmailSubjectKey,
} from '@/utils/contactLinks';

const VARIANT_CLASSES = {
  primary: 'bg-[#15803D] text-white hover:bg-[#14532D] border border-transparent',
  secondary: 'bg-white text-[#0F172A] border border-[#CBD5E1] hover:bg-[#F8FAFC]',
  outlineGreen: 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] hover:bg-[#DCFCE7]',
  dark: 'bg-[#052E16] text-white hover:bg-[#14532D] border border-transparent',
} as const;

type ButtonVariant = keyof typeof VARIANT_CLASSES;

export function WhatsAppButton({
  message,
  label = 'Chat on WhatsApp',
  variant = 'primary',
  className,
}: {
  message?: string;
  label?: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  return (
    <a
      href={getWhatsAppUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

export function EmailButton({
  subjectKey,
  subject,
  body,
  label = 'Send Email',
  variant = 'secondary',
  className,
}: {
  subjectKey?: SupportEmailSubjectKey;
  subject?: string;
  body?: string;
  label?: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  const href = subjectKey
    ? getSubjectEmailUrl(subjectKey, body)
    : getSupportEmailUrl({ subject, body });
  return (
    <a
      href={href}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

export function CallButton({
  label = 'Call Us',
  variant = 'secondary',
  className,
}: {
  label?: string;
  variant?: ButtonVariant;
  className?: string;
}) {
  return (
    <a
      href={getCallUrl()}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

export function CopyEmailButton({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(BRAND.contact.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in insecure contexts.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label="Copy official email address"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] transition-colors',
        className
      )}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
          <span className="text-[#15803D]">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Copy Email</span>
        </>
      )}
    </button>
  );
}

export function BusinessAttribution({ className }: { className?: string }) {
  return (
    <p className={cn('text-xs font-medium text-[#475569]', className)}>
      <span className="font-semibold text-[#0F172A]">{BRAND.productName}</span> — {BRAND.brandAttribution}
    </p>
  );
}

export function LastUpdatedDate({ date, className }: { date: string; className?: string }) {
  return (
    <p className={cn('inline-flex items-center gap-1.5 text-xs text-[#475569]', className)}>
      <Calendar className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
      <span>Last updated: {date}</span>
    </p>
  );
}

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-20 right-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#14532D] shadow-md hover:bg-[#F0FDF4] transition-colors md:bottom-6 md:right-6"
    >
      <ArrowUp className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

