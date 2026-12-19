import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';

interface IndustryEntry {
  id: string;
  name: string;
  challenge: string;
  workflow: string;
  example: string;
  features: string[];
}

const INDUSTRIES: IndustryEntry[] = [
  {
    id: 'vegetables',
    name: 'Vegetable Suppliers',
    challenge: 'Daily mandi rate fluctuations, late-night WhatsApp order lists, and short-supply billing disputes.',
    workflow: 'Collect structured buyer orders, consolidate morning mandi totals, revise daily delivered rates before billing, and issue monthly consolidated bills.',
    example: 'Three client orders for Potato (20 kg + 35 kg + 15 kg) automatically combine into a 70 kg morning procurement requirement.',
    features: ['Demand Planning', 'Delivered Rate Adjustment', 'Monthly Consolidated Billing'],
  },
  {
    id: 'fruits',
    name: 'Fruit Suppliers',
    challenge: 'Frequent crate/weight variations on delivery and spoilage claims from hotels and retailers.',
    workflow: 'Record actual delivered quantities on dispatch, log spoilage or shortage complaints, and issue credit notes that update ledgers accurately.',
    example: 'Short-weight claims are approved as structured Credit Notes directly against the customer ledger.',
    features: ['Partial Delivery Tracking', 'Complaints & Credit Notes', 'Delivery Challans'],
  },
  {
    id: 'grocery',
    name: 'Grocery Suppliers',
    challenge: 'Large repeat SKU lists managed on Excel with frequent rate mismatches and manual Tally entry.',
    workflow: 'Organise products with HSN and GST rates, enable buyer repeat ordering, track purchases, and export Tally XML vouchers.',
    example: 'Accountants download balanced Sales, Receipt, and Credit Note XML vouchers instead of re-typing bills.',
    features: ['Product Catalogue & HSN', 'Customer Ordering Portal', 'Tally XML Export'],
  },
  {
    id: 'fmcg',
    name: 'FMCG Distributors',
    challenge: 'High order volumes across dozens of retailers with partial payments and overdue credit risk.',
    workflow: 'Manage active credit limits, record receipts with FIFO allocation, and track overdue invoices across ageing buckets.',
    example: 'Live ageing buckets highlight 1–30, 31–60, and 60+ day overdue balances before new dispatches.',
    features: ['Credit Limit Tracking', 'FIFO Payment Allocation', 'Ageing Analysis'],
  },
  {
    id: 'dairy',
    name: 'Dairy Suppliers',
    challenge: 'Tight early-morning dispatch windows leave little time for handwritten challans and daily billing.',
    workflow: 'Record recurring daily delivered quantities quickly, link every delivery to a digital challan, and consolidate bills monthly.',
    example: 'Morning crate deliveries roll cleanly into one month-end invoice with every challan referenced.',
    features: ['Digital Delivery Challans', 'Customer-Wise Rates', 'Monthly Billing'],
  },
  {
    id: 'ingredients',
    name: 'Food Ingredient Suppliers',
    challenge: 'Contracted B2B rates vary across kitchens and bakeries, with strict GST invoicing needs.',
    workflow: 'Set effective-date customer and site pricing, track batch/vendor purchases, and generate compliant GST Tax Invoices.',
    example: 'Maintain separate HSN and GST rates across dry ingredients, oils, and spices in one catalogue.',
    features: ['Effective-Date Pricing', 'Purchases & Vendors', 'GST Invoicing'],
  },
  {
    id: 'hotels',
    name: 'Hotel Suppliers',
    challenge: 'Multiple kitchen departments order independently and expect spotless monthly statements.',
    workflow: 'Provide kitchen teams a clean ordering portal while keeping head office billing, challans, and ledgers organised.',
    example: 'Hotel accounts teams review all linked delivery challans alongside each monthly GST invoice.',
    features: ['Buyer Portal', 'Site-Wise Organisation', 'A4 PDF Tax Invoices'],
  },
  {
    id: 'restaurants',
    name: 'Restaurant Suppliers',
    challenge: 'Frequent last-minute order edits and mixed daily/monthly billing cycles across outlets.',
    workflow: 'Track pending and delivered order status clearly and combine unbilled deliveries per outlet billing cycle.',
    example: 'Each restaurant branch gets independent order history and accurate delivered billing rates.',
    features: ['Order Status Tracking', 'Multi-Site Accounts', 'Customer Ledger'],
  },
  {
    id: 'catering',
    name: 'Corporate Catering Suppliers',
    challenge: 'One corporate client operates multiple canteen sites, each with distinct negotiated rates.',
    workflow: 'Configure site-specific rates on Growth/Business plans, consolidate total daily procurement, and bill per site.',
    example: 'Noida Sector 62 and Gurugram Cyber City keep independent contracted rates under one corporate account.',
    features: ['Site-Wise Dynamic Pricing', 'Consolidated Procurement', 'Site-Wise Reports'],
  },
  {
    id: 'institutional',
    name: 'Institutional Suppliers',
    challenge: 'Strict documentation, audit trails, and timely receivables tracking across recurring contracts.',
    workflow: 'Maintain linked order-to-challan-to-invoice records, role-based staff access, and 25 built-in business reports.',
    example: 'Finance teams monitor GST summaries, collection registers, and ageing reports without Excel stitching.',
    features: ['Role-Based Staff Access', 'Audit-Ready Challans', '25 Built-In Reports'],
  },
];

export function SolutionsPage() {
  return (
    <PublicPageLayout>
      <PageSEO
        title="Industry Solutions"
        description="Discover how SupplySarthi supports vegetable, fruit, grocery, FMCG, dairy, food ingredient, hotel, restaurant, corporate catering, and institutional suppliers in India."
        path="/solutions"
      />

      <PageHero
        eyebrow="Industry Solutions"
        title="Supply Management for Your Industry"
        description="Purpose-built workflows for recurring B2B supply, distribution, and wholesale businesses across India."
        breadcrumbs={[{ label: 'Solutions' }]}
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

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {INDUSTRIES.map((ind) => (
            <article
              key={ind.id}
              id={ind.id}
              className="scroll-mt-24 rounded-2xl border border-[#E2E8F0] bg-white p-6 flex flex-col justify-between hover:border-[#BBF7D0] transition-colors"
            >
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#0F172A]">{ind.name}</h2>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  <strong className="text-[#334155]">Common Challenge:</strong> {ind.challenge}
                </p>
                <p className="text-sm text-[#475569] leading-relaxed">{ind.workflow}</p>
                <div className="rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] p-3 text-xs text-[#14532D] leading-relaxed">
                  <strong>Example:</strong> {ind.example}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {ind.features.map((feat) => (
                    <span
                      key={feat}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#334155]"
                    >
                      <CheckCircle2 className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
                      {feat}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-5 pt-3 border-t border-[#F1F5F9]">
                <Link
                  to="/book-demo"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                >
                  Request a demo for {ind.name}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        <SupportContactBlock
          title="Supplying a different B2B category?"
          description="Tell us about your ordering and billing workflow and we will help you evaluate SupplySarthi."
        />
      </div>
    </PublicPageLayout>
  );
}

