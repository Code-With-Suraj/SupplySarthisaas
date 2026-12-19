export interface FeatureItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  highlights: string[];
  accent: 'indigo' | 'emerald' | 'blue' | 'amber' | 'purple' | 'rose';
}

export interface IndustryTab {
  id: string;
  label: string;
  emoji: string;
  headline: string;
  painPoints: string[];
  solutions: string[];
  exampleMetric: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

import { BRAND } from '@/config/brand';

export const WHATSAPP_NUMBER = BRAND.contact.whatsappNumber;
export const SUPPORT_EMAIL = BRAND.contact.email;
export const SUPPORT_PHONE_DISPLAY = BRAND.contact.phoneDisplay;

export const INDUSTRY_CHIPS = [
  'Vegetable & Fruit Suppliers',
  'HORECA & Cloud Kitchens',
  'Grocery Wholesalers',
  'Dairy Distributors',
  'FMCG Distributors',
  'Corporate Catering',
  'Packaging Suppliers',
];

export const CORE_FEATURES: FeatureItem[] = [
  {
    id: 'cloud',
    badge: 'Cloud Multi-Tenant',
    title: 'Access Anywhere on Mobile & Desktop',
    description:
      'Run your entire B2B distribution operation from your office, mandi warehouse, or phone with Progressive Web App (PWA) support — no heavy servers or local installs.',
    highlights: ['Office, Warehouse & Mobile Sync', 'Installable Android / Desktop PWA', 'Role-Based Staff Access'],
    accent: 'indigo',
  },
  {
    id: 'pricing',
    badge: '3-Level Pricing',
    title: 'Site-Specific & Customer Rate Engine',
    description:
      'Eliminate manual rate leakage with backend-enforced priority pricing: Site-Specific Price overrides Customer-Specific Price, which overrides Default Product Price.',
    highlights: ['Effective-Date Rate Rules', 'Bulk Spreadsheet Price Editor', 'Zero Frontend Tampering'],
    accent: 'emerald',
  },
  {
    id: 'ordering',
    badge: 'Buyer Portal',
    title: 'Multi-Supplier Self-Service Ordering',
    description:
      'Give corporate buyers, hotels, and retailers a clean ordering portal. One buyer account can connect to multiple suppliers without mixing carts, rates, or ledgers.',
    highlights: ['50-Item Daily Order in Seconds', 'Supplier Switcher with Separate Carts', 'QR & WhatsApp Customer Invites'],
    accent: 'blue',
  },
  {
    id: 'procurement',
    badge: 'Demand Planning',
    title: 'Consolidated Morning Procurement Sheet',
    description:
      'Automatically combine incoming orders from every customer and delivery site into a single item-wise demand sheet before morning mandi purchasing and dispatch.',
    highlights: ['Order Cutoff Scheduling', 'Partial Delivery Tracking', 'A4 Digital Delivery Challans'],
    accent: 'amber',
  },
  {
    id: 'billing',
    badge: 'GST & Consolidation',
    title: '31 Daily Challans → 1 Monthly GST Invoice',
    description:
      'Generate compliant daily or monthly consolidated CGST, SGST, and IGST Tax Invoices per customer or site while preserving line-level daily rate changes.',
    highlights: ['Duplicate Billing Prevention', 'A4 PDF Tax Invoice Export', 'Indian FY Series (Apr–Mar)'],
    accent: 'purple',
  },
  {
    id: 'ledger',
    badge: 'Credit & Tally XML',
    title: 'Live Ageing Ledger & Tally XML Sync',
    description:
      'Protect cash flow with real-time credit limit checks, FIFO payment allocation, quality complaint credit notes, and one-click Tally-compatible XML voucher exports.',
    highlights: ['0–30 / 31–60 / 60+ Ageing Buckets', 'Instant Credit Notes for Damages', 'Error-Free Tally XML Export'],
    accent: 'rose',
  },
];

export const USP_CARDS = [
  {
    tag: 'Zero Rate Leakage',
    title: 'Backend-Enforced 3-Level Pricing',
    description:
      'If Noida Sector 62 pays ₹25/KG and Gurugram Cyber City pays ₹27/KG for the same item, SupplySarthi applies the exact contracted rate automatically in PostgreSQL.',
  },
  {
    tag: '31-to-1 Monthly Billing',
    title: 'Monthly Consolidated GST Invoicing',
    description:
      'Stop making 30 separate invoices per client. Consolidate an entire month of unbilled delivery challans into one GST Tax Invoice with accurate daily rates intact.',
  },
  {
    tag: 'Built for Scale',
    title: 'Multi-Supplier Buyer Network',
    description:
      'Unlike single-shop apps, buyers log in once and order from Vegetable, Dairy, and Grocery suppliers on the same platform with complete data isolation.',
  },
];

export const INDUSTRY_TABS: IndustryTab[] = [
  {
    id: 'produce',
    label: 'Vegetables & Fruits',
    emoji: '🥬',
    headline: 'Built for Daily Fluctuating Mandi Rates & Morning Dispatch',
    painPoints: [
      'Late-night WhatsApp voice notes and scribbled order lists cause wrong items.',
      'Daily mandi rate fluctuations lead to billing disputes at month-end.',
      'Tracking short supply, spoilage, and returns across 20+ sites is chaotic.',
    ],
    solutions: [
      'Site managers place structured orders before your cutoff time from mobile.',
      'Adjust actual delivered qty & daily rate at dispatch without losing history.',
      'Convert 31 daily delivery challans into 1 clean monthly GST/non-GST bill.',
    ],
    exampleMetric: '1,240+ KG daily demand consolidated in 1 click',
  },
  {
    id: 'horeca',
    label: 'HORECA & Cloud Kitchens',
    emoji: '🍽️',
    headline: 'Effortless Multi-Outlet Ordering for Hotels & Restaurants',
    painPoints: [
      'Each kitchen outlet orders separately with different contracted rates.',
      'Chefs forget to check credit limits or pending overdue invoices.',
      'Reconciling damaged/short-weight claims over WhatsApp takes hours.',
    ],
    solutions: [
      'Site-scoped buyer logins show only each outlet’s approved catalog & rate.',
      'Real-time credit checks flag overdue accounts before dispatch.',
      'Structured Issue Box converts approved claims directly into Credit Notes.',
    ],
    exampleMetric: '3-level pricing: Site > Customer > Default',
  },
  {
    id: 'grocery',
    label: 'Grocery & FMCG',
    emoji: '📦',
    headline: 'High-SKU Wholesale Distribution with FIFO Receivables',
    painPoints: [
      'Maintaining separate Excel rate sheets for 100+ retailers causes errors.',
      'Partial payments leave accountants guessing which invoice is settled.',
      'Re-typing every invoice into Tally wastes days every month.',
    ],
    solutions: [
      'Bulk Excel-like price matrix manages customer and site rates in minutes.',
      'FIFO payment allocation automatically updates running ledger & ageing.',
      'One-click Tally XML export creates import-ready vouchers instantly.',
    ],
    exampleMetric: 'Save 15+ hours/month on Tally reconciliation',
  },
  {
    id: 'dairy',
    label: 'Dairy & Cold Chain',
    emoji: '🥛',
    headline: 'Recurring Morning Runs, Challans & Accurate Site Ledgers',
    painPoints: [
      'Early morning dispatches leave zero time for manual challan writing.',
      'Frequent qty changes at delivery create mismatch between challan and bill.',
      'Delayed collections from cafeterias and bakeries squeeze working capital.',
    ],
    solutions: [
      'Mobile-friendly partial delivery recording logs exact crates delivered.',
      'Every challan automatically links to its order and blocks duplicate billing.',
      'Live ageing buckets highlight 0–30, 31–60, and 60+ day overdue dues.',
    ],
    exampleMetric: '100% challan-to-invoice audit trail',
  },
  {
    id: 'catering',
    label: 'Corporate Catering',
    emoji: '🏢',
    headline: 'Multi-Site Institutional Supply with Strict Compliance',
    painPoints: [
      'One corporate client operates 10+ canteen sites with unique GST/billing rules.',
      'Procurement teams demand transparent downloadable challans and statements.',
      'Missing PO/site references delay invoice approvals for weeks.',
    ],
    solutions: [
      'Dedicated site profiles, GSTIN handling, and site-wise statement views.',
      'Buyer self-service portal gives 24/7 access to invoices and challans.',
      'Full audit log tracks every order, delivery, rate update, and payment.',
    ],
    exampleMetric: 'Multi-site statements & A4 PDF Tax Invoices',
  },
];

export const ERP_COMPARISON_ROWS = [
  {
    label: 'Setup Time',
    traditional: '3–6 months with consultants',
    supplysarthi: 'Onboard in 2 minutes (14-day free trial)',
  },
  {
    label: 'Monthly Cost',
    traditional: '₹25,000–₹1,50,000+ plus AMC',
    supplysarthi: 'Starts at ₹499/month (₹4,999/year)',
  },
  {
    label: 'Customer Ordering Portal',
    traditional: 'Rarely included / paid add-on',
    supplysarthi: 'Built-in multi-supplier buyer portal',
  },
  {
    label: '3-Level Site Pricing',
    traditional: 'Complex manual customization',
    supplysarthi: 'Native Site > Customer > Default engine',
  },
  {
    label: 'Monthly 31→1 GST Consolidation',
    traditional: 'Manual spreadsheet merging',
    supplysarthi: 'One-click consolidation (no duplicates)',
  },
  {
    label: 'Mobile & Warehouse Usability',
    traditional: 'Heavy desktop-only interface',
    supplysarthi: 'Fast cloud PWA on phone & desktop',
  },
  {
    label: 'Tally Accounting Compatibility',
    traditional: 'Costly third-party connectors',
    supplysarthi: 'Built-in Tally XML voucher export',
  },
];

export const LANDING_FAQS: FaqItem[] = [
  {
    question: 'Can one customer buy from multiple suppliers on SupplySarthi?',
    answer:
      'Yes. A buyer logs in once and can switch between connected suppliers seamlessly without losing their supplier-specific cart, 3-level site pricing, or credit ledger context.',
  },
  {
    question: 'How does 3-level site-specific pricing work?',
    answer:
      'SupplySarthi evaluates rates in strict backend priority: Site-Specific Price first, Customer-Specific Price second, and Default Product Price third. This prevents manual rate mistakes and revenue leakage across multi-site clients.',
  },
  {
    question: 'Can we generate one monthly GST invoice for 31 daily deliveries?',
    answer:
      'Yes. Suppliers can select any customer, delivery site, and month to consolidate all unbilled delivery challans into a single GST Tax Invoice (CGST/SGST or IGST) while preserving exact line-level rate differences and preventing duplicate billing.',
  },
  {
    question: 'How is SupplySarthi different from Vyapar, Marg, or Tally?',
    answer:
      'Generic accounting tools focus mainly on creating bills after dispatch. SupplySarthi runs the complete daily B2B supply chain before and after billing: customer self-service ordering, consolidated demand planning, partial delivery challans, quality claims with credit notes, FIFO ageing ledgers, and one-click Tally XML export so your accountant keeps using Tally seamlessly.',
  },
  {
    question: 'Does SupplySarthi support Indian GST, numbering, and financial years?',
    answer:
      'Yes. SupplySarthi is built specifically for India with ₹ Indian numbering (en-IN), DD-MM-YYYY dates, Asia/Kolkata timezone, April–March financial year prefixes, HSN codes, and automatic intra-state (CGST/SGST) vs inter-state (IGST) calculation.',
  },
  {
    question: 'What is included in the pricing plans?',
    answer:
      'Every plan starts with a 14-day free trial. Paid plans are Starter (₹499/month or ₹4,999/year for up to 25 customers & 300 orders/month), Growth (₹999/month or ₹9,999/year for up to 100 customers & 1,500 orders/month), and Business (₹1,999/month or ₹19,999/year for up to 500 customers & 5,000 orders/month). All plans include GST invoicing, delivery challans, FIFO ledger ageing, buyer portal, and Tally XML export.',
  },
  {
    question: 'What happens to our accounting data if our subscription expires?',
    answer:
      'Your invoices, delivery challans, customer ledgers, and historical accounting records are never deleted. You can renew your plan anytime to immediately restore full ordering and billing operations.',
  },
];

