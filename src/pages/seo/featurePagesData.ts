export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface FeaturePageData {
  slug: string;
  path: string;
  title: string;
  metaDescription: string;
  eyebrow: string;
  h1: string;
  intro: string;
  planBadge: string;
  problemTitle: string;
  problemPoints: string[];
  solutionTitle: string;
  solutionPoints: string[];
  workflowSteps: Array<{ step: string; title: string; detail: string }>;
  exampleTitle: string;
  exampleRows: Array<{ label: string; value: string }>;
  exampleNote: string;
  limitations: string[];
  relatedFeatures: Array<{ label: string; to: string }>;
  relatedIndustries: Array<{ label: string; to: string }>;
  faqs: SeoFaqItem[];
}

export const FEATURE_PAGES: FeaturePageData[] = [
  {
    slug: 'b2b-order-management',
    path: '/features/b2b-order-management',
    title: 'B2B Order Management Software for Indian Wholesalers',
    metaDescription: 'Replace scattered WhatsApp orders and phone calls with centralised B2B order management software. Track buyer orders, approvals, deliveries, and billing in one place.',
    eyebrow: 'Order Management',
    h1: 'B2B Order Management Software for Suppliers and Distributors',
    intro: 'Collect customer orders through a dedicated ordering portal or direct staff entry, approve quantities cleanly, and move every order straight into procurement, delivery, and GST billing.',
    planBadge: 'Available on All Plans',
    problemTitle: 'Why manual order taking breaks down as you grow',
    problemPoints: [
      'Late-night WhatsApp messages, voice notes, and phone calls get missed during morning dispatch.',
      'Ambiguous units like "5 bags" or "half crate" cause wrong quantities and delivery returns.',
      'Staff spend hours copying orders into Excel before calculating what to buy or dispatch.',
    ],
    solutionTitle: 'One connected order lifecycle from receipt to invoice',
    solutionPoints: [
      'Accept orders through the Customer Ordering Portal or record them directly on behalf of buyers.',
      'Track clear statuses across pending, approved, dispatched, delivered, cancelled, and rejected orders.',
      'Keep original ordered quantities separate from actual delivered quantities for clean billing.',
      'Feed active orders directly into item-wise procurement demand consolidation.',
    ],
    workflowSteps: [
      { step: '01', title: 'Receive structured orders', detail: 'Buyers submit orders from their approved product list, or staff log phone orders inside SupplySarthi.' },
      { step: '02', title: 'Review & approve', detail: 'Approve, modify item decisions, or reject orders before dispatch while respecting customer credit limits.' },
      { step: '03', title: 'Consolidate & deliver', detail: 'Roll active orders into morning demand totals and record actual delivered quantities and challans.' },
      { step: '04', title: 'Invoice & collect', detail: 'Generate daily or monthly consolidated GST invoices from eligible unbilled deliveries.' },
    ],
    exampleTitle: 'Illustrative daily order flow',
    exampleRows: [
      { label: 'Buyer Orders Received', value: '18 orders across 12 restaurants & kitchens' },
      { label: 'Credit Check', value: 'Evaluated against Credit Limit − Outstanding − Reserved Orders' },
      { label: 'Morning Demand Sheet', value: 'Auto-grouped by item across all active orders' },
      { label: 'Billing Link', value: 'Every delivered order links directly to a challan & invoice' },
    ],
    exampleNote: 'Illustrative example showing how SupplySarthi structures recurring B2B orders.',
    limitations: [
      'SupplySarthi does not parse free-text WhatsApp messages automatically or connect to the WhatsApp Business API.',
      'Order volume limits apply per plan (Trial/Starter: 300/mo, Growth: 1,500/mo, Business: 5,000/mo).',
    ],
    relatedFeatures: [
      { label: 'Customer Ordering Portal', to: '/features/customer-ordering-portal' },
      { label: 'Order Consolidation', to: '/features/order-consolidation' },
      { label: 'Delivery Challan Software', to: '/features/delivery-challan-software' },
    ],
    relatedIndustries: [
      { label: 'Vegetable & Fruit Suppliers', to: '/solutions/vegetable-suppliers' },
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
      { label: 'Hotel & Restaurant Suppliers', to: '/solutions/hotel-restaurant-suppliers' },
    ],
    faqs: [
      {
        question: 'Can staff enter orders received over the phone?',
        answer: 'Yes. Staff can create orders directly inside SupplySarthi on behalf of any customer and delivery site, in addition to buyer self-service orders.',
      },
      {
        question: 'Are cancelled or rejected orders included in procurement totals?',
        answer: 'No. Cancelled and rejected orders are excluded automatically from demand consolidation and billing.',
      },
      {
        question: 'Does SupplySarthi have a native Android or iOS app?',
        answer: 'SupplySarthi is a mobile-responsive web application with Progressive Web App (PWA) support that runs in mobile and desktop browsers.',
      },
    ],
  },
  {
    slug: 'delivery-challan-software',
    path: '/features/delivery-challan-software',
    title: 'Delivery Challan Software India | Digital Challan Tracking',
    metaDescription: 'Create, track, and link digital delivery challans to B2B orders and GST invoices. Prevent lost paper challans and accidental duplicate billing.',
    eyebrow: 'Delivery Challans',
    h1: 'Delivery Challan Software for Daily B2B Supply Businesses',
    intro: 'Replace handwritten carbon challan books with structured digital delivery challans linked directly to customer orders, actual delivered quantities, and billing status.',
    planBadge: 'Available on All Plans',
    problemTitle: 'Problems with paper delivery challans',
    problemPoints: [
      'Handwritten slips get smudged, misplaced, or delayed before reaching the accounts team.',
      'Reconciling 30+ daily challans at month-end leads to missed deliveries or double billing.',
      'Buyers call repeatedly asking for missing challan copies during reconciliation.',
    ],
    solutionTitle: 'Track every delivery and unbilled challan digitally',
    solutionPoints: [
      'Generate numbered digital delivery challans tied cleanly to customer, site, and order records.',
      'Track actual delivered quantities alongside original ordered quantities for short or partial supply.',
      'See clearly which delivery challans are unbilled versus already included on a GST invoice.',
      'Give buyers direct PDF download access to their own delivery challans via the Customer Portal.',
    ],
    workflowSteps: [
      { step: '01', title: 'Record delivery', detail: 'Enter actual delivered quantities and delivery status against the customer order.' },
      { step: '02', title: 'Issue digital challan', detail: 'Create a printable, downloadable PDF delivery challan linked to the order and site.' },
      { step: '03', title: 'Adjust rate if eligible', detail: 'Review unbilled deliveries in Delivered Pricing if daily market rates changed before invoicing.' },
      { step: '04', title: 'Convert to invoice', detail: 'Select eligible unbilled challans to generate a daily or monthly consolidated GST invoice.' },
    ],
    exampleTitle: 'Unbilled delivery tracking example',
    exampleRows: [
      { label: 'DC-2026-1041 (02 Apr)', value: 'Delivered · Unbilled' },
      { label: 'DC-2026-1078 (05 Apr)', value: 'Delivered · Unbilled' },
      { label: 'DC-2026-1112 (08 Apr)', value: 'Delivered · Invoiced (INV-2026-089)' },
      { label: 'Duplicate Billing Guard', value: 'Already-invoiced challans cannot be billed twice' },
    ],
    exampleNote: 'Illustrative challan status lifecycle inside SupplySarthi.',
    limitations: [
      'SupplySarthi does not include GPS vehicle tracking or live driver map tracking.',
      'E-way bill portal integration is not built in.',
    ],
    relatedFeatures: [
      { label: 'Monthly Consolidated Billing', to: '/features/monthly-consolidated-billing' },
      { label: 'GST Billing Software', to: '/features/gst-billing-software' },
      { label: 'Customer Document Portal', to: '/features/customer-document-portal' },
    ],
    relatedIndustries: [
      { label: 'Dairy Suppliers', to: '/solutions/dairy-suppliers' },
      { label: 'Vegetable & Fruit Suppliers', to: '/solutions/vegetable-suppliers' },
      { label: 'Corporate Catering Suppliers', to: '/solutions/corporate-catering-suppliers' },
    ],
    faqs: [
      {
        question: 'How does SupplySarthi prevent duplicate billing of delivery challans?',
        answer: 'Each delivery record tracks its billing status and linked invoice reference. Once a challan is converted into an invoice, it is excluded from future unbilled selection.',
      },
      {
        question: 'Can customers download their delivery challans online?',
        answer: 'Yes. Invited customers can sign into the Customer Portal to view and download PDF copies of their delivery challans.',
      },
    ],
  },
  {
    slug: 'monthly-consolidated-billing',
    path: '/features/monthly-consolidated-billing',
    title: 'Monthly Consolidated GST Billing Software | Multiple Challans to 1 Invoice',
    metaDescription: 'Convert multiple unbilled delivery challans into one monthly consolidated GST invoice. Preserve distinct rates per delivery date and avoid duplicate billing.',
    eyebrow: 'Consolidated Billing',
    h1: '31 Delivery Challans. One Monthly GST Invoice.',
    intro: 'Stop manually merging dozens of daily delivery challans in Excel at month-end. Select eligible unbilled deliveries for a customer or site and generate a clean consolidated GST invoice.',
    planBadge: 'Available on All Plans',
    problemTitle: 'Why month-end billing takes days on spreadsheets',
    problemPoints: [
      'Adding up 30+ daily delivery slips for every restaurant or canteen takes hours of manual work.',
      'When mandi rates change mid-month, averaging prices creates tax and reconciliation errors.',
      'Accidentally omitting or double-counting even one challan delays customer payments.',
    ],
    solutionTitle: 'Accurate challan-to-invoice consolidation',
    solutionPoints: [
      'Filter eligible unbilled delivery records by customer, delivery site, and billing month.',
      'Preserve line-level rate differences instead of silently averaging fluctuating prices.',
      'Automatically apply intra-state CGST/SGST or inter-state IGST based on state codes.',
      'Lock billed deliveries to prevent duplicate invoicing.',
    ],
    workflowSteps: [
      { step: '01', title: 'Select customer & month', detail: 'Choose the customer, optional delivery site, and month-end billing window.' },
      { step: '02', title: 'Review eligible challans', detail: 'Inspect all unbilled deliveries, delivered quantities, and applied billing rates.' },
      { step: '03', title: 'Generate consolidated invoice', detail: 'Create a single GST Tax Invoice or Bill of Supply with challan references preserved.' },
      { step: '04', title: 'Download & share', detail: 'Download A4 PDF invoices and expose them automatically inside the Customer Portal.' },
    ],
    exampleTitle: 'Example: Preserving rate differences across deliveries',
    exampleRows: [
      { label: '01–10 Apr (DC-101 to DC-110)', value: 'Potato · 100 kg @ ₹25.00/kg = ₹2,500.00' },
      { label: '11–20 Apr (DC-111 to DC-120)', value: 'Potato · 100 kg @ ₹28.00/kg = ₹2,800.00' },
      { label: '21–30 Apr (DC-121 to DC-130)', value: 'Potato · 100 kg @ ₹26.00/kg = ₹2,600.00' },
      { label: 'Consolidated Invoice Total', value: '300 kg · ₹7,900.00 (no silent averaging)' },
    ],
    exampleNote: 'Illustrative example. Confirm your business eligibility for periodic consolidated GST invoicing with your Chartered Accountant.',
    limitations: [
      'SupplySarthi does not guarantee legal eligibility for month-end consolidated GST invoicing for every supplier category. Always verify GST time-of-supply rules with your CA.',
      'Automatic GST return filing (GSTR-1 / GSTR-3B) and e-invoicing IRP integration are not built in.',
    ],
    relatedFeatures: [
      { label: 'Delivery Challan Software', to: '/features/delivery-challan-software' },
      { label: 'GST Billing Software', to: '/features/gst-billing-software' },
      { label: 'Tally XML Export', to: '/features/tally-xml-export' },
    ],
    relatedIndustries: [
      { label: 'Dairy Suppliers', to: '/solutions/dairy-suppliers' },
      { label: 'Vegetable & Fruit Suppliers', to: '/solutions/vegetable-suppliers' },
      { label: 'Hotel & Restaurant Suppliers', to: '/solutions/hotel-restaurant-suppliers' },
    ],
    faqs: [
      {
        question: 'Multiple challan ka ek invoice kaise banaye?',
        answer: 'Select the customer and billing period inside the Invoices module, choose eligible unbilled delivery challans, verify delivered rates, and generate a single consolidated GST invoice.',
      },
      {
        question: 'Can I still issue daily invoices instead of monthly?',
        answer: 'Yes. SupplySarthi supports both daily invoicing and monthly consolidated invoicing depending on each customer requirement.',
      },
    ],
  },
  {
    slug: 'customer-ordering-portal',
    path: '/features/customer-ordering-portal',
    title: 'B2B Customer Ordering Portal for Wholesalers & Distributors',
    metaDescription: 'Give your B2B customers a self-service online ordering portal to browse approved products, see their negotiated prices, place repeat orders, and track order history.',
    eyebrow: 'Customer Self-Service',
    h1: 'B2B Customer Ordering Portal for Suppliers and Wholesalers',
    intro: 'Let hotels, restaurants, retailers, and corporate buyers place structured orders directly from their mobile or desktop browser—showing only their approved products and assigned rates.',
    planBadge: 'Available on All Plans',
    problemTitle: 'Why WhatsApp ordering slows down B2B teams',
    problemPoints: [
      'Suppliers waste hours re-typing customer lists into billing software every evening.',
      'Buyers repeatedly ask for current rates and availability before sending orders.',
      'One customer can accidentally be quoted another customer’s negotiated rate.',
    ],
    solutionTitle: 'A private self-service portal for every customer',
    solutionPoints: [
      'Invited buyers browse only their approved product catalogue with their active pricing.',
      'Mobile-friendly cart and quick quantity entry make daily repeat orders fast.',
      'Orders respect configured credit limits and flow straight into supplier demand planning.',
      'Buyers can track order history and switch between linked suppliers in one portal.',
    ],
    workflowSteps: [
      { step: '01', title: 'Invite your buyer', detail: 'Send a portal invitation linked to the customer account and optional allowed delivery sites.' },
      { step: '02', title: 'Buyer browses & orders', detail: 'Buyer sees approved items with applicable customer-wise or site-wise rates and places an order.' },
      { step: '03', title: 'Order reaches supplier dashboard', detail: 'Orders appear immediately in your queue for review, approval, and procurement consolidation.' },
      { step: '04', title: 'Track history & documents', detail: 'Buyers check past orders, challans, invoices, notes, and ledger balances anytime.' },
    ],
    exampleTitle: 'Portal capabilities for invited buyers',
    exampleRows: [
      { label: 'Approved Catalogue', value: 'Products, units, and assigned prices only' },
      { label: 'Order Placement', value: 'Cart, delivery date, instructions & remarks' },
      { label: 'Site Access Control', value: 'Scope site managers to specific delivery sites' },
      { label: 'Multi-Supplier Support', value: 'One buyer login can order from linked suppliers' },
    ],
    exampleNote: 'Every tenant remains strictly isolated through PostgreSQL Row Level Security.',
    limitations: [
      'Buyers must be invited by a supplier; public anonymous ordering is not enabled.',
      'Online payment gateway checkout for buyer invoices is not included inside the buyer portal.',
    ],
    relatedFeatures: [
      { label: 'Customer Document Portal', to: '/features/customer-document-portal' },
      { label: 'B2B Order Management', to: '/features/b2b-order-management' },
      { label: 'Customer-Wise Pricing', to: '/features/customer-wise-pricing' },
    ],
    relatedIndustries: [
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
      { label: 'FMCG Distributors', to: '/solutions/fmcg-distributors' },
      { label: 'Corporate Catering Suppliers', to: '/solutions/corporate-catering-suppliers' },
    ],
    faqs: [
      {
        question: 'Can one customer see another customer’s negotiated prices?',
        answer: 'No. Pricing and catalogue visibility are strictly isolated per tenant and customer account.',
      },
      {
        question: 'Can I restrict a buyer staff member to a single delivery site?',
        answer: 'Yes. Site managers can be scoped to specific allowed delivery sites under their parent customer account.',
      },
    ],
  },
  {
    slug: 'customer-document-portal',
    path: '/features/customer-document-portal',
    title: 'Customer Portal for Invoices, Challans & Ledger Downloads',
    metaDescription: 'Stop manually sending PDFs on WhatsApp. Give B2B buyers self-service access to download GST invoices, delivery challans, credit/debit notes, and ledger statements.',
    eyebrow: 'Document Self-Service',
    h1: 'Give Customers Online Access to Invoices, Challans and Ledgers',
    intro: 'Customers keep asking for invoice copies, delivery challans, and updated ledger statements? SupplySarthi gives invited buyers self-service PDF access in one secure portal.',
    planBadge: 'Available on All Plans',
    problemTitle: 'Endless document requests drain your accounts team',
    problemPoints: [
      'Staff spend hours searching folders to re-send old invoices and challan PDFs.',
      'Monthly statement reconciliation stalls when buyers have outdated ledger balances.',
      'Product shortage or quality disputes get buried inside chat threads.',
    ],
    solutionTitle: 'Every verified business document in one buyer portal',
    solutionPoints: [
      'Download GST Tax Invoice PDFs filtered by date range.',
      'Download Delivery Challan PDFs linked to delivered orders.',
      'Access Credit Notes, Debit Notes, and running Customer Ledger statements.',
      'Check live outstanding balance and submit product complaints directly.',
    ],
    workflowSteps: [
      { step: '01', title: 'Supplier posts documents', detail: 'Deliveries, invoices, notes, and payments are recorded normally in the supplier portal.' },
      { step: '02', title: 'Instant buyer visibility', detail: 'Posted documents appear under the Orders, Challans, Invoices, Notes, and Ledger tabs.' },
      { step: '03', title: 'Self-service PDF downloads', detail: 'Buyers download formatted PDF statements anytime without calling your office.' },
    ],
    exampleTitle: 'Verified documents accessible in the buyer portal',
    exampleRows: [
      { label: 'Invoices Tab', value: 'GST Tax Invoice PDF download' },
      { label: 'Challans Tab', value: 'Delivery Challan PDF download' },
      { label: 'Notes Tab', value: 'Credit Note & Debit Note PDF download' },
      { label: 'Ledger Tab', value: 'Running statement PDF + live outstanding balance' },
    ],
    exampleNote: 'Verified against src/buyer/BuyerPortalPages.tsx.',
    limitations: [
      'Only invited buyer accounts linked to an active customer record can access documents.',
      'Site-scoped users only see orders, challans, and invoices for their assigned delivery sites.',
    ],
    relatedFeatures: [
      { label: 'Customer Ordering Portal', to: '/features/customer-ordering-portal' },
      { label: 'Outstanding Payment Tracking', to: '/features/outstanding-payment-tracking' },
      { label: 'Delivery Challan Software', to: '/features/delivery-challan-software' },
    ],
    relatedIndustries: [
      { label: 'Hotel & Restaurant Suppliers', to: '/solutions/hotel-restaurant-suppliers' },
      { label: 'Corporate Catering Suppliers', to: '/solutions/corporate-catering-suppliers' },
      { label: 'FMCG Distributors', to: '/solutions/fmcg-distributors' },
    ],
    faqs: [
      {
        question: 'Can customers download their ledger statement as PDF?',
        answer: 'Yes. The buyer portal includes a Ledger tab with date-range filtering, running balance display, and one-click PDF statement download.',
      },
      {
        question: 'Can buyers raise quality or quantity complaints in the portal?',
        answer: 'Yes. Buyers can submit complaints against orders, and suppliers can review and optionally convert approved complaints into Credit Notes.',
      },
    ],
  },
  {
    slug: 'customer-wise-pricing',
    path: '/features/customer-wise-pricing',
    title: 'Customer-Wise Rate Management & Specific Pricing Software',
    metaDescription: 'Maintain different product rates for different B2B customers with effective dates. Stop pricing errors in Excel and automate invoice rate selection.',
    eyebrow: 'Pricing Control',
    h1: 'Customer-Wise Rate Management Software for B2B Suppliers',
    intro: 'Assign negotiated product rates to each customer account with effective dates so your ordering portal, deliveries, and GST invoices automatically apply the right price.',
    planBadge: 'Available on All Plans',
    problemTitle: 'How rate mistakes quietly erode wholesale margins',
    problemPoints: [
      'Staff rely on memory or old invoices to look up negotiated customer prices.',
      'Spreadsheet rate lists drift out of sync across sales, dispatch, and billing.',
      'Revised rates overwrite past context instead of following clear effective dates.',
    ],
    solutionTitle: 'Backend-enforced customer rate lists across every order',
    solutionPoints: [
      'Configure customer-specific rates per product with effective start dates.',
      'Automatic fallback to the default master product rate when no override exists.',
      'Apply delivered rate adjustments on unbilled deliveries when daily mandi rates shift.',
      'Upgrade to Growth or Business to add delivery-site-specific pricing on top.',
    ],
    workflowSteps: [
      { step: '01', title: 'Set default product rate', detail: 'Maintain your base catalogue rate for each product and unit.' },
      { step: '02', title: 'Assign customer rates', detail: 'Add contracted overrides for specific buyers with effective dates.' },
      { step: '03', title: 'Auto-apply on orders & billing', detail: 'Orders and invoices pull the verified active rate automatically.' },
    ],
    exampleTitle: 'Example: Pricing priority hierarchy',
    exampleRows: [
      { label: 'Default Product Rate (Potato)', value: '₹40.00 / kg (all plans)' },
      { label: 'Customer Rate (ABC Catering)', value: '₹38.00 / kg (all plans)' },
      { label: 'Site Rate (Noida Sector 62)', value: '₹35.00 / kg (Growth & Business plans)' },
      { label: 'Resolution Priority', value: 'Site Rate → Customer Rate → Default Rate' },
    ],
    exampleNote: 'Illustrative example demonstrating the exact priority order in SupplySarthi.',
    limitations: [
      'Customer-wise pricing is included on Trial, Starter, Growth, and Business plans.',
      'Site-wise dynamic pricing requires Growth or Business plans.',
    ],
    relatedFeatures: [
      { label: 'Site-Wise Pricing', to: '/features/site-wise-pricing' },
      { label: 'Customer Ordering Portal', to: '/features/customer-ordering-portal' },
      { label: 'GST Billing Software', to: '/features/gst-billing-software' },
    ],
    relatedIndustries: [
      { label: 'Vegetable & Fruit Suppliers', to: '/solutions/vegetable-suppliers' },
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
      { label: 'Corporate Catering Suppliers', to: '/solutions/corporate-catering-suppliers' },
    ],
    faqs: [
      {
        question: 'Customer wise alag rate kaise manage kare?',
        answer: 'Inside SupplySarthi Pricing, select a customer and assign specific product rates with effective dates. The system automatically applies those rates whenever that customer places an order or is billed.',
      },
      {
        question: 'Can I revise a product rate after delivery if mandi rates change?',
        answer: 'Yes. Use the Delivered Pricing module to adjust billing rates on eligible unbilled deliveries before generating an invoice.',
      },
    ],
  },
  {
    slug: 'site-wise-pricing',
    path: '/features/site-wise-pricing',
    title: 'Site-Wise & Multi-Location B2B Pricing Software',
    metaDescription: 'Set different product prices for each customer delivery site or branch. Priority resolution: Site Rate > Customer Rate > Default Rate (Growth & Business plans).',
    eyebrow: 'Multi-Site Pricing',
    h1: 'Site-Wise Dynamic Pricing Software for Multi-Location Buyers',
    intro: 'When one corporate catering client, hotel chain, or distributor operates multiple branches with different transport costs and contracts, manage independent rates per delivery site effortlessly.',
    planBadge: 'Growth & Business Plans',
    problemTitle: 'Why customer-level pricing is not enough for multi-branch clients',
    problemPoints: [
      'Different delivery locations incur different freight, distance, and local sourcing costs.',
      'Keeping separate spreadsheets per canteen or hotel branch leads to frequent billing disputes.',
      'Head office accounts teams need clean site-wise bills under one customer ledger.',
    ],
    solutionTitle: '3-level pricing priority enforced on the server',
    solutionPoints: [
      'Priority order: Site-Specific Rate > Customer-Specific Rate > Default Product Rate.',
      'Keep orders, delivery challans, invoices, and sales reports tagged per site.',
      'Support site-scoped buyer logins so each kitchen sees only its own allowed site.',
    ],
    workflowSteps: [
      { step: '01', title: 'Add delivery sites', detail: 'Create separate site profiles under a parent customer account.' },
      { step: '02', title: 'Assign site rate overrides', detail: 'Override specific product rates for locations with different contracts.' },
      { step: '03', title: 'Bill site-wise cleanly', detail: 'Generate monthly consolidated GST invoices per site while keeping one parent customer ledger.' },
    ],
    exampleTitle: 'Illustrative multi-site pricing example',
    exampleRows: [
      { label: 'Default Catalogue Rate', value: '₹40.00 / kg' },
      { label: 'Customer Rate (ABC Corp)', value: '₹38.00 / kg' },
      { label: 'Site A: Noida Sector 62', value: '₹35.00 / kg (Site override applied)' },
      { label: 'Site B: Gurugram Cyber City', value: '₹38.00 / kg (Falls back to Customer rate)' },
    ],
    exampleNote: 'Illustrative example showing automatic fallback when a site override is not set.',
    limitations: [
      'Site-wise dynamic pricing is available on Growth and Business plans only (disabled on Trial and Starter by default).',
    ],
    relatedFeatures: [
      { label: 'Customer-Wise Pricing', to: '/features/customer-wise-pricing' },
      { label: 'Monthly Consolidated Billing', to: '/features/monthly-consolidated-billing' },
      { label: 'B2B Order Management', to: '/features/b2b-order-management' },
    ],
    relatedIndustries: [
      { label: 'Corporate Catering Suppliers', to: '/solutions/corporate-catering-suppliers' },
      { label: 'Hotel & Restaurant Suppliers', to: '/solutions/hotel-restaurant-suppliers' },
      { label: 'FMCG Distributors', to: '/solutions/fmcg-distributors' },
    ],
    faqs: [
      {
        question: 'Which plans include site-wise dynamic pricing?',
        answer: 'Site-wise dynamic pricing is included on the Growth (₹999/month) and Business (₹1,999/month) plans. Trial and Starter plans include customer-wise pricing.',
      },
      {
        question: 'What happens if a product has no site-specific rate?',
        answer: 'SupplySarthi automatically falls back to the Customer-Specific Rate, and if none exists, to the Default Product Rate.',
      },
    ],
  },
  {
    slug: 'order-consolidation',
    path: '/features/order-consolidation',
    title: 'Order Consolidation & Daily Purchase Requirement Software',
    metaDescription: 'Automatically combine multiple customer orders into one item-wise procurement sheet. Stop manual morning calculator totals for mandi and wholesale buying.',
    eyebrow: 'Procurement Planning',
    h1: 'Combine Customer Orders into One Item-Wise Purchase Requirement',
    intro: 'Turn dozens of evening customer orders into a single accurate item-wise procurement sheet automatically—ready for early morning purchasing and vendor dispatch.',
    planBadge: 'Demand: All Plans · Purchases: Growth+',
    problemTitle: 'Manual morning procurement wastes hours and causes shortages',
    problemPoints: [
      'Summing 20+ customer WhatsApp lists on a calculator at 5 AM leads to missed items.',
      'Over-buying causes spoilage and dead stock; under-buying breaks customer SLAs.',
      'Cancelled orders accidentally stay inside manually copied spreadsheets.',
    ],
    solutionTitle: 'Automatic item-wise demand aggregation',
    solutionPoints: [
      'Aggregates active customer orders across all customers and delivery sites into one sheet.',
      'Automatically excludes cancelled and rejected orders.',
      'View total quantities per item and connect directly to Purchase Orders & GRNs (Growth & Business).',
    ],
    workflowSteps: [
      { step: '01', title: 'Collect active orders', detail: 'Receive customer orders through the portal or direct staff entry.' },
      { step: '02', title: 'Open Demand sheet', detail: 'SupplySarthi sums quantities item-wise across every active order automatically.' },
      { step: '03', title: 'Buy & receive inward', detail: 'Use totals for morning mandi buying or create Purchase Orders and GRNs on Growth/Business plans.' },
    ],
    exampleTitle: 'Illustrative morning procurement roll-up',
    exampleRows: [
      { label: 'Customer A (Kitchen 1)', value: '20 kg Potato' },
      { label: 'Customer B (Canteen 2)', value: '35 kg Potato' },
      { label: 'Customer C (Hotel 3)', value: '15 kg Potato' },
      { label: 'Total Purchase Requirement', value: '70 kg Potato' },
    ],
    exampleNote: 'Illustrative consolidation showing exact addition across active orders.',
    limitations: [
      'Full Purchases & Vendors module (POs, GRN, vendor payments, vendor ledgers) requires Growth or Business plans.',
    ],
    relatedFeatures: [
      { label: 'B2B Order Management', to: '/features/b2b-order-management' },
      { label: 'Inventory Management', to: '/features/inventory-management' },
      { label: 'Delivery Challan Software', to: '/features/delivery-challan-software' },
    ],
    relatedIndustries: [
      { label: 'Vegetable & Fruit Suppliers', to: '/solutions/vegetable-suppliers' },
      { label: 'Corporate Catering Suppliers', to: '/solutions/corporate-catering-suppliers' },
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
    ],
    faqs: [
      {
        question: 'Can I share or export the daily procurement requirement sheet?',
        answer: 'Yes. Demand and procurement requirement reports are built in so your purchasing team can review total item-wise quantities clearly.',
      },
      {
        question: 'Does it automatically exclude cancelled orders?',
        answer: 'Yes. Cancelled and rejected orders are excluded from consolidated demand totals automatically.',
      },
    ],
  },
  {
    slug: 'outstanding-payment-tracking',
    path: '/features/outstanding-payment-tracking',
    title: 'Customer Outstanding Tracking & Receivables Ageing Software',
    metaDescription: 'Track customer overdue payments, record receipts with FIFO allocation, monitor credit limits, and review receivables ageing buckets (1–30, 31–60, 61–90, >90 days).',
    eyebrow: 'Receivables & Ledger',
    h1: 'Track Customer Payments, Ledgers and Outstanding Ageing',
    intro: 'Know exactly who owes what, which invoices are overdue, and how much credit remains available—with FIFO receipt allocation, running customer ledgers, and ageing buckets.',
    planBadge: 'Available on All Plans',
    problemTitle: 'Why B2B cash flow gets stuck in overdue receivables',
    problemPoints: [
      'Partial receipts recorded on paper leave confusion over which invoice is settled.',
      'Checking only invoiced balance misses unbilled open orders that silently breach credit limits.',
      'Chasing overdue accounts takes guesswork without clear ageing buckets.',
    ],
    solutionTitle: 'Clear receivables visibility from order to collection',
    solutionPoints: [
      'Record customer receipts with automatic FIFO allocation against oldest open invoices.',
      'Track ageing across Not Due, Due Today, 1–30, 31–60, 61–90, and >90 day buckets.',
      'Issue structured Credit Notes and Debit Notes that update the running customer ledger.',
      'Monitor true available credit: Credit Limit − Outstanding − Reserved Orders.',
    ],
    workflowSteps: [
      { step: '01', title: 'Post invoices & notes', detail: 'Every GST invoice, credit note, and debit note updates the running customer ledger.' },
      { step: '02', title: 'Record receipts', detail: 'Log bank, UPI, or cash receipts and allocate amounts cleanly against open invoices.' },
      { step: '03', title: 'Review ageing buckets', detail: 'Prioritise follow-ups using 1–30, 31–60, 61–90, and >90 day overdue summaries.' },
    ],
    exampleTitle: 'Illustrative credit exposure calculation',
    exampleRows: [
      { label: 'Customer Credit Limit', value: '₹1,00,000.00' },
      { label: 'Unpaid Posted Invoices', value: '₹60,000.00' },
      { label: 'Open Unbilled Orders (Reserved)', value: '₹25,000.00' },
      { label: 'Available Credit Remaining', value: '₹15,000.00' },
    ],
    exampleNote: 'Illustrative example showing how credit reservation protects against oversupply.',
    limitations: [
      'SupplySarthi tracks payments recorded by your team; it does not auto-reconcile live bank statements or send automated WhatsApp payment reminders via WhatsApp Business API.',
    ],
    relatedFeatures: [
      { label: 'Customer Document Portal', to: '/features/customer-document-portal' },
      { label: 'Monthly Consolidated Billing', to: '/features/monthly-consolidated-billing' },
      { label: 'Tally XML Export', to: '/features/tally-xml-export' },
    ],
    relatedIndustries: [
      { label: 'FMCG Distributors', to: '/solutions/fmcg-distributors' },
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
      { label: 'Dairy Suppliers', to: '/solutions/dairy-suppliers' },
    ],
    faqs: [
      {
        question: 'Udhar payment kaise track kare?',
        answer: 'Open the Outstanding or Customer Ledger module in SupplySarthi to see each customer’s unpaid balance, ageing bucket, and receipt history. Record partial or full receipts to update balances instantly.',
      },
      {
        question: 'Can customers view their own ledger balance online?',
        answer: 'Yes. Invited buyers can view their running ledger statement and outstanding balance inside the Customer Portal.',
      },
    ],
  },
  {
    slug: 'tally-xml-export',
    path: '/features/tally-xml-export',
    title: 'GST Billing Software with Tally XML Export | TallyPrime Compatible',
    metaDescription: 'Export Sales, Receipt, Credit Note, and Debit Note vouchers as Tally-compatible XML files for manual import into TallyPrime and Tally.ERP 9.',
    eyebrow: 'Accounting Export',
    h1: 'Export Sales, Receipt & Note Vouchers to TallyPrime via XML',
    intro: 'Avoid re-typing every wholesale invoice and receipt into Tally manually. Map your Tally ledger names once and download balanced XML voucher files ready for manual import.',
    planBadge: 'Growth & Business Plans',
    problemTitle: 'Re-entering hundreds of bills into Tally wastes days',
    problemPoints: [
      'Accountants spend days re-keying invoices, receipts, and GST splits from spreadsheets into Tally.',
      'Manual entry introduces ledger mismatches, wrong tax totals, and missed credit notes.',
    ],
    solutionTitle: 'Clean, configurable Tally-compatible XML file export',
    solutionPoints: [
      'Configure your exact Tally ledger names for Sales, CGST, SGST, IGST, Bank, and Cash.',
      'Export Sales, Receipt, Credit Note, and Debit Note vouchers for your chosen date range.',
      'Import the downloaded XML file manually into TallyPrime or Tally.ERP 9.',
    ],
    workflowSteps: [
      { step: '01', title: 'Map Tally ledger names', detail: 'Match SupplySarthi Sales, tax, cash, and bank ledgers to your existing Tally company.' },
      { step: '02', title: 'Choose date range & voucher types', detail: 'Select Sales, Receipts, Credit Notes, or Debit Notes for the period to export.' },
      { step: '03', title: 'Download XML & import manually', detail: 'Download the XML file and import it using TallyPrime / Tally.ERP 9 XML Import.' },
    ],
    exampleTitle: 'Supported Tally XML voucher types',
    exampleRows: [
      { label: 'Sales Vouchers', value: 'Supported (with CGST/SGST or IGST ledgers)' },
      { label: 'Receipt Vouchers', value: 'Supported (Bank / Cash ledger mapping)' },
      { label: 'Credit Note Vouchers', value: 'Supported' },
      { label: 'Debit Note Vouchers', value: 'Supported' },
    ],
    exampleNote: 'Important: This is a manual XML file export and import workflow — NOT an automatic real-time two-way Tally sync.',
    limitations: [
      'Tally XML Export is available on Growth and Business plans only (disabled on Trial and Starter by default).',
      'Does not perform live background or two-way automatic synchronization with Tally.',
      'Always test-import into a backup Tally company before importing large monthly batches.',
    ],
    relatedFeatures: [
      { label: 'GST Billing Software', to: '/features/gst-billing-software' },
      { label: 'Monthly Consolidated Billing', to: '/features/monthly-consolidated-billing' },
      { label: 'Outstanding Payment Tracking', to: '/features/outstanding-payment-tracking' },
    ],
    relatedIndustries: [
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
      { label: 'FMCG Distributors', to: '/solutions/fmcg-distributors' },
      { label: 'Hotel & Restaurant Suppliers', to: '/solutions/hotel-restaurant-suppliers' },
    ],
    faqs: [
      {
        question: 'Is Tally integration automatic or manual?',
        answer: 'It is a manual file export workflow. You download Tally-compatible XML files from SupplySarthi and import them manually into TallyPrime or Tally.ERP 9.',
      },
      {
        question: 'Which plans include Tally XML export?',
        answer: 'Tally XML Export is included on Growth (₹999/month) and Business (₹1,999/month) plans.',
      },
    ],
  },
  {
    slug: 'gst-billing-software',
    path: '/features/gst-billing-software',
    title: 'GST Billing Software for Wholesalers & Distributors India',
    metaDescription: 'Generate daily and monthly consolidated GST Tax Invoices with HSN codes, automatic CGST/SGST or IGST calculation, A4 PDF download, and credit/debit notes.',
    eyebrow: 'GST Invoicing',
    h1: 'GST Billing Software Built for Indian Wholesalers and Distributors',
    intro: 'Create accurate GST Tax Invoices and Bills of Supply with HSN codes, state-code-based CGST/SGST or IGST tax calculation, printable A4 layouts, and clean ledger postings.',
    planBadge: 'Available on All Plans',
    problemTitle: 'Generic billing apps miss recurring B2B supply workflows',
    problemPoints: [
      'Creating daily bills manually does not match monthly consolidated supplier agreements.',
      'Wrong state-code tax splits cause GST reconciliation headaches.',
      'Unlinked credit notes and payments break running customer balances.',
    ],
    solutionTitle: 'Connected GST billing tied directly to deliveries & ledgers',
    solutionPoints: [
      'Automatic intra-state (CGST + SGST) vs inter-state (IGST) calculation using supplier and customer state codes.',
      'Support for daily invoices or monthly consolidated GST invoices from unbilled deliveries.',
      'Structured HSN codes, printable A4 PDF layouts, and Credit/Debit Note adjustments.',
      'Export invoices to TallyPrime via XML on Growth and Business plans.',
    ],
    workflowSteps: [
      { step: '01', title: 'Maintain HSN & GST rates', detail: 'Configure product HSN codes, GST percentages, and customer GSTINs once.' },
      { step: '02', title: 'Select deliveries to bill', detail: 'Choose daily or monthly unbilled deliveries while preserving exact line rates.' },
      { step: '03', title: 'Generate A4 GST invoice', detail: 'Post the invoice to update the customer ledger and make the PDF available in the buyer portal.' },
    ],
    exampleTitle: 'Tax calculation coverage',
    exampleRows: [
      { label: 'Intra-State Supply', value: 'Automatic CGST + SGST split' },
      { label: 'Inter-State Supply', value: 'Automatic IGST calculation' },
      { label: 'Exempt / Non-GST', value: 'Supported via product GST configuration' },
      { label: 'Rounding & Precision', value: 'NUMERIC(18,2) money, NUMERIC(18,4) qty/rate' },
    ],
    exampleNote: 'SupplySarthi calculates GST based on configured master data and state codes.',
    limitations: [
      'Does not perform automatic GST return filing (GSTR-1 / GSTR-3B) with the GST portal.',
      'E-invoicing (IRN/QR) and e-way bill government API integrations are not included.',
    ],
    relatedFeatures: [
      { label: 'Monthly Consolidated Billing', to: '/features/monthly-consolidated-billing' },
      { label: 'Tally XML Export', to: '/features/tally-xml-export' },
      { label: 'Delivery Challan Software', to: '/features/delivery-challan-software' },
    ],
    relatedIndustries: [
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
      { label: 'FMCG Distributors', to: '/solutions/fmcg-distributors' },
      { label: 'Corporate Catering Suppliers', to: '/solutions/corporate-catering-suppliers' },
    ],
    faqs: [
      {
        question: 'Does SupplySarthi automatically choose CGST/SGST vs IGST?',
        answer: 'Yes. It determines intra-state vs inter-state GST treatment from the supplier and customer state codes configured in your account.',
      },
      {
        question: 'Is SupplySarthi a replacement for full accounting software like Tally?',
        answer: 'No. SupplySarthi focuses on B2B order-to-payment operations and GST billing, and lets Growth/Business users export voucher XML files to TallyPrime for full statutory accounting.',
      },
    ],
  },
  {
    slug: 'inventory-management',
    path: '/features/inventory-management',
    title: 'Inventory & Stock Control Software for Distributors India',
    metaDescription: 'Track stock levels, movements, wastage, adjustments, low-stock alerts, and stock ledgers alongside purchase orders and GRNs on Growth and Business plans.',
    eyebrow: 'Inventory Control',
    h1: 'Inventory & Stock Control Software for Distributors',
    intro: 'Monitor real-time stock movements, goods inward (GRN), wastage/spoilage, manual adjustments, and low-stock alerts directly connected to your daily wholesale operations.',
    planBadge: 'Growth & Business Plans',
    problemTitle: 'Unrecorded wastage and blind stock counts cost real money',
    problemPoints: [
      'Stock sheets lag behind daily purchases and dispatches.',
      'Perishable spoilage and manual adjustments disappear without an audit trail.',
      'Fast-moving SKUs hit stock-out unexpectedly before peak orders.',
    ],
    solutionTitle: 'Audit-ready stock ledger connected to purchases & deliveries',
    solutionPoints: [
      'Track stock inward from Goods Receipt Notes (GRN), movements, wastage, and adjustments.',
      'Configure low-stock alerts to spot replenishment needs early.',
      'Maintain vendor profiles, Purchase Orders, vendor payments, and vendor ledgers.',
    ],
    workflowSteps: [
      { step: '01', title: 'Record inward stock (GRN)', detail: 'Receive stock against vendor Purchase Orders to increase available quantities.' },
      { step: '02', title: 'Log wastage or adjustments', detail: 'Record spoilage, damage, or physical count adjustments with clear reasons.' },
      { step: '03', title: 'Review stock ledger', detail: 'Audit every stock movement and respond to low-stock alerts promptly.' },
    ],
    exampleTitle: 'Inventory module scope',
    exampleRows: [
      { label: 'Stock Movements Ledger', value: 'Full inward, outward, wastage & adjustment history' },
      { label: 'Low-Stock Alerts', value: 'Configured per product threshold' },
      { label: 'Vendor & Purchase Links', value: 'PO → GRN → Vendor Ledger' },
      { label: 'Plan Availability', value: 'Growth (₹999/mo) & Business (₹1,999/mo)' },
    ],
    exampleNote: 'Inventory & Stock Control is gated on Growth and Business plans by default.',
    limitations: [
      'Inventory & Stock Control and Procurement & Stock modules are disabled on Trial and Starter plans by default.',
      'Batch/expiry-date FEFO automation and barcode scanner hardware integrations are not included.',
    ],
    relatedFeatures: [
      { label: 'Order Consolidation', to: '/features/order-consolidation' },
      { label: 'B2B Order Management', to: '/features/b2b-order-management' },
      { label: 'Delivery Challan Software', to: '/features/delivery-challan-software' },
    ],
    relatedIndustries: [
      { label: 'Grocery Wholesalers', to: '/solutions/grocery-wholesalers' },
      { label: 'FMCG Distributors', to: '/solutions/fmcg-distributors' },
      { label: 'Vegetable & Fruit Suppliers', to: '/solutions/vegetable-suppliers' },
    ],
    faqs: [
      {
        question: 'Which plans include Inventory & Stock Control?',
        answer: 'Inventory & Stock Control and Procurement & Stock are included on the Growth and Business plans.',
      },
      {
        question: 'Can I track spoilage or wastage?',
        answer: 'Yes. You can log wastage and stock adjustments inside the Inventory module so your stock ledger stays accurate.',
      },
    ],
  },
];

