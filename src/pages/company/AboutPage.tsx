import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Layers,
  Receipt,
  ShieldCheck,
  Target,
  Truck,
  Users,
} from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { RelatedPages } from '@/components/public/RelatedPages';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';
import { BRAND } from '@/config/brand';

const CHALLENGES = [
  'Customer orders scattered across late-night WhatsApp messages and phone calls',
  'Excel sheets that struggle to maintain customer-wise and site-specific rates',
  'Daily morning procurement calculations done manually before dispatch',
  'Handwritten delivery challans that are hard to reconcile at month-end',
  'Monthly consolidated GST billing that risks missed deliveries or duplicates',
  'Outstanding payments and running balances tracked across disconnected registers',
];

const AUDIENCE = [
  'Vegetable & Fruit Suppliers',
  'Grocery Wholesalers & FMCG Distributors',
  'Dairy & Cold Chain Suppliers',
  'Food Ingredient & Packaging Suppliers',
  'Hotel, Restaurant & Cloud Kitchen (HORECA) Suppliers',
  'Corporate Catering & Institutional Suppliers',
];

const PRINCIPLES = [
  {
    icon: Target,
    title: 'Built Around Real Workflows',
    description:
      'Every module reflects how Indian B2B supply businesses actually work — from morning order cutoffs and partial deliveries to April–March financial year GST billing.',
  },
  {
    icon: Layers,
    title: 'Connected From Order to Ledger',
    description:
      'Orders feed procurement sheets, deliveries produce challans, challans roll into invoices, and payments update customer ledgers and ageing automatically.',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant Data Separation',
    description:
      'Each supplier business runs in its own isolated workspace. Customer records, contracted rates, and accounting documents stay strictly separated.',
  },
  {
    icon: Users,
    title: 'Practical for Owners, Staff & Buyers',
    description:
      'Responsive web and PWA design makes daily entry straightforward across office desktops, warehouse tablets, and mobile phones.',
  },
];

export function AboutPage() {
  return (
    <PublicPageLayout>
      <PageSEO
        title="About SupplySarthi"
        description="SupplySarthi is a B2B supply and distribution management platform developed by Suraj Automation to help Indian suppliers and distributors manage their daily business operations."
        path="/about"
      />

      <PageHero
        eyebrow={BRAND.brandAttribution}
        title="Simplifying Supply Operations for Indian Businesses"
        description="SupplySarthi is a B2B supply and distribution management platform developed by Suraj Automation to help Indian suppliers and distributors manage their daily business operations."
        breadcrumbs={[{ label: 'About Us' }]}
        actions={
          <>
            <Link
              to="/book-demo"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
            >
              Book a Free Demo
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              Contact Us
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        {/* Our Story & Mission */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">Our Story</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">
              Why SupplySarthi Exists
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#475569]">
              Many Indian B2B suppliers still run high-frequency daily operations on a mix of
              WhatsApp chats, paper challan books, and spreadsheets. As customer counts and delivery
              sites grow, rate mismatches, missed items, month-end billing delays, and unclear
              pending balances become daily friction.
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[#475569]">
              {BRAND.companyName} developed {BRAND.productName} to bring these connected workflows
              into one practical, cloud-based software platform designed specifically for Indian B2B
              supply and distribution.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Our Mission
            </p>
            <h2 className="text-xl font-bold text-[#0F172A]">
              Clarity Across Every Order, Delivery &amp; Rupee
            </h2>
            <p className="text-sm leading-relaxed text-[#475569]">
              Our mission is to give growing Indian wholesalers, distributors, and recurring B2B
              suppliers dependable digital tools that simplify daily ordering, enforce accurate
              contracted rates, streamline GST invoicing, and keep customer receivables transparent.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {[
                { icon: ClipboardList, label: 'Structured Orders' },
                { icon: Truck, label: 'Tracked Deliveries' },
                { icon: Receipt, label: 'Clean GST Billing' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-[#E2E8F0] bg-white p-3 text-center"
                >
                  <item.icon className="h-5 w-5 text-[#15803D] mx-auto mb-1.5" aria-hidden="true" />
                  <p className="text-xs font-semibold text-[#0F172A]">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Challenges We Solve */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <div className="max-w-2xl mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              What We Build
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#0F172A]">
              Operational Challenges SupplySarthi Helps Solve
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {CHALLENGES.map((challenge) => (
              <div
                key={challenge}
                className="flex items-start gap-2.5 rounded-xl border border-[#F1F5F9] bg-[#F8FAFC] p-4"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] mt-0.5" aria-hidden="true" />
                <p className="text-sm text-[#334155] leading-relaxed">{challenge}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Our Approach */}
        <section>
          <div className="max-w-2xl mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Our Approach
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#0F172A]">
              Product Philosophy &amp; Continuous Improvement
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {PRINCIPLES.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-2.5"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D]">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-[#475569]">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Who We Serve */}
        <section className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-6 sm:p-8">
          <div className="max-w-2xl mb-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
              Who We Serve
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#052E16]">
              Designed for Recurring B2B Suppliers in India
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {AUDIENCE.map((item) => (
              <div
                key={item}
                className="rounded-lg border border-[#BBF7D0] bg-white px-4 py-3 text-sm font-medium text-[#14532D]"
              >
                {item}
              </div>
            ))}
          </div>
        </section>

        <SupportContactBlock
          title="Get in Touch With Suraj Automation"
          description="Have questions about how SupplySarthi fits your supply business? Reach out via WhatsApp, phone, or email."
        />

        <RelatedPages
          items={[
            {
              title: 'Features',
              description: 'Explore every implemented module from ordering to Tally XML export.',
              to: '/features',
            },
            {
              title: 'How It Works',
              description: 'See the step-by-step workflow from customer order to payment.',
              to: '/how-it-works',
            },
            {
              title: 'Pricing Plans',
              description: 'Compare Starter, Growth, and Business plans in INR.',
              to: '/pricing',
            },
          ]}
        />
      </div>
    </PublicPageLayout>
  );
}

