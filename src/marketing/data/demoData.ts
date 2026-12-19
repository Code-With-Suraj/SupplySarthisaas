import type { DemoChallanLine } from '../utils/demoCalculations';

export const DEMO_BUSINESS = {
  name: 'Fresh Supply Traders',
  location: 'Noida, Uttar Pradesh',
  gstin: '09DEMOFS1234A1Z5',
  note: 'Illustrative Demonstration Data',
};

export const HERO_PREVIEW_KPIS = [
  { label: "Today's Orders", value: '24', sub: '4 pending approval', tone: 'neutral' as const },
  { label: 'Completed Deliveries', value: '18', sub: '6 pending dispatch', tone: 'success' as const },
  { label: 'Daily Supply Value', value: '₹78,450', sub: '12 unbilled challans', tone: 'neutral' as const },
  { label: 'Outstanding', value: '₹1,24,500', sub: 'Across 4 accounts', tone: 'warning' as const },
];

export const HERO_PREVIEW_ROWS = [
  {
    id: 'ORD-2401',
    customer: 'Green Kitchen Services',
    site: 'Noida Sector 62',
    amount: 14850,
    challan: 'DC-0412',
    status: 'Delivered' as const,
  },
  {
    id: 'ORD-2402',
    customer: 'Sunrise Hospitality',
    site: 'Gurugram Cyber City',
    amount: 21400,
    challan: 'DC-0413',
    status: 'Pending' as const,
  },
  {
    id: 'ORD-2403',
    customer: 'Urban Foods',
    site: 'Delhi Okhla Phase 2',
    amount: 9800,
    challan: 'Unbilled',
    status: 'Delivered' as const,
  },
  {
    id: 'ORD-2404',
    customer: 'Metro Catering',
    site: 'Noida Sector 135',
    amount: 32400,
    challan: 'DC-0414',
    status: 'Dispatched' as const,
  },
];

export interface PricingDemoCustomer {
  id: string;
  name: string;
  site: string;
  defaultRate: number;
  customerRate: number | null;
  siteRate: number | null;
  planSupportsSiteRate: boolean;
}

export const PRICING_DEMO_PRODUCT = {
  name: 'Tomato (Hybrid)',
  unit: 'kg',
  hsn: '0702',
  defaultRate: 40,
};

export const PRICING_DEMO_CUSTOMERS: PricingDemoCustomer[] = [
  {
    id: 'green-kitchen-62',
    name: 'Green Kitchen Services',
    site: 'Noida Sector 62',
    defaultRate: 40,
    customerRate: 38,
    siteRate: 35,
    planSupportsSiteRate: true,
  },
  {
    id: 'sunrise-dlf',
    name: 'Sunrise Hospitality',
    site: 'Gurugram DLF Phase 3',
    defaultRate: 40,
    customerRate: 37,
    siteRate: null,
    planSupportsSiteRate: true,
  },
  {
    id: 'urban-okhla',
    name: 'Urban Foods',
    site: 'Delhi Okhla Phase 2',
    defaultRate: 40,
    customerRate: null,
    siteRate: null,
    planSupportsSiteRate: true,
  },
  {
    id: 'metro-135',
    name: 'Metro Catering',
    site: 'Noida Sector 135',
    defaultRate: 40,
    customerRate: 38,
    siteRate: 36,
    planSupportsSiteRate: true,
  },
];

export interface ProcurementOrderRow {
  customer: string;
  item: string;
  site: string;
  qtyKg: number;
}

export const PROCUREMENT_DEMO_ORDERS: ProcurementOrderRow[] = [
  { customer: 'Green Kitchen Services', item: 'Potato', site: 'Noida Sector 62', qtyKg: 20 },
  { customer: 'Sunrise Hospitality', item: 'Potato', site: 'Gurugram Cyber City', qtyKg: 35 },
  { customer: 'Urban Foods', item: 'Potato', site: 'Delhi Okhla Phase 2', qtyKg: 15 },
];

export const PROCUREMENT_EXTRA_ITEMS = [
  { item: 'Onion (Nashik)', orders: 4, totalQty: 60, unit: 'kg' },
  { item: 'Tomato (Hybrid)', orders: 3, totalQty: 45, unit: 'kg' },
  { item: 'Capsicum (Green)', orders: 2, totalQty: 18, unit: 'kg' },
];

// Deterministic 31-day December delivery challan list for the signature billing showcase.
// Total taxable amounts are realistic daily supplies (5% GST grocery/produce sample rate).
const DECEMBER_AMOUNTS: number[] = [
  4250, 3800, 5100, 4750, 3950, 4400, 3600, 4900, 5200, 4150,
  3700, 4600, 4850, 5300, 4050, 3900, 4450, 5050, 4300, 3850,
  4700, 5150, 4200, 4550, 3650, 4800, 5000, 4350, 4650, 3950,
  4500,
];

export const MONTHLY_BILLING_CHALLANS: DemoChallanLine[] = DECEMBER_AMOUNTS.map((amount, index) => {
  const day = String(index + 1).padStart(2, '0');
  const num = String(index + 1).padStart(3, '0');
  return {
    challanNo: `DC-${num}`,
    dateLabel: `${day} Dec`,
    itemsSummary: index % 3 === 0 ? 'Potato, Tomato, Onion' : index % 3 === 1 ? 'Dairy & Fresh Produce' : 'Kitchen Staples',
    taxableAmount: amount,
    gstRatePct: 5,
  };
});

export const MONTHLY_BILLING_META = {
  businessName: 'Fresh Supply Traders',
  businessGstin: '09DEMOFS1234A1Z5',
  customerName: 'Green Kitchen Services',
  customerGstin: '09DEMOGK9876B1Z2',
  deliverySite: 'Noida Sector 62',
  billingMonth: 'December 2026',
  invoiceNumber: 'INV/26-27/DEC-001',
};

