import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardList,
  CreditCard,
  FileCheck,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  MapPin,
  MessageSquareWarning,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Tags,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';

interface FeatureGroup {
  groupTitle: string;
  items: Array<{
    icon: LucideIcon;
    title: string;
    problem: string;
    benefit: string;
    detail: string;
    badge?: string;
  }>;
}

const FEATURE_GROUPS: FeatureGroup[] = [
  {
    groupTitle: 'Ordering, Customers & Pricing',
    items: [
      {
        icon: ClipboardList,
        title: 'Customer Ordering Portal',
        problem: 'Scattered WhatsApp chats and voice notes cause missed items and quantity errors.',
        benefit: 'Buyers place structured orders directly from their approved product catalogue.',
        detail: 'Supports mobile quick entry, cart management, supplier switching, and order history.',
      },
      {
        icon: Users,
        title: 'Customer Management',
        problem: 'Managing business details, GSTINs, and credit limits across sheets is error-prone.',
        benefit: 'Centralised customer profiles with real-time credit visibility.',
        detail: 'Tracks GSTIN, state codes, billing contacts, credit limits, and linked buyer accounts.',
      },
      {
        icon: MapPin,
        title: 'Multi-Site Management',
        problem: 'Corporate buyers with multiple branches mix up delivery addresses and bills.',
        benefit: 'Keep each delivery location clearly organised under its parent customer.',
        detail: 'Orders, challans, invoices, and site-wise reports stay cleanly tagged per site.',
      },
      {
        icon: IndianRupee,
        title: 'Customer-Specific & Site-Specific Pricing',
        problem: 'Remembering negotiated rates manually leads to billing mistakes and margin loss.',
        benefit: 'Automated priority pricing: Site Rate > Customer Rate > Default Rate.',
        detail: 'Customer-wise pricing is on all plans; site-wise dynamic pricing is on Growth & Business.',
        badge: 'Site-wise: Growth+',
      },
      {
        icon: ClipboardList,
        title: 'Order Management',
        problem: 'No single status view for pending, approved, dispatched, or delivered orders.',
        benefit: 'Full lifecycle tracking from order receipt to delivery and billing.',
        detail: 'Supports both buyer-submitted orders and staff-entered orders.',
      },
    ],
  },
  {
    groupTitle: 'Procurement, Purchases & Inventory',
    items: [
      {
        icon: BarChart3,
        title: 'Demand Planning',
        problem: 'Summing morning mandi quantities manually from every order wastes hours.',
        benefit: 'Automatic item-wise demand consolidation across active customer orders.',
        detail: 'Excludes cancelled and rejected orders; shareable as a procurement sheet.',
      },
      {
        icon: ShoppingBag,
        title: 'Purchases, Vendors & Vendor Accounting',
        problem: 'Supplier purchases, GRNs, and vendor balances live outside the main workflow.',
        benefit: 'Manage purchase orders, goods receipt (GRN), vendor payments, notes, and vendor ledgers.',
        detail: 'Built directly into the Purchases & Vendors module.',
      },
      {
        icon: Boxes,
        title: 'Inventory Management',
        problem: 'Stock shortages, spoilage, and manual stock adjustments go untracked.',
        benefit: 'Monitor stock movements, wastage, adjustments, low-stock alerts, and stock ledger.',
        detail: 'Included on Growth and Business plans.',
        badge: 'Growth+',
      },
    ],
  },
  {
    groupTitle: 'Deliveries, Challans & GST Billing',
    items: [
      {
        icon: Truck,
        title: 'Delivery Management',
        problem: 'Short supplies and partial dispatches create confusion during billing.',
        benefit: 'Record actual delivered quantities and track delivery status clearly.',
        detail: 'Keeps original ordered quantities alongside actual delivered quantities.',
      },
      {
        icon: FileCheck,
        title: 'Delivery Challans',
        problem: 'Paper challan books are easily lost or double-counted at month-end.',
        benefit: 'Digital delivery challans linked directly to orders and billing status.',
        detail: 'Prevents accidental duplicate billing when generating monthly invoices.',
      },
      {
        icon: Tags,
        title: 'Delivered Product Rate Management',
        problem: 'Daily market rate fluctuations force painful manual invoice edits.',
        benefit: 'Adjust eligible unbilled delivery billing rates before invoicing.',
        detail: 'Preserves original order rate history with an audit reason.',
      },
      {
        icon: Receipt,
        title: 'GST Invoice Generation & Monthly Consolidation',
        problem: 'Combining 30+ daily challans into one GST bill takes hours in Excel.',
        benefit: 'Generate daily or monthly consolidated CGST/SGST or IGST Tax Invoices.',
        detail: 'Preserves line-level rate differences and supports printable A4 PDF downloads.',
      },
    ],
  },
  {
    groupTitle: 'Receivables, Reporting & Administration',
    items: [
      {
        icon: Wallet,
        title: 'Payments, Ledger & Outstanding Ageing',
        problem: 'Unclear which invoice a partial receipt settled or who is overdue.',
        benefit: 'FIFO payment allocation, running customer ledger, and ageing buckets.',
        detail: 'Track Not Due, 1–30, 31–60, 61–90, and >90 day overdue balances.',
      },
      {
        icon: FileSpreadsheet,
        title: 'Debit and Credit Notes',
        problem: 'Returns, short weights, and price corrections distort customer balances.',
        benefit: 'Issue structured credit and debit notes that update the ledger automatically.',
        detail: 'Linked cleanly with invoice references and GST adjustments.',
      },
      {
        icon: MessageSquareWarning,
        title: 'Complaints Management',
        problem: 'Quality or quantity disputes get buried inside WhatsApp threads.',
        benefit: 'Log, review, and resolve customer complaints with optional credit note conversion.',
        detail: 'Maintains a clear audit trail for supplier and buyer.',
      },
      {
        icon: BarChart3,
        title: 'Business Reports',
        problem: 'Owners lack visibility into daily sales, GST totals, and collections.',
        benefit: '25 built-in reports covering sales, orders, deliveries, GST, and ageing.',
        detail: 'Review operational and financial summaries without manual spreadsheet stitching.',
      },
      {
        icon: FileText,
        title: 'Tally XML Export',
        problem: 'Re-typing every invoice and receipt into Tally wastes accounting days.',
        benefit: 'Download Tally-compatible XML vouchers for TallyPrime / Tally.ERP 9.',
        detail: 'Covers Sales, Receipt, Credit Note, and Debit Note vouchers (file export workflow).',
      },
      {
        icon: ShieldCheck,
        title: 'Staff Management',
        problem: 'Sharing one owner login exposes sensitive pricing and billing controls.',
        benefit: 'Invite staff with role-based permissions and portal access controls.',
        detail: 'Seat limits follow your active subscription plan.',
      },
    ],
  },
];

