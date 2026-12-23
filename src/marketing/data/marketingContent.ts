import { BRAND } from '@/config/brand';

export const CONTACT_INFO = {
  vendor: BRAND.companyName,
  product: BRAND.productName,
  version: BRAND.productVersion,
  whatsappNumber: BRAND.contact.whatsappNumber,
  phoneDisplay: BRAND.contact.phoneDisplay,
  email: BRAND.contact.email,
  hours: '',
  siteUrl: BRAND.siteUrl,
};

export const CREDIBILITY_ITEMS = [
  'Designed for Indian Supply Businesses',
  'GST Invoice Generation',
  'Customer Ordering Portal',
  'Site-Wise Pricing',
  'Tally XML Export',
];

export const PROBLEM_SOLUTION_PAIRS = [
  {
    problemTitle: 'Orders scattered across WhatsApp messages',
    problemDetail: 'Late-night texts, voice notes, and phone calls lead to missed items and quantity mistakes.',
    solutionTitle: 'Organised customer ordering and centralised order management',
    solutionDetail: 'Customers submit structured orders through a dedicated portal, or staff enter them directly in one place.',
  },
  {
    problemTitle: 'Different customers and sites have different rates',
    problemDetail: 'Remembering negotiated prices across branches in Excel frequently causes wrong billing rates.',
    solutionTitle: 'Customer-wise and site-wise rate management',
    solutionDetail: 'Apply backend-enforced priority rules: Site Rate → Customer Rate → Default Product Rate.',
  },
  {
    problemTitle: 'Manual morning procurement calculations',
    problemDetail: 'Summing up every customer’s item quantities manually before mandi purchasing wastes early hours.',
    solutionTitle: 'Consolidated item-wise purchase requirements',
    solutionDetail: 'Automatically combine pending orders into a single item-wise procurement sheet ready to view or export.',
  },
  {
    problemTitle: 'Multiple delivery challans at month-end',
    problemDetail: 'Checking 30+ paper challans to build a monthly GST bill causes missed deliveries or duplicate billing.',
    solutionTitle: 'Consolidated GST invoice generation',
    solutionDetail: 'Combine eligible unbilled delivery challans into one monthly GST invoice while keeping records organised.',
  },
  {
    problemTitle: 'Difficulty tracking pending payments',
    problemDetail: 'Scattered receipts leave teams guessing which invoice is settled and which customer is overdue.',
    solutionTitle: 'Customer ledger and outstanding ageing',
    solutionDetail: 'Record payments with FIFO allocation, track running balances, and review overdue ageing buckets.',
  },
];

export const WORKFLOW_STEPS = [
  {
    step: 1,
    title: 'Receive Customer Orders',
    description: 'Customers place orders through the ordering portal, or staff record orders directly inside the app.',
  },
  {
    step: 2,
    title: 'Plan Procurement',
    description: 'Consolidate item-wise requirements across customer orders into a single procurement demand sheet.',
  },
  {
    step: 3,
    title: 'Manage Purchases & Inventory',
    description: 'Create purchase orders, record goods inward (GRN), and track stock movements (Growth & Business plans).',
  },
  {
    step: 4,
    title: 'Manage Deliveries',
    description: 'Record delivered items, actual quantities, and applicable delivered rates before invoicing.',
  },
  {
    step: 5,
    title: 'Generate Delivery Challans',
    description: 'Create and manage structured delivery documentation linked cleanly to every order.',
  },
  {
    step: 6,
    title: 'Generate GST Invoices',
    description: 'Issue daily or monthly consolidated GST invoices from eligible unbilled delivery records.',
  },
  {
    step: 7,
    title: 'Track Payments',
    description: 'Record receipts, review customer ledgers, and monitor outstanding ageing buckets.',
  },
];

export interface IndustrySolution {
  id: string;
  label: string;
  headline: string;
  problem: string;
  benefits: string[];
  exampleLabel: string;
  exampleSummary: string;
}

