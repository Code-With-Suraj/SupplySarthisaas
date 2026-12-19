import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button, Card } from '@/components/ui/primitives';

export interface Article {
  slug: string;
  title: string;
  metaDescription: string;
  category: string;
  hypothesis: string;
  readTime: string;
  sections: { heading: string; body: string }[];
}

export const SEO_ARTICLES: Article[] = [
  {
    slug: 'replace-whatsapp-b2b-orders',
    title: 'How Indian Vegetable & HORECA Suppliers Replace WhatsApp Orders with B2B Portals',
    metaDescription: 'Eliminate missed WhatsApp orders, quantity errors, and late-night procurement spreadsheets with a mobile-first B2B customer ordering portal.',
    category: 'B2B Ordering',
    hypothesis: 'Search Demand Hypothesis: Indian vegetable, dairy, and HORECA suppliers searching for alternatives to manual WhatsApp & phone order taking.',
    readTime: '4 min read',
    sections: [
      {
        heading: 'The Hidden Cost of WhatsApp & Voice Note Orders',
        body: 'Wholesalers supplying restaurants, hotels, cloud kitchens, and corporate caterers often receive dozens of late-night WhatsApp messages with ambiguous units (e.g., "5 crate", "10 packet", "half bag"). Consolidating these manually into morning mandi procurement lists leads to missed items, wrong quantities, and unbilled deliveries.',
      },
      {
        heading: 'Mobile-First Quick Ordering for Repeat Daily Buyers',
        body: 'A dedicated B2B ordering portal lets purchase managers and site supervisors enter quantities for 50+ items on a single compact screen, repeat their previous day order in one tap, and submit orders before your configured daily cut-off time (such as 8:00 PM).',
      },
      {
        heading: 'Automatic Demand Consolidation for Morning Procurement',
        body: 'Once customer orders are submitted, SupplySarthi automatically aggregates quantities across all active customers and delivery sites into a single Procurement Demand Sheet—excluding cancelled or rejected orders—ready to print or share.',
      },
    ],
  },
  {
    slug: 'multi-site-b2b-pricing-engine',
    title: 'Multi-Site & Customer-Wise Pricing in B2B Distribution: Avoiding Rate Leakage',
    metaDescription: 'Learn how 3-level B2B pricing (Site Rate > Customer Rate > Default Rate) prevents margin leakage across corporate catering and multi-branch buyers.',
    category: 'Pricing Strategy',
    hypothesis: 'Search Demand Hypothesis: Distributors managing different negotiated rates per delivery branch (e.g., Noida vs Gurugram sites) seeking rate-control software.',
    readTime: '4 min read',
    sections: [
      {
        heading: 'Why Flat Price Lists Break in Indian B2B Supply Chains',
        body: 'A corporate catering client with kitchens in Noida Sector 62, Gurugram Cyber City, and Delhi Okhla rarely pays the exact same rate at every site due to transport distance, local mandi sourcing, or site-specific contracts.',
      },
      {
        heading: 'The 3-Level Pricing Hierarchy',
        body: 'SupplySarthi evaluates every product rate in strict priority on the backend: (1) Site-Specific Price, (2) Customer-Specific Price, and (3) Default Master Price. Because rates are resolved server-side with effective dates, buyers never see outdated rates or another customer’s negotiated pricing.',
      },
      {
        heading: 'Pre-Invoicing Delivered Rate Adjustments',
        body: 'When daily fresh-produce market rates fluctuate between order placement and morning dispatch, suppliers can review and revise billing rates on unbilled deliveries with an audit reason—without altering the original order rate or already posted invoices.',
      },
    ],
  },
  {
    slug: 'monthly-consolidated-gst-invoicing',
    title: 'Monthly Consolidated GST Invoicing: Turning 31 Delivery Challans into 1 Tax Invoice',
    metaDescription: 'Consolidate daily B2B delivery challans into a single CGST/SGST or IGST monthly invoice while preserving distinct product rates and preventing duplicate billing.',
    category: 'GST & Billing',
    hypothesis: 'Search Demand Hypothesis: Indian B2B distributors needing monthly consolidated GST invoicing from daily delivery challans and Tally XML export.',
    readTime: '5 min read',
    sections: [
      {
        heading: 'The Challenge of Daily Deliveries & Monthly Billing',
        body: 'Many HORECA and institutional buyers require daily morning deliveries with a Delivery Challan, followed by a single consolidated GST invoice at month-end. Reconciling 31 challans in Excel often causes missed challans or accidental double billing.',
      },
      {
        heading: 'Preserving Rate Differences Without Averaging',
        body: 'If Potato was delivered at ₹25/KG in week 1 and ₹28/KG in week 3, silently averaging rates creates GST and audit mismatches. SupplySarthi preserves each distinct billing rate and challan reference on the consolidated invoice.',
      },
      {
        heading: 'CGST/SGST vs IGST & Tally XML Export',
        body: 'SupplySarthi automatically determines intra-state (CGST + SGST) vs inter-state (IGST) tax treatment from supplier and customer state codes, generates A4 Tax Invoices or Bills of Supply, and exports balanced Sales, Receipt, Credit Note, and Debit Note vouchers to Tally XML.',
      },
    ],
  },
  {
    slug: 'b2b-credit-limit-and-ageing-india',
    title: 'B2B Credit Limit & Receivables Ageing Management for Indian Wholesalers',
    metaDescription: 'Control overdue receivables with real-time available credit checks (Credit Limit - Outstanding - Reserved Orders), FIFO payment allocation, and ageing buckets.',
    category: 'Receivables & Credit',
    hypothesis: 'Search Demand Hypothesis: Indian wholesalers struggling with customer credit overruns, unallocated payments, and overdue invoice follow-ups.',
    readTime: '4 min read',
    sections: [
      {
        heading: 'Why Checking Only Invoiced Outstanding Is Dangerous',
        body: 'If a customer has a ₹1,00,000 credit limit, ₹60,000 in unpaid invoices, and ₹25,000 in unbilled open orders, their true Available Credit is only ₹15,000. Without reserving credit for unbilled orders, a new ₹20,000 order quietly breaches the limit.',
      },
      {
        heading: 'Atomic Credit Reservation & Conversion',
        body: 'SupplySarthi locks the customer record during order placement to prevent concurrent overspending, reserves credit for open orders, releases it if rejected/cancelled, and converts it into invoice outstanding without double counting upon billing.',
      },
      {
        heading: 'Ageing Buckets & Complaint Credit Notes',
        body: 'Track receivables across Not Due, Due Today, 1–30, 31–60, 61–90, and >90 day buckets. Approved product complaints generate atomic Credit Notes that immediately update the customer ledger and reduce outstanding balances.',
      },
    ],
  },
];