export function FeaturesPage() {
  return (
    <PublicPageLayout>
      <PageSEO
        title="Features"
        description="Explore SupplySarthi modules: Customer Ordering Portal, Customer & Site-Wise Pricing, Demand Planning, Purchases, Inventory, Delivery Challans, Monthly GST Billing, Ledgers, Ageing, and Tally XML Export."
        path="/features"
      />

      <PageHero
        eyebrow="Complete B2B Supply Suite"
        title="Everything You Need to Manage Your Supply Business"
        description="Explore every implemented module in SupplySarthi — connected from customer ordering and procurement to delivery challans, GST billing, receivables, and Tally XML export."
        breadcrumbs={[{ label: 'Features' }]}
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
              to="/pricing"
              className="inline-flex items-center rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              View Pricing
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-14">
        {FEATURE_GROUPS.map((group) => (
          <section key={group.groupTitle} className="space-y-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] border-b border-[#E2E8F0] pb-2.5">
              {group.groupTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {group.items.map((item) => (
                <article
                  key={item.title}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6 flex flex-col justify-between hover:border-[#BBF7D0] transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D]">
                        <item.icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      {item.badge && (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      <strong className="text-[#334155]">Challenge:</strong> {item.problem}
                    </p>
                    <p className="text-xs text-[#14532D] leading-relaxed bg-[#F0FDF4] rounded-lg p-2.5 border border-[#DCFCE7]">
                      <strong>Benefit:</strong> {item.benefit}
                    </p>
                    <p className="text-xs text-[#475569] leading-relaxed">{item.detail}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#F1F5F9]">
                    <Link
                      to="/book-demo"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                    >
                      See in demo <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 flex items-center gap-3 text-xs text-[#475569]">
          <CreditCard className="h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
          <p>
            Need help deciding which plan includes site-wise pricing or inventory control?{' '}
            <Link to="/pricing" className="font-semibold text-[#15803D] hover:underline">
              Compare subscription plans
            </Link>
            .
          </p>
        </div>

        <SupportContactBlock
          title="Want a walkthrough of these features?"
          description="Request a free product demonstration tailored to your supply workflow."
        />
      </div>
    </PublicPageLayout>
  );
}

