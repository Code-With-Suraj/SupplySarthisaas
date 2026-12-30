import { ArrowRight, Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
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
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 lg:px-8">
        <div className="rounded-[16px] border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-6 md:gap-0">
            <div className="md:col-span-5 p-4 sm:p-6 md:pr-0">
              <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
                <img
                  src="/images/landing/founder-suraj-singh.jpg"
                  alt="Suraj Singh — Founder of Suraj Automation and creator of SupplySarthi"
                  loading="lazy"
                  className="w-full h-auto object-cover"
                />
              </div>
              <div className="mt-2.5 text-center">
                <p className="font-display text-sm font-bold text-[#0F172A]">Suraj Singh</p>
                <p className="text-xs font-medium text-[#047857]">
                  Founder, {BRAND.companyName}
                </p>
              </div>
            </div>

            <div className="md:col-span-7 px-6 pb-8 pt-0 sm:px-10 md:py-10 flex flex-col justify-center space-y-4">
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
                <a
                  href={BRAND.links.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackMarketingEvent('instagram_click', { location: 'founder_section' })}
                  className="inline-flex items-center gap-1.5 hover:text-[#047857]"
                >
                  <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                  {BRAND.social.instagramHandle}
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

