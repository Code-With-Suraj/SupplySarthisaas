import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { FAQAccordion } from '@/components/public/FAQAccordion';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';
import { PricingSection } from '@/marketing/components/PricingSection';
import { PlanRecommender } from '@/marketing/components/PlanRecommender';
import { DemoBookingModal } from '@/marketing/DemoBookingModal';
import { getPricingEnquiryUrl } from '@/utils/contactLinks';

const PRICING_FAQS = [
  {
    question: 'How does the 14-day free trial work?',
    answer:
      'New supplier accounts receive a 14-day free trial covering up to 25 active customers, 300 monthly orders, and 2 staff seats. It includes customer-wise pricing, ordering, deliveries, GST billing, and ledgers.',
  },
  {
    question: 'Which plans include site-wise pricing and Inventory & Stock Control?',
    answer:
      'Site-wise dynamic pricing (Site Rate > Customer Rate > Default Rate) and the Inventory & Stock Control module are included on the Growth and Business plans.',
  },
  {
    question: 'How do I upgrade or renew a subscription?',
    answer:
      'You can initiate an upgrade request from the Subscription page inside the supplier portal or contact our team on WhatsApp or email for assistance.',
  },
  {
    question: 'What happens when my plan limits are reached?',
    answer:
      'Each plan defines active customer, monthly order, and staff seat limits. If your business outgrows your current tier, you can upgrade to a higher plan or contact us for guidance.',
  },
  {
    question: 'Where can I read refund and subscription terms?',
    answer:
      'Please review our Refund and Cancellation Policy and Terms and Conditions for factual information about cancellations, renewals, and billing enquiries.',
  },
];

export function PricingPage() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | undefined>(undefined);

  function openDemo(planName?: string) {
    setSelectedPlan(planName);
    setDemoOpen(true);
  }

  return (
    <PublicPageLayout>
      <PageSEO
        title="Pricing Plans"
        description="Compare SupplySarthi Starter, Growth, and Business subscription plans in INR with monthly and annual options, customer/order/staff limits, and 14-day free trial."
        path="/pricing"
      />

      <PageHero
        eyebrow="Transparent INR Pricing"
        title="Plans Built for Growing Indian Supply Businesses"
        description="Start with a 14-day free trial and choose a plan based on your active customers, monthly order volume, staff seats, and operational modules."
        breadcrumbs={[{ label: 'Pricing' }]}
      />

      <PricingSection onOpenDemo={openDemo} />
      <PlanRecommender onOpenDemo={openDemo} />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-xs sm:text-sm text-[#475569] leading-relaxed">
          <p>
            Applicable tax treatment (whether GST applies separately or inclusively), automatic
            renewal options, and refund eligibility details should be confirmed prior to payment.
            Read our{' '}
            <Link to="/refund-policy" className="font-semibold text-[#15803D] hover:underline">
              Refund and Cancellation Policy
            </Link>{' '}
            and{' '}
            <Link to="/terms-and-conditions" className="font-semibold text-[#15803D] hover:underline">
              Terms and Conditions
            </Link>
            .
          </p>
        </div>

        <section className="max-w-3xl space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Subscription FAQs</h2>
          <FAQAccordion items={PRICING_FAQS} idPrefix="pricing-faq" />
        </section>

        <SupportContactBlock
          title="Need help selecting the right plan?"
          description="Contact our team to discuss your customer count, monthly orders, or upgrade requirements."
          whatsappMessage={getPricingEnquiryUrl()}
          emailSubjectKey="pricing"
        />
      </div>

      <DemoBookingModal
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        defaultPlan={selectedPlan}
      />
    </PublicPageLayout>
  );
}

