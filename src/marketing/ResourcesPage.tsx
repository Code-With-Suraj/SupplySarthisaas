import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { BRAND } from '@/config/brand';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { trackMarketingEvent } from './utils/marketingAnalytics';

export interface Article {
  slug: string;
  title: string;
  metaDescription: string;
  category: string;
  readTime: string;
  datePublished: string;
  dateModified: string;
  relatedFeature?: { label: string; to: string };
  sections: { heading: string; body: string }[];
}

export const SEO_ARTICLES: Article[] = [
  {
    slug: 'replace-whatsapp-b2b-orders',
    title: 'How Indian Vegetable & HORECA Suppliers Replace WhatsApp Orders with B2B Portals',
    metaDescription: 'Eliminate missed WhatsApp orders, quantity errors, and late-night procurement spreadsheets with a mobile-first B2B customer ordering portal.',
    category: 'B2B Ordering',
    readTime: '5 min read',
    datePublished: '2026-10-15',
    dateModified: '2026-12-20',
    relatedFeature: { label: 'Customer Ordering Portal', to: '/features/customer-ordering-portal' },
    sections: [
      {
        heading: 'Direct Answer: Moving Beyond WhatsApp Orders',
        body: 'To replace scattered WhatsApp orders without confusing regular buyers, invite each customer to a mobile-friendly B2B ordering portal where they see only their approved product list and active rates, submit structured quantities once, and let the software combine every active order into one morning procurement sheet.',
      },
      {
        heading: 'The Hidden Cost of WhatsApp & Voice Note Orders',
        body: 'Wholesalers supplying restaurants, hotels, cloud kitchens, and corporate caterers often receive dozens of late-night WhatsApp messages with ambiguous units (e.g., "5 crate", "10 packet", "half bag"). Consolidating these manually into morning mandi procurement lists leads to missed items, wrong quantities, and unbilled deliveries.',
      },
      {
        heading: 'Mobile-First Ordering for Repeat Daily Buyers',
        body: 'A dedicated B2B ordering portal lets purchase managers and site supervisors enter quantities for their approved catalogue from a mobile browser, review order history, and submit orders cleanly before morning dispatch. Staff can still enter phone orders manually when needed.',
      },
      {
        heading: 'Automatic Demand Consolidation for Morning Procurement',
        body: 'Once customer orders are submitted, SupplySarthi automatically aggregates quantities across all active customers and delivery sites into a single item-wise Procurement Demand Sheet—excluding cancelled or rejected orders automatically.',
      },
      {
        heading: 'Scope Note',
        body: 'SupplySarthi replaces manual WhatsApp order collection with a structured buyer portal; it does not parse free-text WhatsApp messages or connect to the WhatsApp Business API.',
      },
    ],
  },
  {
    slug: 'multi-site-b2b-pricing-engine',
    title: 'Multi-Site & Customer-Wise Pricing in B2B Distribution: Avoiding Rate Leakage',
    metaDescription: 'Learn how 3-level B2B pricing (Site Rate > Customer Rate > Default Rate) prevents margin leakage across corporate catering and multi-branch buyers.',
    category: 'Pricing Strategy',
    readTime: '5 min read',
    datePublished: '2026-10-15',
    dateModified: '2026-12-20',
    relatedFeature: { label: 'Site-Wise Pricing', to: '/features/site-wise-pricing' },
    sections: [
      {
        heading: 'Why Flat Price Lists Break in Indian B2B Supply Chains',
        body: 'A corporate catering client with kitchens in Noida Sector 62, Gurugram Cyber City, and Delhi Okhla rarely pays the exact same rate at every site due to transport distance, local mandi sourcing, or site-specific contracts.',
      },
      {
        heading: 'The 3-Level Pricing Hierarchy',
        body: 'SupplySarthi evaluates every product rate in strict priority: (1) Site-Specific Price (Growth & Business plans), (2) Customer-Specific Price (all plans), and (3) Default Master Price. Because rates are resolved server-side with effective dates, buyers never see outdated rates or another customer’s negotiated pricing.',
      },
      {
        heading: 'Pre-Invoicing Delivered Rate Adjustments',
        body: 'When daily fresh-produce market rates fluctuate between order placement and morning dispatch, suppliers can review and revise billing rates on eligible unbilled deliveries with an audit reason—without altering the original order rate or already posted invoices.',
      },
    ],
  },
  {
    slug: 'monthly-consolidated-gst-invoicing',
    title: 'How to Convert Multiple Delivery Challans into One Monthly GST Invoice',
    metaDescription: 'Step-by-step guide to consolidating daily B2B delivery challans into a single CGST/SGST or IGST monthly invoice while preserving distinct product rates and avoiding duplicate billing.',
    category: 'GST & Billing',
    readTime: '6 min read',
    datePublished: '2026-10-15',
    dateModified: '2026-12-20',
    relatedFeature: { label: 'Monthly Consolidated Billing', to: '/features/monthly-consolidated-billing' },
    sections: [
      {
        heading: 'Direct Answer: Multiple Challan ka Ek Invoice Kaise Banaye',
        body: 'To combine multiple delivery challans into one monthly GST invoice, select the customer and billing month inside SupplySarthi, filter eligible unbilled delivery records, verify each delivery’s applied billing rate, and generate a single consolidated invoice. Every billed challan is locked automatically so it cannot be invoiced twice.',
      },
      {
        heading: 'The Challenge of Daily Deliveries & Monthly Billing',
        body: 'Many HORECA and institutional buyers require daily morning deliveries with a Delivery Challan, followed by a single consolidated GST invoice at month-end. Reconciling 31 challans in Excel often causes missed challans or accidental double billing.',
      },
      {
        heading: 'Preserving Rate Differences Without Averaging',
        body: 'If Potato was delivered at ₹25/kg in week 1 and ₹28/kg in week 3, silently averaging rates creates GST and audit mismatches. SupplySarthi preserves each distinct billing rate and challan reference on the consolidated invoice.',
      },
      {
        heading: 'Compliance Reminder',
        body: 'Always confirm your business’s legal eligibility for periodic consolidated GST invoicing and time-of-supply rules with a qualified Chartered Accountant. SupplySarthi does not file GSTR-1/GSTR-3B automatically.',
      },
    ],
  },
  {
    slug: 'b2b-credit-limit-and-ageing-india',
    title: 'B2B Credit Limit & Receivables Ageing Management for Indian Wholesalers',
    metaDescription: 'Control overdue receivables with real-time available credit checks (Credit Limit - Outstanding - Reserved Orders), FIFO payment allocation, and ageing buckets.',
    category: 'Receivables & Credit',
    readTime: '5 min read',
    datePublished: '2026-10-15',
    dateModified: '2026-12-20',
    relatedFeature: { label: 'Outstanding Payment Tracking', to: '/features/outstanding-payment-tracking' },
    sections: [
      {
        heading: 'Why Checking Only Invoiced Outstanding Is Dangerous',
        body: 'If a customer has a ₹1,00,000 credit limit, ₹60,000 in unpaid invoices, and ₹25,000 in unbilled open orders, their true Available Credit is only ₹15,000. Without reserving credit for unbilled orders, a new ₹20,000 order quietly breaches the limit.',
      },
      {
        heading: 'Atomic Credit Reservation & Conversion',
        body: 'SupplySarthi checks available credit during order placement, reserves credit for open orders, releases it if rejected or cancelled, and converts it into invoice outstanding without double counting upon billing.',
      },
      {
        heading: 'Ageing Buckets & Complaint Credit Notes',
        body: 'Track receivables across Not Due, Due Today, 1–30, 31–60, 61–90, and >90 day buckets. Approved product complaints can generate Credit Notes that immediately update the customer ledger and reduce outstanding balances.',
      },
    ],
  },
  {
    slug: 'different-rates-for-different-customers',
    title: 'How to Maintain Different Product Rates for Different Customers Without Excel Chaos',
    metaDescription: 'Learn a practical system to manage negotiated customer-wise B2B price lists, effective dates, and daily market rate adjustments cleanly.',
    category: 'Pricing Strategy',
    readTime: '4 min read',
    datePublished: '2026-12-20',
    dateModified: '2026-12-20',
    relatedFeature: { label: 'Customer-Wise Pricing', to: '/features/customer-wise-pricing' },
    sections: [
      {
        heading: 'Why Spreadsheets Fail for Customer-Specific Rates',
        body: 'Maintaining one Excel file per customer quickly leads to outdated rates, missed updates after price hikes, and billing disputes when staff pick the wrong sheet during busy morning dispatch.',
      },
      {
        heading: 'Use a Single Priority-Based Rate Structure',
        body: 'Keep one master Default Product Rate for every item (for example, ₹40/kg). Add Customer-Specific overrides only where a buyer has a negotiated contract (for example, ₹38/kg). On Growth and Business plans, add Site-Specific overrides (for example, ₹35/kg) for branches with distinct transport agreements.',
      },
      {
        heading: 'Keep Effective Dates Clear',
        body: 'Always store rate changes with an effective date so past orders and historical invoices remain untouched while new orders automatically pick up the updated price.',
      },
    ],
  },
  {
    slug: 'track-unbilled-deliveries',
    title: 'How to Track Unbilled Deliveries and Prevent Revenue Leakage in Wholesale Supply',
    metaDescription: 'Stop losing track of delivered goods that were never invoiced. Learn how digital delivery challan status tracking protects monthly B2B revenue.',
    category: 'Delivery Operations',
    readTime: '4 min read',
    datePublished: '2026-12-20',
    dateModified: '2026-12-20',
    relatedFeature: { label: 'Delivery Challan Software', to: '/features/delivery-challan-software' },
    sections: [
      {
        heading: 'Where Unbilled Deliveries Hide',
        body: 'In daily supply businesses, revenue leakage rarely happens from theft—it happens when a morning delivery slip falls out of a folder, a partial dispatch is forgotten, or a phone order is delivered before an invoice is raised.',
      },
      {
        heading: 'Track Every Delivery Through Two Clear States',
        body: 'Separating delivery completion from billing completion ensures every challan displays either Unbilled or Invoiced (with its linked invoice number). At month-end, filtering for Unbilled deliveries shows every rupee still waiting to be billed.',
      },
      {
        heading: 'Reconcile Before Generating Invoices',
        body: 'Review actual delivered quantities and adjust any eligible daily billing rates before converting unbilled challans into a consolidated GST invoice.',
      },
    ],
  },
  {
    slug: 'export-sales-invoices-to-tallyprime-xml',
    title: 'How to Export Sales Invoices & Receipts to TallyPrime Using XML',
    metaDescription: 'Practical workflow for mapping Tally ledger names and importing Sales, Receipt, Credit Note, and Debit Note XML files into TallyPrime manually.',
    category: 'Accounting & Tally',
    readTime: '5 min read',
    datePublished: '2026-12-20',
    dateModified: '2026-12-20',
    relatedFeature: { label: 'Tally XML Export', to: '/features/tally-xml-export' },
    sections: [
      {
        heading: 'Manual XML Export vs Live Sync (Clear Difference)',
        body: 'SupplySarthi provides a manual Tally-compatible XML file export workflow on Growth and Business plans. It is not an automatic real-time two-way sync. You download the XML file for your selected date range and import it into TallyPrime or Tally.ERP 9.',
      },
      {
        heading: 'Step 1: Map Your Tally Ledger Names Once',
        body: 'Before exporting, enter the exact ledger names used in your Tally company for Sales, CGST, SGST, IGST, Bank, and Cash so imported vouchers match your chart of accounts cleanly.',
      },
      {
        heading: 'Step 2: Export & Test Import Safely',
        body: 'Generate XML files for Sales, Receipt, Credit Note, or Debit Note vouchers. As good accounting practice, take a Tally company backup or test on a duplicate company before importing a large monthly batch.',
      },
    ],
  },
];

