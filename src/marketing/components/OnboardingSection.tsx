import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

const ONBOARDING_STEPS = [
  {
    step: '01',
    title: 'Create your supplier account',
    desc: 'Sign up with your business name, GST details (if registered), state, and document prefixes.',
  },
  {
    step: '02',
    title: 'Add customers, products and rates',
    desc: 'Enter your product catalogue, customer accounts, delivery sites, and negotiated customer-wise rates.',
  },
  {
    step: '03',
    title: 'Create your first order and delivery challan',
    desc: 'Record an order yourself or invite a buyer to place it from their portal, then log delivered quantities.',
  },
  {
    step: '04',
    title: 'Generate invoices and track payments',
    desc: 'Combine eligible unbilled deliveries into a monthly GST invoice, record receipts, and review ledgers.',
  },
];

export function OnboardingSection() {
  return (
    <section
      id="onboarding"
      className="bg-[#F8FAFC] py-16 sm:py-20 border-b border-[#E2E8F0]"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
              Getting Started
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.75rem,3vw,2.35rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
              Get Started With Your Existing Business Process.
            </h2>
          </div>
          <Link
            to="/onboarding"
            onClick={() => trackMarketingEvent('trial_registration_start', { location: 'onboarding_section' })}
            className="inline-flex self-start items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors"
          >
            Create Free Trial Account
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {ONBOARDING_STEPS.map((item) => (
            <article
              key={item.step}
              className="rounded-[14px] border border-[#E2E8F0] bg-white p-5 space-y-2.5"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] border border-[#BBF7D0] font-mono text-xs font-bold text-[#047857]">
                {item.step}
              </span>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">{item.title}</h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{item.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

