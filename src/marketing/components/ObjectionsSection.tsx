import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

const OBJECTIONS: Array<{ question: string; answer: string }> = [
  {
    question: 'Why should I pay when Excel is free?',
    answer:
      'If you serve only a handful of customers with simple cash bills, Excel may still be enough. SupplySarthi becomes worthwhile when daily orders, multiple customer/site rates, delivery challans, monthly GST consolidation, and pending payment tracking start taking hours every week or causing billing mistakes.',
  },
  {
    question: 'I already use Tally. Why do I need SupplySarthi?',
    answer:
      'Tally is built for accounting, not daily supply operations. SupplySarthi handles customer ordering, delivery sites, changing daily rates, delivery challans, digital proof of delivery, and consolidated monthly invoicing — then lets Growth and Business plans export Tally-compatible XML vouchers for your accountant.',
  },
  {
    question: 'What if I have very few customers right now?',
    answer:
      'Start with the 14-day free trial (up to 25 customers) and then the Starter plan. You can upgrade only when your customer count, monthly orders, or feature requirements grow.',
  },
  {
    question: 'What if my staff is not technical?',
    answer:
      'The interface is built around familiar supply tasks — Orders, Challans, Deliveries, Invoices, and Payments — and works cleanly on mobile browsers. Guided help is available via our Help Centre and WhatsApp/email support.',
  },
  {
    question: 'What happens if I exceed my monthly order limit?',
    answer:
      'Each plan defines active customer, monthly order, and staff seat limits. When your usage reaches a plan limit, you can upgrade to the next plan from the Subscription page or contact us for a custom arrangement.',
  },
  {
    question: 'Can I try the software before paying?',
    answer:
      'Yes. New supplier accounts get a 14-day free trial (up to 25 customers, 300 monthly orders, and 2 staff seats). You can test customer ordering, customer-wise pricing, deliveries, challans, GST billing, and ledgers before selecting a paid plan.',
  },
  {
    question: 'Can I cancel my subscription?',
    answer:
      'Yes. Review our Refund & Cancellation Policy for exact terms. You are not locked into an annual plan if you prefer monthly billing.',
  },
  {
    question: 'Are there additional charges?',
    answer:
      'Paid plans are billed at the displayed monthly or annual price shown in the pricing section. Any applicable taxes or payment gateway terms are displayed transparently during checkout and in our Billing/Terms policies.',
  },
  {
    question: 'Can I export my data?',
    answer:
      'Yes. You can export invoices, challans, and customer ledgers as PDFs, spreadsheet/Excel exports from key reports and ledger views, and Tally-compatible XML vouchers (Sales, Receipt, Credit Note, Debit Note) on Growth and Business plans.',
  },
  {
    question: 'What happens to my data when my subscription expires?',
    answer:
      'When a subscription expires after any applicable grace period, portal ordering and write operations are restricted until renewal. See our Data Deletion, Privacy Policy, and Terms pages for retention and account deletion details.',
  },
];

export function ObjectionsSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="pricing-objections"
      className="bg-white py-16 sm:py-20 border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[920px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
            Honest Answers
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            Still Wondering Whether It&rsquo;s Worth It?
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Clear answers to the most common questions before switching from Excel, paper challans, or WhatsApp.
          </p>
        </div>

        <div className="divide-y divide-[#E2E8F0] rounded-[14px] border border-[#E2E8F0] bg-white">
          {OBJECTIONS.map((item, idx) => {
            const isOpen = openIdx === idx;
            const panelId = `objection-panel-${idx}`;
            return (
              <div key={item.question}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => {
                      const next = isOpen ? null : idx;
                      setOpenIdx(next);
                      if (next !== null) {
                        trackMarketingEvent('pricing_objection_open', { index: idx });
                      }
                    }}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm sm:text-base font-semibold text-[#0F172A] hover:text-[#047857] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#047857]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#047857]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    className="px-5 pb-4 text-sm text-[#475569] leading-relaxed"
                  >
                    {item.answer}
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