export function ResourcesPage() {
  const { slug } = useParams<{ slug?: string }>();
  const article = slug ? SEO_ARTICLES.find((a) => a.slug === slug) : undefined;

  useEffect(() => {
    if (article) {
      trackMarketingEvent('resource_article_view', { article: article.slug });
    }
  }, [article]);

  if (slug && !article) {
    return <NotFoundPage />;
  }

  return (
    <PublicPageLayout>
      {!article ? (
        <>
          <PageSEO
            title="B2B Distribution, GST Billing & Receivables Guides"
            description="Practical guides for Indian wholesalers, HORECA suppliers, and B2B distributors on replacing WhatsApp orders, site pricing, monthly GST invoicing, and Tally XML export."
            path="/resources"
            jsonLd={[
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${BRAND.siteUrl}/` },
                  { '@type': 'ListItem', position: 2, name: 'Resources', item: `${BRAND.siteUrl}/resources` },
                ],
              },
            ]}
          />
          <PageHero
            eyebrow="Distribution & Accounting Guides"
            title="Resources for Indian B2B Suppliers"
            description="Practical playbooks on B2B customer ordering, multi-site pricing, delivery challans, monthly consolidated GST billing, receivables tracking, and Tally XML export."
            breadcrumbs={[{ label: 'Resources' }]}
          />
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
            <div className="grid md:grid-cols-2 gap-5">
              {SEO_ARTICLES.map((art) => (
                <article
                  key={art.slug}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-6 flex flex-col justify-between hover:border-[#BBF7D0] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] mb-2">
                      <span className="font-semibold text-[#15803D]">{art.category}</span>
                      <span>{art.readTime}</span>
                    </div>
                    <h2 className="text-base font-bold text-[#0F172A]">{art.title}</h2>
                    <p className="text-xs text-[#64748B] mt-2 leading-relaxed">{art.metaDescription}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                    <Link
                      to={`/resources/${art.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      Read Guide <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <span className="text-[11px] text-[#94A3B8]">{art.dateModified}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <PageSEO
            title={`${article.title} | SupplySarthi Resources`}
            description={article.metaDescription}
            path={`/resources/${article.slug}`}
            type="article"
            jsonLd={[
              {
                '@type': 'Article',
                headline: article.title,
                description: article.metaDescription,
                datePublished: article.datePublished,
                dateModified: article.dateModified,
                author: {
                  '@type': 'Organization',
                  name: BRAND.companyName,
                },
                publisher: {
                  '@type': 'Organization',
                  name: BRAND.companyName,
                  logo: {
                    '@type': 'ImageObject',
                    url: `${BRAND.siteUrl}${BRAND.logoPath}`,
                  },
                },
                mainEntityOfPage: `${BRAND.siteUrl}/resources/${article.slug}`,
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: `${BRAND.siteUrl}/` },
                  { '@type': 'ListItem', position: 2, name: 'Resources', item: `${BRAND.siteUrl}/resources` },
                  { '@type': 'ListItem', position: 3, name: article.category, item: `${BRAND.siteUrl}/resources/${article.slug}` },
                ],
              },
            ]}
          />
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
            <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6">
              <Link to="/resources" className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline">
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> All Resources
              </Link>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  {article.category} &middot; {article.readTime}
                </span>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A]">{article.title}</h1>
                <p className="text-xs text-[#64748B]">
                  Published by {BRAND.companyName} &middot; Updated {article.dateModified}
                </p>
              </div>
              <div className="space-y-5 text-sm text-[#334155] leading-relaxed">
                {article.sections.map((s) => (
                  <section key={s.heading}>
                    <h2 className="text-base font-bold text-[#0F172A] mb-1.5">{s.heading}</h2>
                    <p>{s.body}</p>
                  </section>
                ))}
              </div>
              {article.relatedFeature && (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#64748B]">Related product workflow</p>
                    <p className="text-sm font-bold text-[#0F172A]">{article.relatedFeature.label}</p>
                  </div>
                  <Link
                    to={article.relatedFeature.to}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline shrink-0"
                  >
                    Explore feature <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              )}
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#14532D]">Try SupplySarthi Free for 14 Days</p>
                  <p className="text-xs text-[#15803D]">Set up customer orders, pricing, delivery challans, and GST billing in minutes.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/onboarding"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#14532D] transition-colors"
                  >
                    Start 14-Day Free Trial
                  </Link>
                  <Link
                    to="/book-demo"
                    className="inline-flex items-center rounded-lg border border-[#15803D] bg-white px-4 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4] transition-colors"
                  >
                    Book Free Demo
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </>
      )}
    </PublicPageLayout>
  );
}