export const INDUSTRY_SOLUTIONS: IndustrySolution[] = [
  {
    id: 'vegetables',
    label: 'Vegetable & Fruit Suppliers',
    headline: 'Keep up with daily mandi rates and morning dispatches',
    problem: 'Daily price fluctuations and scattered WhatsApp lists make procurement and month-end billing hard to reconcile.',
    benefits: [
      'Adjust delivered product rates before invoicing when daily market rates change',
      'Consolidate morning item-wise procurement requirements across orders',
      'Maintain customer-specific rates for hotels, canteens, and retailers',
      'Combine daily delivery challans into one monthly consolidated bill',
    ],
    exampleLabel: 'Example Workflow',
    exampleSummary: '3 kitchen orders for Potato (20 kg + 35 kg + 15 kg) automatically roll up to 70 kg morning requirement.',
  },
  {
    id: 'grocery',
    label: 'Grocery & FMCG',
    headline: 'Structured catalogues and clean order-to-ledger control',
    problem: 'High-SKU repeat orders in Excel cause rate mismatches, partial payment confusion, and slow Tally re-entry.',
    benefits: [
      'Organised product catalogue with HSN codes and GST rates',
      'Customer ordering portal for quick repeat bulk ordering',
      'Purchase order and stock movement tracking on Growth & Business plans',
      'Cheque & PDC tracking register with automatic bounce reversals (Growth & Business plans)',
      'Tally XML export for Sales, Receipt, Credit Note, and Debit Note vouchers',
    ],
    exampleLabel: 'Example Workflow',
    exampleSummary: 'Retailers browse approved items, place orders, and accounts exports balanced XML vouchers for Tally.',
  },
  {
    id: 'dairy',
    label: 'Dairy Suppliers',
    headline: 'Daily recurring supply with accurate challans and ledgers',
    problem: 'Early morning deliveries leave little time for paperwork, leading to billing disputes over delivered crates.',
    benefits: [
      'Record exact delivered quantities per daily delivery',
      'Maintain customer-wise contracted pricing with effective dates',
      'Consolidate unbilled deliveries into a monthly invoice',
      'Monitor customer outstanding balances and FIFO payment receipts',
    ],
    exampleLabel: 'Example Workflow',
    exampleSummary: 'Record daily delivered quantities in seconds and bill the complete month with every challan linked.',
  },
  {
    id: 'horeca',
    label: 'Hotels & Restaurants',
    headline: 'Multi-outlet supply visibility without WhatsApp chaos',
    problem: 'Multiple kitchen locations place separate orders and demand clear challans and monthly GST statements.',
    benefits: [
      'Manage multiple delivery sites under each customer account',
      'Track pending, dispatched, and delivered order status clearly',
      'Maintain delivery challans and printable tax invoice records',
      'Apply customer-wise or site-specific product pricing (Growth & Business)',
    ],
    exampleLabel: 'Example Workflow',
    exampleSummary: 'Kitchen staff submit structured orders while head office views invoices and ledgers in one portal.',
  },
  {
    id: 'catering',
    label: 'Corporate Catering Suppliers',
    headline: 'Separate sites, separate contracted rates, one connected system',
    problem: 'One corporate catering client may run multiple canteen sites with distinct rates and monthly billing requirements.',
    benefits: [
      'Dedicated site profiles with site-specific pricing on Growth & Business plans',
      'Consolidated daily material requirements across all client locations',
      'Linked delivery challans preventing duplicate invoicing',
      'Site-wise monthly billing and customer outstanding tracking',
    ],
    exampleLabel: 'Example Workflow',
    exampleSummary: 'Noida Sector 62 and Gurugram Cyber City keep independent delivery rates and clean site-wise bills.',
  },
];

