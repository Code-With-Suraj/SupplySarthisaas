import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';

const STEPS = [
  {
    number: '01',
    title: 'Set up your business',
    description:
      'Register your supplier workspace, configure your business name, GSTIN, state code, bank details, and April–March financial year invoice series inside Business Settings.',
  },
  {
    number: '02',
    title: 'Add products, customers and delivery sites',
    description:
      'Create your product catalogue with units, HSN codes, and GST rates. Add customer accounts and multiple delivery sites under each customer where needed.',
  },
  {
    number: '03',
    title: 'Configure customer and site-specific prices',
    description:
      'Assign negotiated customer-wise rates (all plans) or site-specific rates (Growth & Business plans). The pricing engine applies priority order: Site Rate > Customer Rate > Default Rate.',
  },
  {
    number: '04',
    title: 'Receive and manage customer orders',
    description:
      'Invite buyers to place orders directly via the Customer Ordering Portal, or enter orders on their behalf from the Orders module.',
  },
  {
    number: '05',
    title: 'Plan procurement and purchases',
    description:
      'Open Demand Planning to view consolidated item-wise totals across active orders. Manage vendors, purchase orders, GRNs, and vendor ledgers inside Purchases & Vendors.',
  },
  {
    number: '06',
    title: 'Manage deliveries and delivery challans',
    description:
      'Record actual delivered quantities, generate linked digital delivery challans, and revise eligible unbilled delivery rates before invoicing when daily market prices change.',
  },
  {
    number: '07',
    title: 'Generate GST invoices',
    description:
      'Create daily or monthly consolidated GST Tax Invoices (CGST/SGST for intra-state, IGST for inter-state) from eligible unbilled delivery records with printable A4 PDF output.',
  },
  {
    number: '08',
    title: 'Record payments and track outstanding balances',
    description:
      'Record customer receipts with FIFO allocation, issue credit/debit notes as needed, and monitor running customer ledgers and overdue ageing buckets.',
  },
  {
    number: '09',
    title: 'Review business reports and export supported data',
    description:
      'Explore 25 built-in reports for sales, GST, deliveries, and ageing, and download Tally-compatible XML vouchers (Sales, Receipt, Credit Note, Debit Note) for import into TallyPrime or Tally.ERP 9.',
  },
];

export function HowItWorksPage() {
  return (
    <PublicPageLayout>
      <PageSEO
        title="How It Works"
        description="See how SupplySarthi takes your B2B supply business step-by-step from setup, pricing, customer ordering, procurement, and delivery challans to monthly GST billing, payments, and Tally XML export."
        path="/how-it-works"
      />

      <PageHero
        eyebrow="End-to-End B2B Workflow"
        title="From Customer Orders to Payments"
        description="A practical 9-step workflow built around how Indian wholesale suppliers, distributors, and recurring B2B delivery businesses operate every day."
        breadcrumbs={[{ label: 'How It Works' }]}
        actions={
          <Link
            to="/book-demo"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
          >
            Book a Free Demo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {STEPS.map((step) => (
            <article
              key={step.number}
              className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-3"
            >
              <span className="inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-lg bg-[#15803D] px-2 text-xs font-bold text-white">
                {step.number}
              </span>
              <h2 className="text-base font-bold text-[#0F172A]">{step.title}</h2>
              <p className="text-sm leading-relaxed text-[#475569]">{step.description}</p>
            </article>
          ))}
        </div>

        {/* Monthly Consolidated Billing Example */}
        <section className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-6 sm:p-8 space-y-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Practical Example
            </p>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#052E16]">
              Monthly Consolidated GST Billing (Daily Challans → 1 Tax Invoice)
            </h2>
            <p className="mt-2 text-sm text-[#14532D] leading-relaxed">
              Instead of manually merging 30+ handwritten slips at month-end, SupplySarthi groups
              eligible unbilled delivery records for a customer, site, and month into one invoice —
              preserving line-level daily rate differences and preventing duplicate billing.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {[
              {
                title: 'Daily Deliveries',
                text: 'Week 1: Potato 50 kg @ ₹25.00/kg\nWeek 3: Potato 40 kg @ ₹28.00/kg',
              },
              {
                title: 'Linked Challans',
                text: 'Each delivery creates a linked Delivery Challan marked "Unbilled".',
              },
              {
                title: '1 Monthly GST Invoice',
                text: 'Preserves both ₹25.00 and ₹28.00 rates separately with GST breakdown.',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-[#BBF7D0] bg-white p-4 space-y-1.5"
              >
                <p className="flex items-center gap-1.5 text-sm font-bold text-[#0F172A]">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  {card.title}
                </p>
                <p className="text-xs leading-relaxed text-[#475569] whitespace-pre-line">
                  {card.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        <SupportContactBlock
          title="See This Workflow With Your Own Use Case"
          description="Book a free product walkthrough to see how orders, site-wise rates, challans, and GST billing fit your business."
        />
      </div>
    </PublicPageLayout>
  );
}

