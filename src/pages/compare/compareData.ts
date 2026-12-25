export interface CompareRow {
  dimension: string;
  supplysarthi: string;
  alternative: string;
}

export interface ComparePageData {
  slug: string;
  path: string;
  alternativeName: string;
  title: string;
  description: string;
  h1: string;
  summary: string;
  rows: CompareRow[];
  bestForSupplySarthi: string[];
  bestForAlternative: string[];
  limitationsNote: string;
}

export const COMPARE_PAGES: ComparePageData[] = [
  {
    slug: 'supplysarthi-vs-excel',
    path: '/compare/supplysarthi-vs-excel',
    alternativeName: 'Excel / Spreadsheets',
    title: 'SupplySarthi vs Excel for Daily B2B Supply & Monthly Billing',
    description:
      'Compare SupplySarthi vs Excel spreadsheets for B2B orders, customer-wise pricing, delivery challans, monthly consolidated billing, and payment ageing.',
    h1: 'SupplySarthi vs Excel for B2B Suppliers',
    summary:
      'Excel is flexible and free for very small setups, but managing daily orders, customer-wise rates, 30+ delivery challans per client, and ageing ledgers manually creates version conflicts and billing errors.',
    rows: [
      { dimension: 'Target Users', supplysarthi: 'Indian B2B suppliers, wholesalers & distributors', alternative: 'Micro-businesses & ad-hoc tracking' },
      { dimension: 'Order Management', supplysarthi: 'Structured orders with approval & status tracking', alternative: 'Manual row entry' },
      { dimension: 'Customer Ordering Portal', supplysarthi: 'Built-in mobile-friendly web portal', alternative: 'None (buyers send messages/calls)' },
      { dimension: 'Customer-Specific Pricing', supplysarthi: 'Priority engine (Site > Customer > Default)', alternative: 'Separate sheets or fragile VLOOKUP formulas' },
      { dimension: 'Delivery Challans', supplysarthi: 'Numbered digital challans linked to orders', alternative: 'Manual print tabs; easy to skip/duplicate' },
      { dimension: 'Consolidated Billing', supplysarthi: 'Select unbilled challans → 1 GST invoice (locked)', alternative: 'Manual copy-paste & reconciliation' },
      { dimension: 'Outstanding Management', supplysarthi: 'FIFO allocation & live ageing buckets', alternative: 'Manual formulas; hard to audit' },
      { dimension: 'Accounting Export', supplysarthi: 'Tally XML export (Growth & Business plans)', alternative: 'Manual re-entry or CSV import scripts' },
      { dimension: 'Pricing', supplysarthi: 'From ₹499/month (14-day free trial)', alternative: 'Free / Microsoft 365 license' },
      { dimension: 'Key Limitations', supplysarthi: 'Not a full-formula custom spreadsheet', alternative: 'No audit trail, portal, or duplicate-billing lock' },
    ],
    bestForSupplySarthi: [
      'Suppliers serving 10+ recurring B2B customers with daily deliveries',
      'Teams tired of losing track of unbilled challans or mismatched daily rates',
      'Businesses wanting buyers to place orders and download invoices themselves',
    ],
    bestForAlternative: [
      'One-off calculations, custom financial modeling, or very low order volumes (<5 clients)',
    ],
    limitationsNote:
      'Many suppliers still keep Excel for ad-hoc analysis and export SupplySarthi reports whenever custom pivot tables are needed.',
  },
  {
    slug: 'supplysarthi-vs-whatsapp',
    path: '/compare/supplysarthi-vs-whatsapp',
    alternativeName: 'WhatsApp Orders',
    title: 'SupplySarthi vs WhatsApp Order Management | SupplySarthi',
    description:
      'Compare managing daily wholesale orders on WhatsApp versus a structured B2B ordering portal, automatic demand sheets, and consolidated monthly GST billing.',
    h1: 'SupplySarthi vs WhatsApp-Based Order Management',
    summary:
      'WhatsApp is great for quick customer communication, but free-text messages and voice notes make morning procurement totals, rate enforcement, and month-end billing error-prone.',
    rows: [
      { dimension: 'Target Users', supplysarthi: 'Structured daily supply & distribution teams', alternative: 'Informal communication & relationship chats' },
      { dimension: 'Order Management', supplysarthi: 'Catalog items, units, cutoffs & approvals', alternative: 'Free-text chats, photos & voice notes' },
      { dimension: 'Customer Ordering Portal', supplysarthi: 'Self-service web portal (no app install)', alternative: 'Chat thread only' },
      { dimension: 'Customer-Specific Pricing', supplysarthi: 'Automatic server-side rates per customer/site', alternative: 'Confirmed manually in chat messages' },
      { dimension: 'Delivery Challans', supplysarthi: 'Digital challans linked to exact orders', alternative: 'Photos of paper slips in chat history' },
      { dimension: 'Consolidated Billing', supplysarthi: 'Automated unbilled challan consolidation', alternative: 'Manual scroll-back through 30 days of chats' },
      { dimension: 'Outstanding Management', supplysarthi: 'Ledger statements & ageing buckets', alternative: 'Manual payment screenshots & reminders' },
      { dimension: 'Accounting Export', supplysarthi: 'Tally XML export (Growth & Business)', alternative: 'None' },
      { dimension: 'Pricing', supplysarthi: 'From ₹499/month', alternative: 'Free (WhatsApp app)' },
      { dimension: 'Key Limitations', supplysarthi: 'Does not auto-parse free-text WhatsApp messages', alternative: 'Zero structured totals, challans, or billing' },
    ],
    bestForSupplySarthi: [
      'Morning dispatch teams wasting hours reading chat threads to calculate total demand',
      'Suppliers losing money due to misunderstood units or forgotten verbal rate changes',
    ],
    bestForAlternative: [
      'Quick customer follow-ups, delivery ETA pings, and informal relationship messaging alongside SupplySarthi',
    ],
    limitationsNote:
      'SupplySarthi does not connect to the WhatsApp Business API or auto-parse free-text messages. Most teams keep WhatsApp for communication while moving actual ordering and billing into SupplySarthi.',
  },
  {
    slug: 'supplysarthi-vs-traditional-erp',
    path: '/compare/supplysarthi-vs-traditional-erp',
    alternativeName: 'Traditional ERP',
    title: 'SupplySarthi vs Traditional ERP for Indian Wholesalers',
    description:
      'Compare lightweight cloud B2B supply software (SupplySarthi) with traditional heavy ERPs on setup time, cost, buyer portals, and daily supply workflows.',
    h1: 'SupplySarthi vs Traditional ERP Software',
    summary:
      'Traditional ERPs serve large enterprises with complex manufacturing and multi-country accounting. For Indian wholesalers and daily B2B suppliers, they are often expensive, slow to deploy, and hard for buyers or field staff to use.',
    rows: [
      { dimension: 'Target Users', supplysarthi: 'Indian B2B suppliers, wholesalers, HORECA & dairy', alternative: 'Large enterprises & manufacturers' },
      { dimension: 'Setup Time', supplysarthi: 'Same-day onboarding (14-day free trial)', alternative: 'Months of consulting & customization' },
      { dimension: 'Customer Ordering Portal', supplysarthi: 'Included out of the box', alternative: 'Often a costly custom add-on' },
      { dimension: 'Customer-Specific Pricing', supplysarthi: 'Native Site > Customer > Default engine', alternative: 'Flexible but complex to configure' },
      { dimension: 'Delivery Challans', supplysarthi: 'Fast mobile-friendly daily challans & POD', alternative: 'Heavy desktop entry screens' },
      { dimension: 'Consolidated Billing', supplysarthi: 'Native daily challans → 1 monthly GST invoice', alternative: 'Often needs custom reports/plugins' },
      { dimension: 'Outstanding Management', supplysarthi: 'Credit checks, FIFO receipts & ageing', alternative: 'Comprehensive enterprise AR/AP' },
      { dimension: 'Accounting Export', supplysarthi: 'Manual Tally XML export (Growth & Business)', alternative: 'Built-in full general ledger' },
      { dimension: 'Pricing', supplysarthi: '₹499–₹1,999/month (transparent INR)', alternative: 'High license, implementation & AMC fees' },
      { dimension: 'Key Limitations', supplysarthi: 'Not a full manufacturing or payroll ERP', alternative: 'Overkill and slow for daily supply teams' },
    ],
    bestForSupplySarthi: [
      'Growing Indian suppliers needing fast cloud deployment without IT consultants',
      'Daily delivery teams prioritizing buyer self-service and monthly consolidated GST billing',
    ],
    bestForAlternative: [
      'Large enterprises needing full manufacturing MRP, payroll, fixed assets, and multi-entity consolidation',
    ],
    limitationsNote:
      'SupplySarthi focuses purely on B2B supply, ordering, challans, GST billing, and receivables—not full enterprise accounting or manufacturing.',
  },
  {
    slug: 'supplysarthi-vs-tally',
    path: '/compare/supplysarthi-vs-tally',
    alternativeName: 'TallyPrime (Daily Supply Workflows)',
    title: 'SupplySarthi vs TallyPrime for Daily B2B Supply Workflows',
    description:
      'See why Indian B2B suppliers pair SupplySarthi (daily orders, buyer portal, challans, consolidated billing) with TallyPrime (statutory accounting) via XML export.',
    h1: 'SupplySarthi vs Tally for Daily Supply Workflows',
    summary:
      'TallyPrime is India’s trusted statutory accounting software. However, it is not built as a self-service customer ordering portal or morning procurement consolidation tool. Most suppliers use SupplySarthi for daily operations and export vouchers to TallyPrime.',
    rows: [
      { dimension: 'Target Users', supplysarthi: 'Suppliers running daily B2B orders & deliveries', alternative: 'Accountants & CA teams for statutory books' },
      { dimension: 'Order Management', supplysarthi: 'Buyer portal + approval + status tracking', alternative: 'Back-office voucher entry' },
      { dimension: 'Customer Ordering Portal', supplysarthi: 'Built-in mobile web portal', alternative: 'Not built-in natively' },
      { dimension: 'Customer-Specific Pricing', supplysarthi: '3-level Site > Customer > Default rates', alternative: 'Price levels available in back-office' },
      { dimension: 'Delivery Challans', supplysarthi: 'Digital challans, POD & delivered rate adjustment', alternative: 'Delivery Note vouchers (back-office)' },
      { dimension: 'Consolidated Billing', supplysarthi: '1-click unbilled challan consolidation', alternative: 'Manual voucher conversion / configuration' },
      { dimension: 'Outstanding Management', supplysarthi: 'Live buyer-facing ledger & ageing buckets', alternative: 'Strong accounting ledgers & bills receivable' },
      { dimension: 'Statutory Accounting', supplysarthi: 'Tally XML export (manual import, Growth+)', alternative: 'Full statutory books, GST filing & audits' },
      { dimension: 'Pricing', supplysarthi: 'From ₹499/month (XML export from ₹999/mo)', alternative: 'Separate TallyPrime license/TSS' },
      { dimension: 'Key Limitations', supplysarthi: 'No live two-way Tally sync or GSTR auto-filing', alternative: 'Not designed for mobile buyer ordering' },
    ],
    bestForSupplySarthi: [
      'Front-office B2B operations: buyer orders, morning procurement, site pricing, challans & consolidated billing',
      'Teams wanting to avoid re-typing hundreds of monthly invoices into Tally manually',
    ],
    bestForAlternative: [
      'Final statutory accounting, balance sheets, TDS, audits, and GST return filing with your Chartered Accountant',
    ],
    limitationsNote:
      'SupplySarthi is designed to complement TallyPrime via manual XML export (Sales, Receipt, Credit Note, and Debit Note vouchers)—not replace your accountant’s statutory books.',
  },
  {
    slug: 'supplysarthi-vs-biizline',
    path: '/compare/supplysarthi-vs-biizline',
    alternativeName: 'Biizline',
    title: 'SupplySarthi vs Biizline — B2B Order Software Comparison India',
    description:
      'Factual comparison of SupplySarthi vs Biizline for Indian B2B suppliers: pricing, monthly consolidated GST billing, delivery challans, buyer portals, and inventory.',
    h1: 'SupplySarthi vs Biizline (India B2B Comparison)',
    summary:
      'Both SupplySarthi and Biizline serve Indian B2B wholesalers and distributors. Based on publicly available product information, Biizline emphasizes dealer networks, multi-godown stock transfers, and native mobile apps, while SupplySarthi focuses heavily on daily delivery challans, 3-level site-wise pricing, monthly consolidated GST invoicing, customer document portals, and Tally XML export.',
    rows: [
      { dimension: 'Target Users', supplysarthi: 'Daily B2B suppliers, HORECA, dairy, produce & wholesalers', alternative: 'Manufacturers, wholesalers & dealer networks (MSMEs)' },
      { dimension: 'Order Management', supplysarthi: 'Buyer portal, approvals, cutoffs & demand consolidation', alternative: 'Centralized order tracking, approvals & partial dispatch' },
      { dimension: 'Customer Ordering Portal', supplysarthi: 'Web / installable PWA (no app store install)', alternative: 'Web plus dedicated Android & iOS apps' },
      { dimension: 'Customer-Specific Pricing', supplysarthi: 'Site > Customer > Default (Site-wise on Growth+)', alternative: 'Digital catalogs & dealer-specific price lists' },
      { dimension: 'Delivery Challans', supplysarthi: 'Digital challans, POD & delivered rate revision', alternative: 'Partial dispatch & fulfillment status tracking' },
      { dimension: 'Consolidated Billing', supplysarthi: 'Built-in 31 challans → 1 monthly GST invoice', alternative: 'Order/dispatch focused (check billing needs directly)' },
      { dimension: 'Outstanding Management', supplysarthi: 'Credit checks, FIFO allocation & ageing buckets', alternative: 'Order history & dispatch reporting' },
      { dimension: 'Inventory & Godowns', supplysarthi: 'Single-workspace stock ledger, GRN & wastage (Growth+)', alternative: 'Multi-godown transfers & salesperson-held stock' },
      { dimension: 'Accounting Export', supplysarthi: 'Tally XML export (Growth & Business plans)', alternative: 'Downloadable registers & reports' },
      { dimension: 'Public Starting Price', supplysarthi: '₹499/month Starter; ₹999/mo Growth; ₹1,999/mo Business', alternative: 'Listed around ₹999/mo Growth (billed quarterly); ₹1,999/mo Pro' },
      { dimension: 'Key Limitations', supplysarthi: 'No native Play Store/App Store apps or multi-godown transfers', alternative: 'Lower active-order/user caps on entry public tiers (verify current limits)' },
    ],
    bestForSupplySarthi: [
      'Daily supply businesses needing numbered delivery challans converted into 1 monthly consolidated GST invoice',
      'Suppliers requiring 3-level site-wise pricing, buyer PDF ledger/invoice downloads, FIFO receivables & Tally XML export',
    ],
    bestForAlternative: [
      'Manufacturers or dealer networks needing native Android/iOS apps, multi-godown transfers, and salesperson-held stock tracking',
    ],
    limitationsNote:
      'Competitor features and pricing reflect publicly available information as of December 2026 (biizline.com) and may change. Please verify current plans and capabilities directly with each vendor before purchasing.',
  },
];