export function ResourcesPage() {
  const { slug } = useParams<{ slug?: string }>();
  const article = slug ? SEO_ARTICLES.find((a) => a.slug === slug) : undefined;

  useEffect(() => {
    const title = article
      ? `${article.title} | SupplySarthi Resources`
      : 'B2B Distribution, GST Billing & Receivables Guides | SupplySarthi';
    const desc = article
      ? article.metaDescription
      : 'Original guides for Indian wholesalers, HORECA suppliers, and B2B distributors on replacing WhatsApp orders, site pricing, monthly GST invoicing, and credit control.';
    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);
  }, [article]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/"><BrandLogo size={30} /></Link>
          <div className="flex items-center gap-3">
            <Link to="/" className="text-xs font-medium text-[#475569] hover:text-[#15803D]">Home</Link>
            <Link to="/resources" className="text-xs font-medium text-[#15803D]">Resources</Link>
            <Link to="/onboarding"><Button size="sm">Start 14-Day Free Trial</Button></Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {!article ? (
          <div className="space-y-8">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                <BookOpen className="w-3.5 h-3.5" /> Distribution & Accounting Guides
              </span>
              <h1 className="text-2xl sm:text-4xl font-bold mt-3">Resources for Indian B2B Suppliers</h1>
              <p className="text-sm text-[#64748B] mt-2">
                Practical playbooks on B2B customer ordering, multi-site pricing, monthly consolidated GST billing, and receivables management.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {SEO_ARTICLES.map((art) => (
                <Card key={art.slug} className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] mb-2">
                      <span className="font-semibold text-[#15803D]">{art.category}</span>
                      <span>{art.readTime}</span>
                    </div>
                    <h2 className="text-base font-bold text-[#0F172A]">{art.title}</h2>
                    <p className="text-xs text-[#64748B] mt-2 leading-relaxed">{art.metaDescription}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
                    <Link to={`/resources/${art.slug}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline">
                      Read Guide <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : (
          <article className="max-w-3xl mx-auto bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6">
            <Link to="/resources" className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" /> All Resources
            </Link>
            <div>
              <span className="text-xs font-semibold text-[#15803D]">{article.category} • {article.readTime}</span>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1">{article.title}</h1>
              <p className="text-xs text-[#64748B] mt-2 italic">{article.hypothesis}</p>
            </div>
            <div className="space-y-5 text-sm text-[#334155] leading-relaxed">
              {article.sections.map((s) => (
                <section key={s.heading}>
                  <h2 className="text-base font-bold text-[#0F172A] mb-1.5">{s.heading}</h2>
                  <p>{s.body}</p>
                </section>
              ))}
            </div>
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#14532D]">Try SupplySarthi 2.0 Free for 14 Days</p>
                <p className="text-xs text-[#15803D]">Set up your supplier portal, site pricing, and GST invoicing in minutes.</p>
              </div>
              <Link to="/onboarding"><Button size="sm">Start 14-Day Free Trial</Button></Link>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}