export const WORKFLOW_COMPARISON_ROWS = [
  {
    activity: 'Customer ordering',
    manual: 'WhatsApp chats, voice notes, and phone calls',
    supplysarthi: 'Structured customer ordering portal with buyer-controlled permissions',
  },
  {
    activity: 'Supplier order-on-behalf entry',
    manual: 'Unverified phone orders or risk of unauthorized additions',
    supplysarthi: 'Allowed only with explicit per-supplier customer permission & source tags',
  },
  {
    activity: 'Order consolidation',
    manual: 'Manually copying lines into Excel sheets',
    supplysarthi: 'Automatic item-wise demand consolidation',
  },
  {
    activity: 'Customer pricing',
    manual: 'Remembering rates or checking old bills',
    supplysarthi: 'Dedicated customer-wise price lists with effective dates',
  },
  {
    activity: 'Site-specific pricing',
    manual: 'Separate spreadsheets per branch or site',
    supplysarthi: 'Built-in site-wise rate matrix (Growth & Business plans)',
  },
  {
    activity: 'Procurement planning',
    manual: 'Calculator totals every morning',
    supplysarthi: 'Consolidated procurement requirement sheet',
  },
  {
    activity: 'Delivery management',
    manual: 'Paper notes and manual phone follow-ups',
    supplysarthi: 'Tracked deliveries, actual quantities, and statuses',
  },
  {
    activity: 'Delivery challans',
    manual: 'Handwritten carbon books prone to loss',
    supplysarthi: 'Digital delivery challans linked to orders',
  },
  {
    activity: 'Monthly invoicing',
    manual: 'Manually merging 30+ challans at month-end',
    supplysarthi: 'One-click monthly consolidation from eligible unbilled deliveries',
  },
  {
    activity: 'Outstanding tracking',
    manual: 'Scanning registers and Excel totals',
    supplysarthi: 'Live outstanding dashboard with ageing buckets',
  },
  {
    activity: 'Customer ledger',
    manual: 'Manual debit/credit reconciliation',
    supplysarthi: 'Running ledger with FIFO receipt allocation & notes',
  },
  {
    activity: 'Accounting data export',
    manual: 'Re-typing every invoice into Tally',
    supplysarthi: 'Downloadable Tally-compatible XML vouchers',
  },
];

