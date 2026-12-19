import type { SeoFaqItem } from './featurePagesData';

export interface IndustryPageData {
  slug: string;
  path: string;
  title: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  intro: string;
  challenges: string[];
  solutions: string[];
  exampleTitle: string;
  exampleText: string;
  keyModules: Array<{ label: string; detail: string; to: string }>;
  faqs: SeoFaqItem[];
}

export const INDUSTRY_PAGES: IndustryPageData[] = [
  {
    slug: 'vegetable-suppliers',
    path: '/solutions/vegetable-suppliers',
    title: 'Vegetable & Fruit Supplier Billing Software India',
    metaDescription: 'Manage daily sabji/vegetable orders, changing mandi rates, morning procurement consolidation, delivery challans, and monthly consolidated bills with SupplySarthi.',
    eyebrow: 'Fresh Produce',
    h1: 'Vegetable & Fruit Supplier Billing Software for Indian Wholesalers',
    intro: 'Built for daily vegetable and fruit suppliers serving hotels, restaurants, canteens, and retailers—where mandi rates shift daily, morning procurement happens fast, and billing happens monthly.',
    challenges: [
      'Late-night WhatsApp order lists from chefs and kitchen managers get missed or misread.',
      'Summing morning potato, onion, tomato, and leafy vegetable totals on a calculator wastes hours.',
      'Daily mandi rate fluctuations force manual edits across dozens of bills.',
      'Short weights and spoilage claims create arguments during month-end reconciliation.',
    ],
    solutions: [
      'Collect structured orders via the Customer Ordering Portal or direct staff entry.',
      'Consolidate morning item-wise procurement requirements automatically across all active orders.',
      'Adjust delivered product billing rates on unbilled deliveries before generating invoices.',
      'Combine eligible daily delivery challans into one monthly consolidated bill with rate history intact.',
    ],
    exampleTitle: 'Practical morning mandi workflow',
    exampleText: 'Hotel A orders 20 kg Potato, Canteen B orders 35 kg Potato, and Kitchen C orders 15 kg Potato. SupplySarthi rolls them automatically into 70 kg total morning requirement. If the mandi rate shifts before dispatch, update the delivered billing rate on unbilled deliveries once—without overwriting the original order history.',
    keyModules: [
      { label: 'Order Consolidation', detail: 'Auto-sum daily mandi totals', to: '/features/order-consolidation' },
      { label: 'Delivery Challan Software', detail: 'Track daily crate & weight deliveries', to: '/features/delivery-challan-software' },
      { label: 'Monthly Consolidated Billing', detail: 'Combine eligible daily challans', to: '/features/monthly-consolidated-billing' },
      { label: 'Customer-Wise Pricing', detail: 'Separate rates per hotel or retailer', to: '/features/customer-wise-pricing' },
    ],
    faqs: [
      {
        question: 'Sabji supplier billing software mein daily rate kaise badlein?',
        answer: 'Use the Delivered Pricing module to adjust billing rates on eligible unbilled deliveries when daily mandi rates change, keeping the original order rate intact.',
      },
      {
        question: 'Can vegetable suppliers combine 30 daily challans into one monthly bill?',
        answer: 'Yes. Select eligible unbilled delivery records for a customer and month to generate a consolidated bill while preserving each distinct delivered rate.',
      },
    ],
  },
  {
    slug: 'grocery-wholesalers',
    path: '/solutions/grocery-wholesalers',
    title: 'Grocery Wholesale Billing & Order Management Software India',
    metaDescription: 'Organise large grocery SKU catalogues with HSN and GST rates, accept repeat B2B buyer orders, manage stock, track credit limits, and export Tally XML vouchers.',
    eyebrow: 'Grocery Wholesale',
    h1: 'Grocery Wholesale Billing & Distribution Management Software',
    intro: 'Replace slow Excel sheets and phone order logs with a structured product catalogue, customer ordering portal, credit limit control, GST billing, and Tally-compatible XML export.',
    challenges: [
      'Large repeat SKU lists cause typing errors and wrong customer rates.',
      'No real-time view of customer credit exposure across open orders and unpaid invoices.',
      'Re-typing every wholesale invoice and receipt into TallyPrime takes days.',
    ],
    solutions: [
      'Maintain a clean product catalogue with HSN codes, units, and GST rates.',
      'Let kirana stores and HORECA buyers reorder quickly through the Customer Portal.',
      'Track receipts with FIFO allocation, customer ledgers, and overdue ageing buckets.',
      'Download Tally-compatible XML vouchers for manual import (Growth & Business plans).',
    ],
    exampleTitle: 'Example grocery wholesale workflow',
    exampleText: 'Retailers sign into the buyer portal, view their approved grocery list and assigned rates, and submit bulk orders. Your team records deliveries, posts GST invoices, tracks FIFO collections, and exports balanced Sales and Receipt XML vouchers to TallyPrime.',
    keyModules: [
      { label: 'Customer Ordering Portal', detail: 'Self-service repeat SKU ordering', to: '/features/customer-ordering-portal' },
      { label: 'GST Billing Software', detail: 'HSN codes & CGST/SGST/IGST splits', to: '/features/gst-billing-software' },
      { label: 'Outstanding Tracking', detail: 'FIFO allocation & ageing buckets', to: '/features/outstanding-payment-tracking' },
      { label: 'Tally XML Export', detail: 'Manual import into TallyPrime', to: '/features/tally-xml-export' },
    ],
    faqs: [
      {
        question: 'Can grocery wholesalers maintain different prices for different buyers?',
        answer: 'Yes. Customer-wise pricing is included on all plans, and site-wise dynamic pricing is available on Growth and Business plans.',
      },
      {
        question: 'Does SupplySarthi support Inventory & Stock Control?',
        answer: 'Yes. Stock movements, wastage, adjustments, low-stock alerts, and stock ledgers are available on Growth and Business plans.',
      },
    ],
  },
  {
    slug: 'dairy-suppliers',
    path: '/solutions/dairy-suppliers',
    title: 'Dairy Distribution & Daily Milk Supply Billing Software India',
    metaDescription: 'Track daily recurring dairy deliveries, digital delivery challans, customer-specific rates, monthly consolidated bills, and customer outstanding payments.',
    eyebrow: 'Dairy Distribution',
    h1: 'Dairy Distribution & Daily Supply Billing Software',
    intro: 'Built for dairy suppliers delivering milk, paneer, curd, and dairy crates every morning to cafes, hotels, bakeries, and institutional buyers who expect spotless month-end bills.',
    challenges: [
      'Early-morning dispatches leave little time for paper challans or daily billing.',
      'Disputes happen at month-end over actual delivered crate or litre counts.',
      'Tracking partial payments across daily recurring buyers gets messy in notebooks.',
    ],
    solutions: [
      'Record actual delivered quantities quickly per customer and delivery date.',
      'Generate digital delivery challans linked to every morning supply.',
      'Combine eligible unbilled deliveries into a single monthly invoice with all challans linked.',
      'Give buyers online access to challans, invoices, and updated ledger balances.',
    ],
    exampleTitle: 'Practical dairy billing cycle',
    exampleText: 'Every morning delivery is logged with the exact delivered quantity and digital challan. At month-end, review unbilled deliveries for each cafe or hotel, generate one consolidated bill, and share instant PDF access in the buyer portal.',
    keyModules: [
      { label: 'Delivery Challan Software', detail: 'Digital morning delivery records', to: '/features/delivery-challan-software' },
      { label: 'Monthly Consolidated Billing', detail: 'Roll daily supplies into one bill', to: '/features/monthly-consolidated-billing' },
      { label: 'Customer Document Portal', detail: 'Self-service challan & invoice PDFs', to: '/features/customer-document-portal' },
      { label: 'Outstanding Tracking', detail: 'Track recurring customer dues', to: '/features/outstanding-payment-tracking' },
    ],
    faqs: [
      {
        question: 'Dairy supply ka monthly bill kaise banaye?',
        answer: 'Record each morning delivery as a delivery/challan record. At month-end, select the customer and month in Invoices to consolidate all eligible unbilled deliveries into a single bill.',
      },
      {
        question: 'Can dairy buyers check their monthly ledger online?',
        answer: 'Yes. Invited buyers can sign into the Customer Portal to view their delivery challans, invoices, and running ledger balance anytime.',
      },
    ],
  },
  {
    slug: 'fmcg-distributors',
    path: '/solutions/fmcg-distributors',
    title: 'FMCG Distributor Management & GST Billing Software India',
    metaDescription: 'Streamline FMCG distribution with B2B customer ordering, credit limit enforcement, FIFO payment allocation, receivables ageing, GST billing, and Tally XML export.',
    eyebrow: 'FMCG Distribution',
    h1: 'FMCG Distributor Management Software for India',
    intro: 'Control high-volume B2B orders, multi-tier pricing, stock movements, credit limits, and overdue collections across your entire retailer and institutional buyer network.',
    challenges: [
      'Retailer orders arrive through calls and chats with no central status tracking.',
      'Customers quietly exceed credit limits when open unbilled orders are ignored.',
      'Collections lag because overdue invoices are buried inside spreadsheets.',
    ],
    solutions: [
      'Enforce credit checks on order placement using Credit Limit − Outstanding − Reserved Orders.',
      'Monitor receivables across Not Due, 1–30, 31–60, 61–90, and >90 day ageing buckets.',
      'Manage purchases, GRNs, vendor ledgers, and stock control on Growth and Business plans.',
      'Export Sales, Receipt, Credit Note, and Debit Note XML vouchers for TallyPrime.',
    ],
    exampleTitle: 'Example FMCG distributor credit control',
    exampleText: 'When a retailer has a ₹1,00,000 limit, ₹60,000 unpaid invoices, and ₹25,000 unbilled open orders, SupplySarthi shows ₹15,000 true available credit—preventing silent credit overruns.',
    keyModules: [
      { label: 'Outstanding Tracking', detail: 'Credit checks & ageing buckets', to: '/features/outstanding-payment-tracking' },
      { label: 'Inventory Management', detail: 'Stock movements & low-stock alerts', to: '/features/inventory-management' },
      { label: 'GST Billing Software', detail: 'Daily & monthly GST invoicing', to: '/features/gst-billing-software' },
      { label: 'Tally XML Export', detail: 'Balanced voucher XML export', to: '/features/tally-xml-export' },
    ],
    faqs: [
      {
        question: 'How many customers can I manage on SupplySarthi?',
        answer: 'Starter supports up to 25 customers, Growth supports up to 100 customers, and Business supports up to 500 customers.',
      },
      {
        question: 'Does SupplySarthi support role-based staff logins?',
        answer: 'Yes. Invite staff members with role-based permissions within your plan’s staff seat limit.',
      },
    ],
  },
  {
    slug: 'hotel-restaurant-suppliers',
    path: '/solutions/hotel-restaurant-suppliers',
    title: 'Hotel & Restaurant (HORECA) Supplier Billing Software India',
    metaDescription: 'Built for HORECA suppliers serving hotels, restaurants, and cloud kitchens. Manage multi-outlet orders, site-wise pricing, delivery challans, complaints, and monthly GST bills.',
    eyebrow: 'HORECA Supply',
    h1: 'Hotel & Restaurant (HORECA) Supplier Management Software',
    intro: 'Give chefs and purchase managers a fast online ordering portal while keeping every outlet’s delivery challans, delivered rates, complaints, and monthly GST invoices spotless.',
    challenges: [
      'Kitchen teams order late at night and expect accurate early-morning deliveries.',
      'Multi-outlet restaurant chains need separate bills and delivery challans per branch.',
      'Quality or short-weight disputes require clean credit notes linked to the ledger.',
    ],
    solutions: [
      'Buyer portal lets each kitchen submit orders and review history without calling your office.',
      'Organise multiple outlets under one parent customer account with site-wise pricing (Growth & Business).',
      'Track delivery challans, convert complaints to Credit Notes, and share downloadable PDFs online.',
    ],
    exampleTitle: 'Practical HORECA multi-outlet flow',
    exampleText: 'Each restaurant branch orders from its own site profile. Head office accounts teams sign into the Customer Portal to download monthly consolidated GST invoices, linked delivery challans, credit notes, and running ledger statements.',
    keyModules: [
      { label: 'Customer Ordering Portal', detail: 'Fast kitchen ordering portal', to: '/features/customer-ordering-portal' },
      { label: 'Customer Document Portal', detail: 'Online invoices, challans & notes', to: '/features/customer-document-portal' },
      { label: 'Site-Wise Pricing', detail: 'Branch-specific rates (Growth+)', to: '/features/site-wise-pricing' },
      { label: 'Monthly Consolidated Billing', detail: 'Clean month-end HORECA bills', to: '/features/monthly-consolidated-billing' },
    ],
    faqs: [
      {
        question: 'Can hotel accounts teams download their own invoices and challans?',
        answer: 'Yes. The buyer portal includes dedicated Invoices, Challans, Notes, and Ledger tabs with PDF downloads.',
      },
      {
        question: 'Can we issue credit notes for approved quality complaints?',
        answer: 'Yes. Buyers can raise complaints against orders and suppliers can approve them into structured Credit Notes that update the customer ledger.',
      },
    ],
  },
  {
    slug: 'corporate-catering-suppliers',
    path: '/solutions/corporate-catering-suppliers',
    title: 'Corporate Catering & Multi-Site Supplier Software India',
    metaDescription: 'Manage multiple canteen and corporate kitchen sites under one client with site-specific contracted pricing, consolidated procurement, and site-wise monthly GST billing.',
    eyebrow: 'Corporate Catering',
    h1: 'Corporate Catering & Multi-Site Supply Management Software',
    intro: 'Serve corporate catering clients operating multiple office canteens and kitchens with distinct contracted rates, linked delivery challans, and clean site-wise monthly GST billing.',
    challenges: [
      'One corporate client operates multiple sites (e.g., Noida, Gurugram, Okhla) with different contracted rates.',
      'Consolidating daily demand across all client locations in Excel is error-prone.',
      'Corporate finance teams audit every challan before approving monthly GST invoices.',
    ],
    solutions: [
      'Configure site-specific pricing overrides on Growth & Business plans (Site Rate > Customer Rate > Default Rate).',
      'Consolidate total daily procurement requirements across all active sites automatically.',
      'Generate site-wise monthly consolidated GST invoices with zero duplicate challan billing.',
    ],
    exampleTitle: 'Example corporate catering setup',
    exampleText: 'One corporate client account holds Noida Sector 62 and Gurugram Cyber City as separate delivery sites. Each site keeps its own negotiated rate matrix, site-scoped buyer access, delivery challans, and clean monthly GST invoice.',
    keyModules: [
      { label: 'Site-Wise Pricing', detail: 'Site > Customer > Default priority', to: '/features/site-wise-pricing' },
      { label: 'Order Consolidation', detail: 'Combine demand across all sites', to: '/features/order-consolidation' },
      { label: 'Monthly Consolidated Billing', detail: 'Site-wise GST invoice generation', to: '/features/monthly-consolidated-billing' },
      { label: 'Customer Document Portal', detail: 'Audit-ready buyer document access', to: '/features/customer-document-portal' },
    ],
    faqs: [
      {
        question: 'Can one corporate client have different rates at different office sites?',
        answer: 'Yes. On the Growth and Business plans, you can assign site-specific product rates that automatically override customer and default rates.',
      },
      {
        question: 'Can each site manager see only their own site’s orders?',
        answer: 'Yes. Buyer portal users can be scoped to specific allowed delivery sites under the parent customer account.',
      },
    ],
  },
];

