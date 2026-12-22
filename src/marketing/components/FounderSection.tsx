import { ArrowRight, Mail, MessageCircle, Phone } from 'lucide-react';
import { BRAND } from '@/config/brand';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface FounderSectionProps {
  onOpenDemo: (planName?: string) => void;
}

export function FounderSection({ onOpenDemo }: FounderSectionProps) {
  return (
    <section
      id="founder"
      className="bg-white py-16 sm:py-20 border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-[16px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-4 flex flex-col items-start md:items-center md:text-center space-y-3">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#047857] text-white font-display text-2xl font-bold shadow-sm">
                SS
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#0F172A]">Suraj Singh</p>
                <p className="text-xs font-medium text-[#047857]">Founder, {BRAND.companyName}</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">{BRAND.brandAttribution}</p>
              </div>
            </div>

            <div className="md:col-span-8 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
                From the Founder
              </p>
              <h2 className="font-display text-2xl sm:text-[1.75rem] font-bold tracking-[-0.02em] leading-[1.2] text-[#0F172A]">
                Built by Someone Who Understands Daily Business Operations.
              </h2>
              <blockquote className="space-y-3 text-sm sm:text-base text-[#475569] leading-relaxed">
                <p>
                  &ldquo;While working in corporate catering and data analytics, I experienced the
                  challenges of managing daily supplies, multiple customer rates, delivery records
                  and monthly reconciliation.
                </p>
                <p>
                  SupplySarthi was created to simplify these everyday business operations and help
                  suppliers maintain better control over their orders, billing and payments.&rdquo;
                </p>
              </blockquote>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    trackMarketingEvent('demo_booking_click', { location: 'founder_section' });
                    onOpenDemo();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors"
                >
                  Book a Personal Demo
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href={BRAND.links.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMarketingEvent('whatsapp_click', { location: 'founder_section' })}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-2.5 text-sm font-semibold text-[#047857] hover:bg-[#DCFCE7] transition-colors"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-1.5 pt-2 border-t border-[#E2E8F0] text-xs text-[#475569]">
                <a href={BRAND.links.phone} className="inline-flex items-center gap-1.5 hover:text-[#047857]">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {BRAND.contact.phoneDisplay}
                </a>
                <a href={BRAND.links.email} className="inline-flex items-center gap-1.5 hover:text-[#047857]">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {BRAND.contact.email}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