export const LANDING_FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'What is SupplySarthi?',
    answer:
      'SupplySarthi 2.0 is a multi-tenant B2B supply, distribution, customer ordering, procurement, delivery, GST billing, and receivables management SaaS platform built for Indian suppliers and distributors by Suraj Automation.',
  },
  {
    question: 'Who can use SupplySarthi?',
    answer:
      'SupplySarthi is designed for vegetable and fruit suppliers, grocery and FMCG distributors, dairy suppliers, hotel and restaurant (HORECA) suppliers, cloud kitchen suppliers, corporate caterers, and recurring B2B delivery businesses in India.',
  },
  {
    question: 'Can customers place orders directly?',
    answer:
      'Yes. SupplySarthi includes a Customer Ordering Portal where invited buyers browse their approved product catalogue, enter quantities, manage carts, place orders, and view order history and account details.',
  },
  {
    question: 'Can a supplier place orders on a customer’s behalf without permission?',
    answer:
      'No. For portal-linked customers, order-on-behalf entry is controlled exclusively by the customer inside their Buyer Portal (Account → Supplier Order Permissions). Only suppliers explicitly approved by the customer can create orders on their behalf, and every such order is tagged "Placed by Supplier" for full transparency.',
  },
  {
    question: 'Can I manage different customers and delivery sites?',
    answer:
      'Yes. You can create multiple customer accounts and add multiple delivery sites under each customer, keeping deliveries, challans, invoices, and reports organised by customer and site.',
  },
  {
    question: 'Can I maintain different rates for each customer?',
    answer:
      'Yes. Customer-wise pricing is available across all plans, allowing you to assign contracted rates per customer with effective dates.',
  },
  {
    question: 'Can I maintain site-specific product rates?',
    answer:
      'Yes. Site-wise dynamic pricing (priority: Site Rate > Customer Rate > Default Product Rate) is included on the Growth and Business plans. Trial and Starter plans support customer-wise pricing.',
  },
  {
    question: 'Can I change delivered product rates?',
    answer:
      'Yes. Suppliers can review and adjust delivered product billing rates on eligible unbilled deliveries inside the Delivered Pricing module before generating an invoice, without overwriting the original order history.',
  },
  {
    question: 'Can I combine daily delivery challans into a monthly invoice?',
    answer:
      'Yes. You can select eligible unbilled delivery records for a customer, site, and month to generate a single consolidated GST invoice while preserving line-level rate differences and preventing duplicate billing.',
  },
  {
    question: 'Does SupplySarthi support GST invoicing?',
    answer:
      'Yes. SupplySarthi supports GST Tax Invoices with HSN codes, intra-state CGST/SGST and inter-state IGST calculation based on supplier and customer state codes, printable layouts, and PDF download.',
  },
  {
    question: 'Can I manage purchases and inventory?',
    answer:
      'Yes. The Purchases module supports vendors, purchase orders (POs), goods receipt (GRN), vendor payments, vendor notes, and vendor ledgers. The Inventory & Stock Control module (stock movements, wastage, adjustments, low-stock alerts, and stock ledger) is available on Growth and Business plans.',
  },
  {
    question: 'Can I track customer outstanding payments?',
    answer:
      'Yes. SupplySarthi provides payment recording, FIFO allocation, running customer ledgers, credit and debit notes, and receivables ageing buckets.',
  },
  {
    question: 'Can I export accounting data to Tally?',
    answer:
      'Yes. You can configure your Tally ledger names (Sales, CGST, SGST, IGST, Bank, Cash) and download Tally-compatible XML files for Sales, Receipt, Credit Note, and Debit Note vouchers to import into TallyPrime or Tally.ERP 9. This is a file export workflow, not a real-time two-way sync.',
  },
  {
    question: 'Can I access SupplySarthi from my mobile?',
    answer:
      'Yes. SupplySarthi is a responsive web application with Progressive Web App (PWA) support, so owners, staff, and buyers can use it across desktop, tablet, and mobile browsers.',
  },
  {
    question: 'How does the free trial work?',
    answer:
      'New supplier accounts receive a 14-day free trial (up to 25 customers, 300 monthly orders, and 2 staff seats). The trial includes customer-wise pricing, ordering, deliveries, GST billing, and ledger tools; site-wise pricing and Inventory & Stock Control unlock on Growth and Business plans.',
  },
  {
    question: 'What happens when I reach my subscription limits?',
    answer:
      'Each plan defines limits for active customers, monthly orders, and staff seats. When your operations approach or exceed those limits, you can upgrade to a higher plan or contact our team for a custom arrangement.',
  },
  {
    question: 'How can I request a product demo?',
    answer:
      'Click "Book a Free Demo" anywhere on the page, enter your business details and preferred IST date/time, and continue to WhatsApp to send your request. Our team will reply to confirm availability.',
  },
  {
    question: 'What customer support is available?',
    answer:
      `You can reach the ${BRAND.productName} team via WhatsApp or phone (${BRAND.contact.phoneDisplay}) or email (${BRAND.contact.email}).`,
  },
];

export const VERIFIED_REPORTS_GROUPS = [
  {
    title: 'Sales & Orders',
    items: ['Daily & Monthly Sales', 'Customer-wise & Site-wise Sales', 'Product & Category Sales', 'Order & Pending Orders Register'],
  },
  {
    title: 'Operations & Supply',
    items: ['Delivery & Pending Deliveries', 'Demand Summary', 'Procurement Requirement', 'Delivered Rate Report'],
  },
  {
    title: 'Finance & Tax',
    items: ['Invoice & GST Summary', 'Customer Outstanding & Ageing', 'Payment Collection & Ledger', 'Credit / Debit Note Registers'],
  },
];

