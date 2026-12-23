import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

interface IndustryItem {
  id: string;
  label: string;
  labelHi: string;
  headline: string;
  description: string;
  bullets: string[];
  exampleTitle: string;
  exampleText: string;
  route: string;
}

const INDUSTRIES: IndustryItem[] = [
  {
    id: 'dairy',
    label: 'Dairy Suppliers',
    labelHi: 'डेयरी सप्लायर्स',
    headline: 'Daily Milk, Paneer & Dairy Deliveries — Billed Once a Month',
    description: 'Manage morning recurring milk, curd and paneer routes with customer-specific rates, digital delivery challans and consolidated monthly bills.',
    bullets: ['Separate rates for hotels, cafes & canteens', 'Numbered digital delivery challans with POD', 'Combine 30/31 daily deliveries into one invoice'],
    exampleTitle: 'Example: Daily Dairy Route',
    exampleText: 'Supply 50 Ltr Milk & 10 kg Paneer daily to ABC Catering. At month-end, convert all 31 challans into one GST or Bill of Supply invoice.',
    route: '/solutions/dairy-suppliers',
  },
  {
    id: 'vegetable',
    label: 'Vegetable Suppliers',
    labelHi: 'सब्जी सप्लायर्स',
    headline: 'Handle Changing Mandi Rates & Morning Requirements Cleanly',
    description: 'Combine orders across customers into one morning procurement sheet, adjust delivered rates before billing and eliminate paper parchi chaos.',
    bullets: ['Item-wise order consolidation for mandi buying', 'Delivered rate adjustment before invoicing', 'Track unbilled deliveries every single day'],
    exampleTitle: 'Example: Mandi Morning Sheet',
    exampleText: '18 restaurant orders consolidated automatically into 120 kg Tomato, 180 kg Onion and 90 kg Potato — ready before 5 AM.',
    route: '/solutions/vegetable-suppliers',
  },
  {
    id: 'fruit',
    label: 'Fruit Suppliers',
    labelHi: 'फल सप्लायर्स',
    headline: 'Organise Crate Orders, Customer Rates & Monthly Billing',
    description: 'Track seasonal fruit rates per buyer, record daily crate deliveries with proof and keep customer ledgers updated automatically.',
    bullets: ['Customer-wise rate cards with effective dates', 'Zero lost handwritten delivery slips', 'Clear pending & overdue payment tracking'],
    exampleTitle: 'Example: Hotel Fruit Supply',
    exampleText: 'Deliver assorted seasonal fruits on fixed weekday schedules and reconcile monthly payments with FIFO allocation.',
    route: '/solutions/vegetable-suppliers',
  },
  {
    id: 'grocery',
    label: 'Grocery Suppliers',
    labelHi: 'किराना / ग्रोसरी',
    headline: 'Manage Large SKU Catalogues, Credit Limits & Repeat Orders',
    description: 'Organise hundreds of grocery items with HSN and GST rates, accept structured repeat orders and monitor customer credit exposure.',
    bullets: ['Buyer portal for easy repeat ordering', 'Credit limit & overdue ageing visibility', 'Tally XML export on Growth & Business'],
    exampleTitle: 'Example: Wholesale Kirana',
    exampleText: 'Regular buyers reorder cooking oil, rice, dal and spices in 2 minutes using their pre-configured customer rates.',
    route: '/solutions/grocery-wholesalers',
  },
  {
    id: 'bakery',
    label: 'Bakery Suppliers',
    labelHi: 'बेकरी सप्लायर्स',
    headline: 'Track Regular Bakery Orders, Dispatches & Customer Billing',
    description: 'Keep daily bread, bun, puff and cake supplies organised across cafes, canteens and retail counters with clear month-end bills.',
    bullets: ['Daily dispatch & delivery challan tracking', 'Customer-specific wholesale rate cards', 'Instant ledger statement & invoice PDFs'],
    exampleTitle: 'Example: Cafe Bakery Run',
    exampleText: 'Track daily morning dispatches to 25 cafes and close monthly billing in minutes instead of weekends.',
    route: '/solutions',
  },
  {
    id: 'catering',
    label: 'Corporate Catering',
    labelHi: 'कॉर्पोरेट कैटरिंग',
    headline: 'Multi-Site Rates & Site-Wise Monthly Invoices Under One Client',
    description: 'Supply multiple office cafeterias under one corporate account with independent site-specific rates (Growth+) and clean site-wise invoices.',
    bullets: ['Site Rate → Customer Rate → Default Rate', 'Separate challans & bills per delivery site', 'Consolidated procurement across all kitchens'],
    exampleTitle: 'Example: Multi-Site Account',
    exampleText: 'ABC Catering Noida (₹58/L), Gurgaon (₹62/L) and Delhi (₹60/L) — each site gets the exact contracted rate automatically.',
    route: '/solutions/corporate-catering-suppliers',
  },
  {
    id: 'horeca',
    label: 'Hotels & Restaurants',
    labelHi: 'होटल व रेस्टोरेंट',
    headline: 'Built for Fast-Moving HORECA & Cloud Kitchen Supply',
    description: 'Accept late-night kitchen orders, track digital proof of delivery, issue credit/debit notes for returns and send accurate GST bills.',
    bullets: ['Self-service ordering portal for chefs & buyers', 'Fast credit/debit notes for short/damaged items', 'Digital POD reduces billing disputes'],
    exampleTitle: 'Example: Cloud Kitchen Network',
    exampleText: 'Kitchen managers place orders directly from their phone; your team dispatches, verifies POD and bills cleanly.',
    route: '/solutions/hotel-restaurant-suppliers',
  },
  {
    id: 'institutional',
    label: 'Institutional Suppliers',
    labelHi: 'संस्थागत सप्लायर्स',
    headline: 'Contract Rates, Multi-Location Delivery & Consolidated Billing',
    description: 'Handle hospitals, hostels, schools and factories with contracted pricing, transparent delivery logs and audit-ready GST invoices.',
    bullets: ['Effective-date contract rate management', 'Numbered challans linked to final invoice', 'Ageing reports for slow-paying accounts'],
    exampleTitle: 'Example: Hostel & Canteen Supply',
    exampleText: 'Track every daily delivery with receiver name and sign-off so month-end billing clearance happens smoothly.',
    route: '/solutions/fmcg-distributors',
  },
];

