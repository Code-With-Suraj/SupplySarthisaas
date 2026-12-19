export interface HelpArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  steps: string[];
  relatedIds?: string[];
}

export const HELP_CATEGORIES = [
  'Getting Started',
  'Products & Pricing',
  'Orders & Buyer Portal',
  'Procurement & Inventory',
  'Deliveries & Billing',
  'Payments & Ledgers',
  'Exports & Administration',
] as const;

export const HELP_ARTICLES: HelpArticle[] = [
  {
    id: 'getting-started',
    category: 'Getting Started',
    title: 'Getting started with SupplySarthi',
    summary: 'Set up your supplier workspace in minutes after onboarding.',
    steps: [
      'Sign in or register through the Sign In / Onboarding flow.',
      'Open Business Settings to confirm your business name, GSTIN, state code, and bank details.',
      'Add products inside Products, then add customers inside Customers.',
      'Create your first order inside Orders or invite a buyer to the Customer Ordering Portal.',
    ],
    relatedIds: ['business-settings', 'add-products', 'add-customers'],
  },
  {
    id: 'business-settings',
    category: 'Getting Started',
    title: 'Setting up business details',
    summary: 'Configure company identity, GST registration state, and bank information.',
    steps: [
      'Go to Administration → Business Settings in the left sidebar.',
      'Enter your legal business name, contact phone, email, address, and state code.',
      'Add your GSTIN if GST-registered so invoices compute CGST/SGST or IGST accurately.',
      'Enter bank details if you want them printed on A4 invoices, then save changes.',
    ],
  },
  {
    id: 'install-pwa',
    category: 'Getting Started',
    title: 'Installing SupplySarthi as a PWA',
    summary: 'Add SupplySarthi to your mobile or desktop home screen where supported.',
    steps: [
      'Open SupplySarthi in a supported mobile or desktop browser (such as Chrome on Android or Safari on iOS).',
      'On Android Chrome, tap the install prompt or open the More menu and select Install SupplySarthi.',
      'On iPhone Safari, tap Share → Add to Home Screen → Add.',
    ],
  },
  {
    id: 'login-troubleshooting',
    category: 'Getting Started',
    title: 'Troubleshooting login issues',
    summary: 'Quick checks if you have trouble signing in to your workspace.',
    steps: [
      'Verify you are using the exact email address registered with your workspace.',
      'Use the Forgot Password option on the Sign In page if you need to reset credentials.',
      'If joining via an invite link, make sure to confirm your email and accept the invitation token.',
      'If an old browser cache causes display issues, refresh the page or clear site cache and sign in again.',
    ],
  },
  {
    id: 'add-products',
    category: 'Products & Pricing',
    title: 'Adding products',
    summary: 'Build your product catalogue with units, HSN codes, and GST rates.',
    steps: [
      'Navigate to Masters → Products.',
      'Click the button to add a new product.',
      'Enter product name, category, unit, default selling price, HSN code, and GST percentage.',
      'Save the product so it becomes available in pricing lists, orders, and buyer catalogues.',
    ],
  },
  {
    id: 'add-customers',
    category: 'Products & Pricing',
    title: 'Adding customers',
    summary: 'Create customer accounts with GST details and credit limits.',
    steps: [
      'Open Masters → Customers.',
      'Add customer business name, contact mobile, email, state code, GSTIN, and credit limit.',
      'Save the record to enable ordering, delivery challans, invoicing, and ledger tracking.',
    ],
  },
  {
    id: 'customer-sites',
    category: 'Products & Pricing',
    title: 'Creating customer sites',
    summary: 'Manage multiple delivery locations under a single customer account.',
    steps: [
      'Go to Masters → Customer Sites.',
      'Select the parent customer account.',
      'Enter the delivery site name, address, contact details, and optional site discount.',
      'Save the site so orders, challans, and invoices can be tagged accurately.',
    ],
  },
  {
    id: 'customer-rates',
    category: 'Products & Pricing',
    title: 'Configuring customer rates',
    summary: 'Assign negotiated product rates for specific customers (all plans).',
    steps: [
      'Open Masters → Pricing & Discounts.',
      'Select the customer and product you want to override.',
      'Set the negotiated rate and effective date, then save.',
    ],
  },
  {
    id: 'site-rates',
    category: 'Products & Pricing',
    title: 'Configuring site-specific rates',
    summary: 'Set branch-specific product rates (Growth & Business plans).',
    steps: [
      'Ensure your workspace is on the Growth or Business plan.',
      'Open Masters → Pricing & Discounts and select the customer and delivery site.',
      'Enter the site-specific rate. Priority order is always: Site Rate > Customer Rate > Default Rate.',
    ],
  },
  {
    id: 'create-orders',
    category: 'Orders & Buyer Portal',
    title: 'Creating customer orders',
    summary: 'Record customer orders directly from the supplier portal.',
    steps: [
      'Click New Order in the top bar or open Operations → Orders.',
      'Choose the customer and delivery site (if applicable).',
      'Add products and quantities — effective contracted rates apply automatically.',
      'Submit the order to include it in Demand Planning and delivery workflows.',
    ],
  },
  {
    id: 'buyer-portal',
    category: 'Orders & Buyer Portal',
    title: 'Using the buyer portal',
    summary: 'How invited buyers browse catalogues, manage carts, and place orders.',
    steps: [
      'Sign in to the Buyer Portal using your invited account.',
      'If connected to multiple suppliers, use the Active Supplier switcher in the top bar.',
      'Browse Catalogue, add items to Cart, review quantities, and place the order.',
      'Track order status, challans, and invoices under Orders & Docs.',
    ],
  },
  {
    id: 'procurement',
    category: 'Procurement & Inventory',
    title: 'Preparing procurement requirements',
    summary: 'Consolidate item-wise demand across active customer orders.',
    steps: [
      'Navigate to Operations → Demand Planning.',
      'Review consolidated product quantities across active orders (cancelled and rejected orders are excluded).',
      'Share or print the procurement sheet for purchasing.',
    ],
  },
  {
    id: 'purchases',
    category: 'Procurement & Inventory',
    title: 'Recording purchases',
    summary: 'Manage vendors, purchase orders, GRNs, and vendor ledgers.',
    steps: [
      'Open Procurement & Stock → Purchases & Vendors.',
      'Add vendor records, create Purchase Orders (POs), and record Goods Receipt (GRN).',
      'Track vendor payments, debit/credit notes, and vendor ledger balances from the same module.',
    ],
  },
  {
    id: 'inventory',
    category: 'Procurement & Inventory',
    title: 'Viewing inventory',
    summary: 'Monitor stock movements, wastage, and low-stock alerts (Growth & Business plans).',
    steps: [
      'Navigate to Procurement & Stock → Inventory & Stock.',
      'Review current stock balances, record wastage/adjustments, and monitor low-stock alerts.',
      'Note: Inventory & Stock Control requires the Growth or Business plan.',
    ],
  },
  {
    id: 'deliveries',
    category: 'Deliveries & Billing',
    title: 'Managing deliveries',
    summary: 'Record actual delivered quantities and dispatch status.',
    steps: [
      'Open Operations → Deliveries.',
      'Select an order and enter actual delivered quantities for each line item.',
      'Save the delivery record to generate or link a delivery challan.',
    ],
  },
  {
    id: 'delivery-challans',
    category: 'Deliveries & Billing',
    title: 'Generating delivery challans',
    summary: 'Manage digital delivery challans and track billing status.',
    steps: [
      'Go to Operations → Delivery Challans.',
      'View linked challans, verify delivered quantities, and print or download challan documents.',
      'Billed status updates automatically once a challan is included in a GST invoice.',
    ],
  },
  {
    id: 'delivered-rates',
    category: 'Deliveries & Billing',
    title: 'Updating eligible delivery rates',
    summary: 'Adjust unbilled delivered product billing rates before invoicing.',
    steps: [
      'Open Operations → Delivered Pricing.',
      'Locate an eligible unbilled delivery record.',
      'Update the billing rate and provide a reason — original order rate history remains preserved.',
    ],
  },
  {
    id: 'gst-invoices',
    category: 'Deliveries & Billing',
    title: 'Creating GST invoices',
    summary: 'Generate Tax Invoices with CGST/SGST or IGST breakdown and PDF output.',
    steps: [
      'Go to Accounting → Invoices.',
      'Select the customer and eligible unbilled delivery records.',
      'Review HSN codes, taxable amounts, and CGST/SGST or IGST calculation.',
      'Generate the invoice and download or print the A4 PDF.',
    ],
  },
  {
    id: 'monthly-invoices',
    category: 'Deliveries & Billing',
    title: 'Generating monthly consolidated invoices',
    summary: 'Combine multiple daily delivery challans into a single monthly GST invoice.',
    steps: [
      'Open Accounting → Invoices and start a consolidated monthly invoice.',
      'Select the customer, optional delivery site, and billing month.',
      'Include eligible unbilled delivery challans — distinct daily rates are preserved without averaging.',
      'Generate the invoice; linked challans are marked billed to prevent duplicates.',
    ],
  },
  {
    id: 'payments',
    category: 'Payments & Ledgers',
    title: 'Recording payments',
    summary: 'Record customer receipts with FIFO invoice allocation.',
    steps: [
      'Open Accounting → Payments.',
      'Select the customer, payment date, mode, amount, and reference.',
      'Save the receipt to allocate it FIFO against open invoices and update the ledger.',
    ],
  },
  {
    id: 'outstanding',
    category: 'Payments & Ledgers',
    title: 'Checking customer outstanding',
    summary: 'Review pending receivables and ageing buckets.',
    steps: [
      'Open Accounting → Outstanding.',
      'Review customer balances grouped across ageing buckets.',
      'Use customer-specific reminders where needed (sent directly to the customer mobile number).',
    ],
  },
  {
    id: 'ledger',
    category: 'Payments & Ledgers',
    title: 'Viewing customer ledger',
    summary: 'Inspect running debit/credit transaction history for each customer.',
    steps: [
      'Navigate to Accounting → Customer Ledger.',
      'Select the customer and date range to review invoices, receipts, and credit/debit notes.',
    ],
  },
  {
    id: 'tally-export',
    category: 'Exports & Administration',
    title: 'Exporting Tally XML',
    summary: 'Download Tally-compatible XML vouchers for TallyPrime or Tally.ERP 9.',
    steps: [
      'Open Analytics → Tally XML Export.',
      'Configure your Tally ledger names (Sales, CGST, SGST, IGST, Bank, Cash).',
      'Select the date range and voucher types (Sales, Receipt, Credit Note, Debit Note).',
      'Download the XML file and import it manually into TallyPrime or Tally.ERP 9.',
    ],
  },
  {
    id: 'staff-management',
    category: 'Exports & Administration',
    title: 'Managing staff',
    summary: 'Invite team members and manage role-based permissions.',
    steps: [
      'Open Administration → Staff Management.',
      'Invite staff with the appropriate role within your plan’s staff seat limit.',
      'Share the generated invite link and review active team access regularly.',
    ],
  },
  {
    id: 'subscription-plans',
    category: 'Exports & Administration',
    title: 'Managing subscription plans',
    summary: 'Check your active plan limits, trial status, and upgrade options.',
    steps: [
      'Open Administration → Subscription.',
      'Review your current plan code (Trial, Starter, Growth, Business) and active limits.',
      'Contact the SupplySarthi team via WhatsApp or email if you need assistance upgrading.',
    ],
  },
];

