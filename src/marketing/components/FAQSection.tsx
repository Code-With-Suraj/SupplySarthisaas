import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { LANDING_FAQS } from '../data/marketingContent';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  function toggle(idx: number) {
    setOpenIndex((prev) => {
      const next = prev === idx ? null : idx;
      if (next !== null) {
        trackMarketingEvent('faq_open', { index: idx });
      }
      return next;
    });
  }

  return (
    <section id="faqs" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[880px] px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
            Frequently Asked Questions
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            Answers to Common Questions
          </h2>
        </div>

        <div id="faq-accordion-list" className="divide-y divide-[#E2E8F0] rounded-[14px] border border-[#E2E8F0] bg-white">
          {LANDING_FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            const buttonId = `faq-trigger-${idx}`;
            return (
              <div key={faq.question}>
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-semibold text-[#0F172A] hover:text-[#15803D] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#15803D]"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#15803D]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="px-5 pb-4 text-sm text-[#475569] leading-relaxed"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