export function IndustrySolutions({ onOpenDemo }: { onOpenDemo: (planName?: string) => void }) {
  const { lang, t } = useMarketingLang();
  const [activeId, setActiveId] = useState(INDUSTRIES[0].id);
  const active = INDUSTRIES.find((i) => i.id === activeId) ?? INDUSTRIES[0];

  return (
    <section
      id="industries"
      className="border-b border-[#E2E8F0] bg-white py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-10">
          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              {t('Built for Your Industry', 'आपके बिज़नेस के लिए बनाया गया')}
            </p>
            <h2 className="mt-2 font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold tracking-[-0.025em] leading-[1.12] text-[#0F172A]">
              {t('Built for Businesses That Supply Every Day.', 'रोज़ सप्लाई करने वाले बिज़नेस के लिए।')}
            </h2>
            <p className="mt-3 text-base text-[#475569] leading-relaxed max-w-2xl">
              {t(
                'From morning dairy and vegetable runs to multi-site corporate catering and wholesale grocery — SupplySarthi fits your real workflow.',
                'डेयरी और सब्ज़ी की सुबह की सप्लाई से लेकर कॉर्पोरेट कैटरिंग, किराना और होलसेल तक — हर बिज़नेस के लिए तैयार।'
              )}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-[20px] border border-[#E2E8F0] shadow-sm">
              <img
                src="/images/landing/industries-showcase.jpg"
                alt="Fresh vegetables, dairy bottles, grains, and packaged groceries prepared for Indian B2B wholesale supply"
                loading="lazy"
                className="w-full h-[185px] sm:h-[200px] object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* Selector Pills */}
        <div
          id="industries-tabs-grid"
          role="tablist"
          aria-label="Industries supported by SupplySarthi"
          className="flex flex-wrap gap-2 mb-7"
        >
          {INDUSTRIES.map((ind) => {
            const isActive = ind.id === activeId;
            return (
              <button
                key={ind.id}
                type="button"
                role="tab"
                id={`industry-tab-${ind.id}`}
                aria-selected={isActive}
                onClick={() => {
                  setActiveId(ind.id);
                  trackMarketingEvent('industry_page_view', { industry: ind.id, location: 'homepage_tab' });
                }}
                className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${isActive
                    ? 'border-[#047857] bg-[#047857] text-white shadow-sm'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-[#BBF7D0] hover:text-[#047857]'
                  }`}
              >
                {lang === 'hi' ? ind.labelHi : ind.label}
              </button>
            );
          })}
        </div>

        {/* Active Industry Card */}
        <div
          id={`industry-panel-${active.id}`}
          role="tabpanel"
          aria-labelledby={`industry-tab-${active.id}`}
          className="rounded-[24px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 lg:p-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                {lang === 'hi' ? active.labelHi : active.label}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] leading-tight">
                {active.headline}
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {active.description}
              </p>
              <ul className="space-y-2.5 pt-2">
                {active.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm font-medium text-[#334155]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3 pt-3">
                <Link
                  to={active.route}
                  className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] transition-colors"
                >
                  Explore {active.label}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => onOpenDemo()}
                  className="rounded-[12px] border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:border-[#059669]/50 hover:text-[#047857] transition-colors"
                >
                  Book Walkthrough
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[20px] border border-[#BBF7D0] bg-white p-6 shadow-sm space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                  {active.exampleTitle} (Illustrative)
                </p>
                <p className="text-sm sm:text-[15px] font-medium text-[#0F172A] leading-relaxed">
                  {active.exampleText}
                </p>
                <div className="pt-3 border-t border-[#F1F5F9] text-xs text-[#64748B]">
                  Works on mobile &amp; desktop browsers — no mandatory buyer app install required.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
