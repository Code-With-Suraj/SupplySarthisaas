import {
  AuditLog,
  BusinessSettings,
  Category,
  CreditNote,
  CustomerPrice,
  CustomerSite,
  DebitNote,
  Delivery,
  Invoice,
  Issue,
  LedgerEntry,
  Order,
  Payment,
  Plan,
  Product,
  SitePrice,
  Subscription,
  SupplierCustomer,
  Tenant,
  TenantMember,
  UnitCode,
  UserProfile,
} from '@/types/database';
import { round2 } from '@/utils/formatters';

export interface DevAccount {
  id: string;
  email: string;
  password: string;
  full_name: string;
  mobile: string;
  roleLabel: string;
  portal: 'platform' | 'supplier' | 'buyer';
  platformRole?: 'super_admin' | 'support_executive' | 'billing_manager';
  tenantMemberships?: { tenant_id: string; role_code: TenantMember['role_code'] }[];
  buyerOrgId?: string;
  buyerRole?: 'customer_owner' | 'purchase_manager' | 'site_manager' | 'accounts_viewer' | 'order_entry_user';
  allowedSiteIds?: string[];
}

export const DEV_ACCOUNTS: DevAccount[] = [
  {
    id: 'usr-super-admin',
    email: 'admin@surajautomation.in',
    password: 'DevPassword@2026!',
    full_name: 'Suraj Sharma (Super Admin)',
    mobile: '9810000001',
    roleLabel: 'Platform Super Admin',
    portal: 'platform',
    platformRole: 'super_admin',
  },
  {
    id: 'usr-sup1-owner',
    email: 'owner@freshbasket.in',
    password: 'DevPassword@2026!',
    full_name: 'Rajesh Gupta',
    mobile: '9811111111',
    roleLabel: 'Supplier Owner (Fresh Basket Wholesale)',
    portal: 'supplier',
    tenantMemberships: [{ tenant_id: 'ten-fresh-basket', role_code: 'owner' }],
  },
  {
    id: 'usr-sup1-acct',
    email: 'accounts@freshbasket.in',
    password: 'DevPassword@2026!',
    full_name: 'Meena Verma',
    mobile: '9811111112',
    roleLabel: 'Supplier Accountant',
    portal: 'supplier',
    tenantMemberships: [{ tenant_id: 'ten-fresh-basket', role_code: 'accountant' }],
  },
  {
    id: 'usr-sup1-del',
    email: 'delivery@freshbasket.in',
    password: 'DevPassword@2026!',
    full_name: 'Ramesh Yadav',
    mobile: '9811111113',
    roleLabel: 'Delivery Staff',
    portal: 'supplier',
    tenantMemberships: [{ tenant_id: 'ten-fresh-basket', role_code: 'delivery_staff' }],
  },
  {
    id: 'usr-buyer-abc',
    email: 'procurement@abccatering.in',
    password: 'DevPassword@2026!',
    full_name: 'Vikram Malhotra (ABC Corporate Catering)',
    mobile: '9822222221',
    roleLabel: 'Customer Owner (Multi-Supplier)',
    portal: 'buyer',
    buyerOrgId: 'buy-abc-catering',
    buyerRole: 'customer_owner',
  },
  {
    id: 'usr-buyer-site',
    email: 'noida62@abccatering.in',
    password: 'DevPassword@2026!',
    full_name: 'Amit Kumar (Site Manager - Noida 62)',
    mobile: '9822222222',
    roleLabel: 'Customer Site Manager',
    portal: 'buyer',
    buyerOrgId: 'buy-abc-catering',
    buyerRole: 'site_manager',
    allowedSiteIds: ['site-abc-noida62', 'site-abc-s2-noida62'],
  },
];

export const INITIAL_PLANS: Plan[] = [
  {
    id: 'plan-trial',
    code: 'trial',
    name: '14-Day Free Trial',
    description: 'Full access trial for new B2B suppliers',
    monthly_price: 0,
    yearly_price: 0,
    trial_days: 14,
    grace_period_days: 3,
    max_customers: 25,
    max_monthly_orders: 300,
    max_staff_seats: 2,
    is_active: true,
    features: {
      digital_pod: true,
      procurement_stock: false,
      inventory_control: false,
      site_wise_pricing: false,
      tally_export: false,
      cheque_tracking: false,
      advanced_analytics: false,
      audit_logs: false,
    },
  },
  {
    id: 'plan-starter',
    code: 'starter',
    name: 'Starter',
    description: 'For growing wholesalers & local distributors',
    monthly_price: 499,
    yearly_price: 4999,
    trial_days: 14,
    grace_period_days: 3,
    max_customers: 25,
    max_monthly_orders: 300,
    max_staff_seats: 3,
    is_active: true,
    features: {
      digital_pod: true,
      procurement_stock: false,
      inventory_control: false,
      site_wise_pricing: false,
      tally_export: false,
      cheque_tracking: false,
      advanced_analytics: false,
      audit_logs: false,
    },
  },
  {
    id: 'plan-growth',
    code: 'growth',
    name: 'Growth',
    description: 'For multi-site HORECA & FMCG distributors',
    monthly_price: 999,
    yearly_price: 9999,
    trial_days: 14,
    grace_period_days: 5,
    max_customers: 100,
    max_monthly_orders: 1500,
    max_staff_seats: 5,
    is_active: true,
    features: {
      digital_pod: true,
      procurement_stock: true,
      inventory_control: true,
      site_wise_pricing: true,
      tally_export: true,
      cheque_tracking: true,
      advanced_analytics: true,
      audit_logs: true,
    },
  },
  {
    id: 'plan-business',
    code: 'business',
    name: 'Business',
    description: 'For high-volume regional distribution enterprises',
    monthly_price: 1999,
    yearly_price: 19999,
    trial_days: 14,
    grace_period_days: 7,
    max_customers: 500,
    max_monthly_orders: 5000,
    max_staff_seats: 15,
    is_active: true,
    features: {
      digital_pod: true,
      procurement_stock: true,
      inventory_control: true,
      site_wise_pricing: true,
      tally_export: true,
      cheque_tracking: true,
      advanced_analytics: true,
      audit_logs: true,
    },
  },
];

export function createSeedState() {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  const futureTrial = new Date(Date.now() + 12 * 86400000).toISOString();
  const futureYear = new Date(Date.now() + 300 * 86400000).toISOString();

  const profiles: UserProfile[] = DEV_ACCOUNTS.map((a) => ({
    id: a.id,
    full_name: a.full_name,
    email: a.email,
    mobile: a.mobile,
    is_suspended: false,
    preferred_language: 'en',
  }));

  const tenants: Tenant[] = [
    {
      id: 'ten-fresh-basket',
      name: 'Fresh Basket Wholesale',
      slug: 'fresh-basket-wholesale',
      business_type: 'Vegetable & Fruit Supplier',
      owner_name: 'Rajesh Gupta',
      owner_user_id: 'usr-sup1-owner',
      gst_registered: true,
      gstin: '07AABCF1234A1Z5',
      pan: 'AABCF1234A',
      address: 'Plot 42, Azadpur Mandi, New Delhi',
      state: 'Delhi',
      state_code: '07',
      city: 'New Delhi',
      pin_code: '110033',
      email: 'orders@freshbasket.in',
      mobile: '9811111111',
      status: 'active',
      created_at: twoDaysAgo,
    },
    {
      id: 'ten-sharma-grocery',
      name: 'Sharma Grocery Traders',
      slug: 'sharma-grocery-traders',
      business_type: 'Grocery Distributor',
      owner_name: 'Mahesh Sharma',
      owner_user_id: 'usr-sup1-owner',
      gst_registered: true,
      gstin: '09AABCS5678B1Z2',
      address: 'Shop 18, Sector 63 Grain Market, Noida',
      state: 'Uttar Pradesh',
      state_code: '09',
      city: 'Noida',
      pin_code: '201301',
      email: 'sales@sharmagrocery.in',
      mobile: '9811223344',
      status: 'active',
      created_at: twoDaysAgo,
    },
    {
      id: 'ten-national-dairy',
      name: 'National Dairy Products',
      slug: 'national-dairy-products',
      business_type: 'Dairy Supplier',
      owner_name: 'Harpreet Singh',
      owner_user_id: 'usr-sup1-owner',
      gst_registered: true,
      gstin: '06AABCN9012C1Z8',
      address: 'Plot 9, Industrial Area Phase 2, Gurugram',
      state: 'Haryana',
      state_code: '06',
      city: 'Gurugram',
      pin_code: '122002',
      email: 'dispatch@nationaldairy.in',
      mobile: '9811334455',
      status: 'active',
      created_at: twoDaysAgo,
    },
  ];

  const tenantMembers: TenantMember[] = [
    { id: 'tm-1', tenant_id: 'ten-fresh-basket', user_id: 'usr-sup1-owner', full_name: 'Rajesh Gupta', email: 'owner@freshbasket.in', role_code: 'owner', designation: 'Managing Partner', is_active: true },
    { id: 'tm-2', tenant_id: 'ten-fresh-basket', user_id: 'usr-sup1-acct', full_name: 'Meena Verma', email: 'accounts@freshbasket.in', role_code: 'accountant', designation: 'Senior Accountant', is_active: true },
    { id: 'tm-3', tenant_id: 'ten-fresh-basket', user_id: 'usr-sup1-del', full_name: 'Ramesh Yadav', email: 'delivery@freshbasket.in', role_code: 'delivery_staff', designation: 'Route Supervisor', is_active: true },
    { id: 'tm-4', tenant_id: 'ten-sharma-grocery', user_id: 'usr-sup1-owner', full_name: 'Rajesh Gupta', email: 'owner@freshbasket.in', role_code: 'owner', designation: 'Partner', is_active: true },
    { id: 'tm-5', tenant_id: 'ten-national-dairy', user_id: 'usr-sup1-owner', full_name: 'Rajesh Gupta', email: 'owner@freshbasket.in', role_code: 'owner', designation: 'Partner', is_active: true },
  ];

  const businessSettings: BusinessSettings[] = tenants.map((t) => ({
    tenant_id: t.id,
    financial_year_start_month: 4,
    tax_inclusive_pricing: false,
    invoice_prefix: 'INV',
    order_prefix: 'ORD',
    challan_prefix: 'DC',
    receipt_prefix: 'RCP',
    credit_note_prefix: 'CN',
    debit_note_prefix: 'DN',
    starting_doc_number: 1,
    default_payment_terms: 'Net 15 Days',
    default_credit_period_days: 15,
    bank_name: 'HDFC Bank',
    bank_account_no: '50200045891234',
    bank_ifsc: 'HDFC0000123',
    bank_branch: 'Azadpur, New Delhi',
    upi_id: `${t.slug.split('-')[0]}@hdfcbank`,
    invoice_footer: 'Thank you for your business! Subject to Delhi Jurisdiction.',
    terms_and_conditions: '1. Goods once delivered will not be taken back without quality claim within 24 hours.\n2. Interest @18% p.a. will be charged on overdue invoices.',
    order_cutoff_time: '20:00',
    buyer_same_day_edit_window_minutes: 30,
    buyer_future_edit_window_minutes: 120,
    working_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
    tally_config: {
      salesLedger: 'Sales Account - B2B',
      cgstLedger: 'Output CGST',
      sgstLedger: 'Output SGST',
      igstLedger: 'Output IGST',
      bankLedger: 'HDFC Bank Current A/c',
      cashLedger: 'Cash in Hand',
    },
  }));

  const subscriptions: Subscription[] = [
    { id: 'sub-1', tenant_id: 'ten-fresh-basket', plan_code: 'growth', billing_cycle: 'monthly', status: 'active', trial_ends_at: futureTrial, current_period_end: futureYear },
    { id: 'sub-2', tenant_id: 'ten-sharma-grocery', plan_code: 'trial', billing_cycle: 'trial', status: 'trial', trial_ends_at: futureTrial, current_period_end: futureTrial },
    { id: 'sub-3', tenant_id: 'ten-national-dairy', plan_code: 'business', billing_cycle: 'yearly', status: 'active', trial_ends_at: futureTrial, current_period_end: futureYear },
  ];

  const categories: Category[] = [
    { id: 'cat-veg', tenant_id: 'ten-fresh-basket', name: 'Fresh Vegetables', sort_order: 1, is_active: true },
    { id: 'cat-leafy', tenant_id: 'ten-fresh-basket', name: 'Herbs & Leafy', sort_order: 2, is_active: true },
    { id: 'cat-fruit', tenant_id: 'ten-fresh-basket', name: 'Fresh Fruits', sort_order: 3, is_active: true },
    { id: 'cat-staples', tenant_id: 'ten-sharma-grocery', name: 'Grains & Staples', sort_order: 1, is_active: true },
    { id: 'cat-oils', tenant_id: 'ten-sharma-grocery', name: 'Cooking Oils & Spices', sort_order: 2, is_active: true },
    { id: 'cat-dairy', tenant_id: 'ten-national-dairy', name: 'Milk & Dairy', sort_order: 1, is_active: true },
  ];

  const fbVegSpecs: [string, string, UnitCode, number, number, string][] = [
    ['Potato (Agra)', 'VEG-001', 'KG', 30, 0, '0701'],
    ['Tomato (Hybrid)', 'VEG-002', 'KG', 42, 0, '0702'],
    ['Onion (Nasik Red)', 'VEG-003', 'KG', 36, 0, '0703'],
    ['Ginger (Fresh)', 'VEG-004', 'KG', 110, 0, '0910'],
    ['Garlic (Desi)', 'VEG-005', 'KG', 180, 0, '0703'],
    ['Green Chilli', 'VEG-006', 'KG', 75, 0, '0709'],
    ['Coriander Leaves', 'VEG-007', 'KG', 90, 0, '0709'],
    ['Carrot (Red)', 'VEG-008', 'KG', 48, 0, '0706'],
    ['Cabbage', 'VEG-009', 'KG', 28, 0, '0704'],
    ['Cauliflower', 'VEG-010', 'KG', 40, 0, '0704'],
    ['Capsicum (Green)', 'VEG-011', 'KG', 65, 0, '0709'],
    ['Cucumber (Desi)', 'VEG-012', 'KG', 35, 0, '0707'],
    ['Lemon (Kagzi)', 'VEG-013', 'KG', 95, 0, '0805'],
    ['French Beans', 'VEG-014', 'KG', 80, 0, '0708'],
    ['Green Peas', 'VEG-015', 'KG', 70, 0, '0708'],
    ['Bhindi (Okra)', 'VEG-016', 'KG', 55, 0, '0709'],
    ['Brinjal (Bharta)', 'VEG-017', 'KG', 38, 0, '0709'],
    ['Bottle Gourd (Lauki)', 'VEG-018', 'KG', 32, 0, '0709'],
    ['Spinach (Palak)', 'VEG-019', 'KG', 40, 0, '0709'],
    ['Mint Leaves (Pudina)', 'VEG-020', 'KG', 85, 0, '0709'],
    ['Beetroot', 'VEG-021', 'KG', 44, 0, '0706'],
    ['Mushroom (Button)', 'VEG-022', 'PACKET', 45, 0, '0709'],
    ['Sweet Corn', 'VEG-023', 'KG', 60, 5, '0710'],
    ['Banana (Robusta)', 'FRT-001', 'DOZEN', 60, 0, '0803'],
    ['Apple (Himachal)', 'FRT-002', 'KG', 140, 0, '0808'],
    ['Watermelon', 'FRT-003', 'KG', 26, 0, '0807'],
  ];

  const shGrocerySpecs: [string, string, UnitCode, number, number, string][] = [
    ['Basmati Rice (Sella)', 'GRC-001', 'BAG', 2450, 5, '1006'],
    ['Wheat Flour (Chakki Atta)', 'GRC-002', 'BAG', 1150, 0, '1101'],
    ['Sugar (M-30)', 'GRC-003', 'KG', 44, 5, '1701'],
    ['Iodized Salt', 'GRC-004', 'PACKET', 24, 0, '2501'],
    ['Refined Soyabean Oil (15L Tin)', 'GRC-005', 'BOX', 2180, 5, '1507'],
    ['Mustard Oil (Kachi Ghani)', 'GRC-006', 'LTR', 165, 5, '1514'],
    ['Toor Dal (Arhar)', 'GRC-007', 'KG', 148, 0, '0713'],
    ['Chana Dal', 'GRC-008', 'KG', 88, 0, '0713'],
    ['Moong Dal Dhuli', 'GRC-009', 'KG', 118, 0, '0713'],
    ['Kabuli Chana', 'GRC-010', 'KG', 135, 0, '0713'],
    ['Turmeric Powder', 'GRC-011', 'KG', 220, 5, '0910'],
    ['Red Chilli Powder', 'GRC-012', 'KG', 290, 5, '0904'],
    ['Coriander Powder', 'GRC-013', 'KG', 195, 5, '0909'],
    ['Besan (Gram Flour)', 'GRC-014', 'KG', 92, 0, '1106'],
    ['Poha (Thick)', 'GRC-015', 'KG', 54, 0, '1104'],
  ];

  const ndDairySpecs: [string, string, UnitCode, number, number, string][] = [
    ['Full Cream Milk (Crate 12L)', 'DRY-001', 'CRATE', 780, 0, '0401'],
    ['Toned Milk', 'DRY-002', 'LTR', 54, 0, '0401'],
    ['Fresh Malai Paneer', 'DRY-003', 'KG', 360, 5, '0406'],
    ['Fresh Curd (Dahi 5KG Bucket)', 'DRY-004', 'BOX', 410, 5, '0403'],
    ['Table Butter (500g)', 'DRY-005', 'PACKET', 275, 12, '0405'],
    ['Desi Cow Ghee', 'DRY-006', 'LTR', 640, 12, '0405'],
    ['Cooking Cream (1L)', 'DRY-007', 'BOTTLE', 210, 12, '0401'],
    ['Mozzarella Cheese (Diced)', 'DRY-008', 'KG', 480, 12, '0406'],
    ['Khoya / Mawa', 'DRY-009', 'KG', 340, 5, '0402'],
    ['Chaach (Buttermilk 200ml x 20)', 'DRY-010', 'CRATE', 240, 5, '0403'],
  ];

  const products: Product[] = [
    ...fbVegSpecs.map(([name, code, unit, price, gst, hsn], idx) => ({
      id: `prd-fb-${idx + 1}`,
      tenant_id: 'ten-fresh-basket',
      product_code: code,
      sku: `FB-${code}`,
      name,
      category_id: code.startsWith('FRT') ? 'cat-fruit' : idx >= 18 && idx <= 20 ? 'cat-leafy' : 'cat-veg',
      category_name: code.startsWith('FRT') ? 'Fresh Fruits' : idx >= 18 && idx <= 20 ? 'Herbs & Leafy' : 'Fresh Vegetables',
      unit_code: unit,
      hsn_sac_code: hsn,
      gst_rate_pct: gst,
      default_selling_price: price,
      min_order_qty: unit === 'KG' ? 0.5 : 1,
      qty_increment: unit === 'KG' ? 0.5 : 1,
      is_available: true,
      is_archived: false,
      updated_at: today,
    })),
    ...shGrocerySpecs.map(([name, code, unit, price, gst, hsn], idx) => ({
      id: `prd-sh-${idx + 1}`,
      tenant_id: 'ten-sharma-grocery',
      product_code: code,
      sku: `SH-${code}`,
      name,
      category_id: idx >= 4 && idx <= 12 ? 'cat-oils' : 'cat-staples',
      category_name: idx >= 4 && idx <= 12 ? 'Cooking Oils & Spices' : 'Grains & Staples',
      unit_code: unit,
      hsn_sac_code: hsn,
      gst_rate_pct: gst,
      default_selling_price: price,
      min_order_qty: 1,
      qty_increment: 1,
      is_available: true,
      is_archived: false,
      updated_at: today,
    })),
    ...ndDairySpecs.map(([name, code, unit, price, gst, hsn], idx) => ({
      id: `prd-nd-${idx + 1}`,
      tenant_id: 'ten-national-dairy',
      product_code: code,
      sku: `ND-${code}`,
      name,
      category_id: 'cat-dairy',
      category_name: 'Milk & Dairy',
      unit_code: unit,
      hsn_sac_code: hsn,
      gst_rate_pct: gst,
      default_selling_price: price,
      min_order_qty: unit === 'KG' || unit === 'LTR' ? 0.5 : 1,
      qty_increment: unit === 'KG' || unit === 'LTR' ? 0.5 : 1,
      is_available: true,
      is_archived: false,
      updated_at: today,
    })),
  ];

  // 20+ Customers across the 3 tenants
  const customers: SupplierCustomer[] = [
    {
      id: 'cust-fb-abc',
      tenant_id: 'ten-fresh-basket',
      buyer_org_id: 'buy-abc-catering',
      customer_code: 'CUST-001',
      business_name: 'ABC Corporate Catering',
      contact_person: 'Vikram Malhotra',
      mobile: '9822222221',
      email: 'procurement@abccatering.in',
      gstin: '07AABCA1111D1Z9',
      billing_address: 'Tower B, Sector 62, Noida',
      state: 'Uttar Pradesh',
      state_code: '09',
      city: 'Noida',
      pin_code: '201309',
      opening_balance: 10000,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 150000,
      credit_period_days: 15,
      default_discount_pct: 5,
      payment_terms: 'Net 15 Days',
      billing_frequency: 'monthly',
      status: 'active',
      allow_supplier_order_entry: true,
      supplier_order_permission_updated_at: twoDaysAgo,
      created_at: twoDaysAgo,
    },
    {
      id: 'cust-fb-royal',
      tenant_id: 'ten-fresh-basket',
      customer_code: 'CUST-002',
      business_name: 'Royal Restaurant',
      contact_person: 'Sanjay Kapoor',
      mobile: '9822222230',
      email: 'royal@restaurant.in',
      gstin: '07AABCR2222E1Z1',
      billing_address: 'Connaught Place, Block M, New Delhi',
      state: 'Delhi',
      state_code: '07',
      city: 'New Delhi',
      pin_code: '110001',
      opening_balance: 5000,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 100000,
      credit_period_days: 15,
      default_discount_pct: 0,
      payment_terms: 'Net 15 Days',
      billing_frequency: 'daily',
      status: 'active',
      created_at: twoDaysAgo,
    },
    {
      id: 'cust-fb-green',
      tenant_id: 'ten-fresh-basket',
      customer_code: 'CUST-003',
      business_name: 'Green Kitchen Services',
      contact_person: 'Neha Joshi',
      mobile: '9822222231',
      email: 'ops@greenkitchen.in',
      billing_address: 'Okhla Phase 3, New Delhi',
      state: 'Delhi',
      state_code: '07',
      city: 'New Delhi',
      pin_code: '110020',
      opening_balance: 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 80000,
      credit_period_days: 7,
      default_discount_pct: 2,
      payment_terms: 'Net 7 Days',
      billing_frequency: 'monthly',
      status: 'active',
      created_at: twoDaysAgo,
    },
    {
      id: 'cust-fb-sunrise',
      tenant_id: 'ten-fresh-basket',
      customer_code: 'CUST-004',
      business_name: 'Sunrise Hotel',
      contact_person: 'Rohan Mehta',
      mobile: '9822222232',
      email: 'fnb@sunrisehotel.in',
      billing_address: 'DLF Phase 3, Gurugram',
      state: 'Haryana',
      state_code: '06',
      city: 'Gurugram',
      pin_code: '122002',
      opening_balance: 12000,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 200000,
      credit_period_days: 30,
      default_discount_pct: 3,
      payment_terms: 'Net 30 Days',
      billing_frequency: 'monthly',
      status: 'active',
      created_at: twoDaysAgo,
    },
    {
      id: 'cust-fb-metro',
      tenant_id: 'ten-fresh-basket',
      customer_code: 'CUST-005',
      business_name: 'Metro Food Services',
      contact_person: 'Deepak Nair',
      mobile: '9822222233',
      email: 'purchase@metrofoods.in',
      billing_address: 'Sector 18, Noida',
      state: 'Uttar Pradesh',
      state_code: '09',
      city: 'Noida',
      pin_code: '201301',
      opening_balance: 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 120000,
      credit_period_days: 15,
      default_discount_pct: 0,
      payment_terms: 'Net 15 Days',
      billing_frequency: 'monthly',
      status: 'active',
      created_at: twoDaysAgo,
    },
  ];

  // Add 11 more Fresh Basket customers to reach 20+ total customers
  const extraNames = [
    'Spice Route Kitchen', 'Imperial Banquet Hall', 'Cloud9 Meals', 'Urban Tandoor', 'Biryani House',
    'Corporate Bites', 'Saffron Hospitality', 'Taj Express Canteen', 'Lotus Wellness Cafe', 'Kaveri Mess', 'Pearl Catering'
  ];
  extraNames.forEach((name, i) => {
    customers.push({
      id: `cust-fb-extra-${i + 1}`,
      tenant_id: 'ten-fresh-basket',
      customer_code: `CUST-${String(i + 6).padStart(3, '0')}`,
      business_name: name,
      contact_person: `Manager ${i + 6}`,
      mobile: `98222223${String(i).padStart(2, '0')}`,
      email: `contact${i + 6}@example.in`,
      billing_address: `Commercial Complex ${i + 1}, Delhi NCR`,
      state: 'Delhi',
      state_code: '07',
      city: 'New Delhi',
      pin_code: '110001',
      opening_balance: 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 50000,
      credit_period_days: 15,
      default_discount_pct: 0,
      payment_terms: 'Net 15 Days',
      billing_frequency: 'monthly',
      status: 'active',
      created_at: twoDaysAgo,
    });
  });

  // Multi-supplier connections for ABC Corporate Catering (Supplier 2 & Supplier 3)
  customers.push(
    {
      id: 'cust-sh-abc',
      tenant_id: 'ten-sharma-grocery',
      buyer_org_id: 'buy-abc-catering',
      customer_code: 'SH-C001',
      business_name: 'ABC Corporate Catering',
      contact_person: 'Vikram Malhotra',
      mobile: '9822222221',
      email: 'procurement@abccatering.in',
      gstin: '09AABCA1111D1Z9',
      billing_address: 'Tower B, Sector 62, Noida',
      state: 'Uttar Pradesh',
      state_code: '09',
      city: 'Noida',
      pin_code: '201309',
      opening_balance: 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 200000,
      credit_period_days: 15,
      default_discount_pct: 2,
      payment_terms: 'Net 15 Days',
      billing_frequency: 'monthly',
      status: 'active',
      allow_supplier_order_entry: false,
      created_at: twoDaysAgo,
    },
    {
      id: 'cust-sh-royal',
      tenant_id: 'ten-sharma-grocery',
      customer_code: 'SH-C002',
      business_name: 'Royal Restaurant',
      contact_person: 'Sanjay Kapoor',
      mobile: '9822222230',
      email: 'royal@restaurant.in',
      billing_address: 'Connaught Place, New Delhi',
      state: 'Delhi',
      state_code: '07',
      city: 'New Delhi',
      pin_code: '110001',
      opening_balance: 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 75000,
      credit_period_days: 15,
      default_discount_pct: 0,
      payment_terms: 'Net 15 Days',
      billing_frequency: 'monthly',
      status: 'active',
      created_at: twoDaysAgo,
    },
    {
      id: 'cust-nd-abc',
      tenant_id: 'ten-national-dairy',
      buyer_org_id: 'buy-abc-catering',
      customer_code: 'ND-C001',
      business_name: 'ABC Corporate Catering',
      contact_person: 'Vikram Malhotra',
      mobile: '9822222221',
      email: 'procurement@abccatering.in',
      billing_address: 'Tower B, Sector 62, Noida',
      state: 'Uttar Pradesh',
      state_code: '09',
      city: 'Noida',
      pin_code: '201309',
      opening_balance: 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 100000,
      credit_period_days: 7,
      default_discount_pct: 0,
      payment_terms: 'Net 7 Days',
      billing_frequency: 'daily',
      status: 'active',
      allow_supplier_order_entry: false,
      created_at: twoDaysAgo,
    },
    {
      id: 'cust-nd-sunrise',
      tenant_id: 'ten-national-dairy',
      customer_code: 'ND-C002',
      business_name: 'Sunrise Hotel',
      contact_person: 'Rohan Mehta',
      mobile: '9822222232',
      email: 'fnb@sunrisehotel.in',
      billing_address: 'DLF Phase 3, Gurugram',
      state: 'Haryana',
      state_code: '06',
      city: 'Gurugram',
      pin_code: '122002',
      opening_balance: 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 150000,
      credit_period_days: 15,
      default_discount_pct: 0,
      payment_terms: 'Net 15 Days',
      billing_frequency: 'monthly',
      status: 'active',
      created_at: twoDaysAgo,
    }
  );

  // Delivery Sites (including the 4 required ABC Corporate Catering sites)
  const sites: CustomerSite[] = [
    { id: 'site-abc-noida62', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', site_code: 'SITE-N62', site_name: 'Noida Sector 62', address: 'Plot 14, Institutional Area, Sector 62, Noida', state: 'Uttar Pradesh', state_code: '09', city: 'Noida', pin_code: '201309', contact_person: 'Amit Kumar', mobile: '9822222222', delivery_instructions: 'Deliver before 7:00 AM at Kitchen Gate 2', status: 'active' },
    { id: 'site-abc-noida135', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', site_code: 'SITE-N135', site_name: 'Noida Sector 135', address: 'Candor TechSpace, Sector 135, Noida', state: 'Uttar Pradesh', state_code: '09', city: 'Noida', pin_code: '201304', contact_person: 'Suresh Nair', mobile: '9822222223', delivery_instructions: 'Basement Loading Dock B', status: 'active' },
    { id: 'site-abc-ggn', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', site_code: 'SITE-GGN', site_name: 'Gurugram Cyber City', address: 'DLF Cyber Hub, Building 8, Gurugram', state: 'Haryana', state_code: '06', city: 'Gurugram', pin_code: '122002', contact_person: 'Pooja Singh', mobile: '9822222224', delivery_instructions: 'Service Elevator 3', status: 'active' },
    { id: 'site-abc-okhla', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', site_code: 'SITE-OKH', site_name: 'Delhi Okhla', address: 'B-24, Okhla Industrial Area Phase 1, New Delhi', state: 'Delhi', state_code: '07', city: 'New Delhi', pin_code: '110020', contact_person: 'Manoj Tiwari', mobile: '9822222225', delivery_instructions: 'Call 15 mins before arrival', status: 'active' },
    { id: 'site-royal-cp', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-royal', site_code: 'SITE-CP', site_name: 'Connaught Place Kitchen', address: 'M-12, Connaught Place, New Delhi', state: 'Delhi', state_code: '07', city: 'New Delhi', pin_code: '110001', contact_person: 'Sanjay Kapoor', mobile: '9822222230', status: 'active' },
    { id: 'site-green-okhla', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-green', site_code: 'SITE-GK', site_name: 'Okhla Central Kitchen', address: 'C-8, Okhla Phase 3, New Delhi', state: 'Delhi', state_code: '07', city: 'New Delhi', pin_code: '110020', contact_person: 'Neha Joshi', mobile: '9822222231', status: 'active' },
    { id: 'site-sunrise-ggn', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-sunrise', site_code: 'SITE-SR', site_name: 'Sunrise Main Hotel', address: 'DLF Phase 3, Gurugram', state: 'Haryana', state_code: '06', city: 'Gurugram', pin_code: '122002', contact_person: 'Rohan Mehta', mobile: '9822222232', status: 'active' },
    { id: 'site-metro-n18', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-metro', site_code: 'SITE-MT', site_name: 'Noida Sector 18 Hub', address: 'Sector 18, Noida', state: 'Uttar Pradesh', state_code: '09', city: 'Noida', pin_code: '201301', contact_person: 'Deepak Nair', mobile: '9822222233', status: 'active' },
    // Sites for Supplier 2 & Supplier 3
    { id: 'site-abc-s2-noida62', tenant_id: 'ten-sharma-grocery', customer_id: 'cust-sh-abc', site_code: 'SITE-N62', site_name: 'Noida Sector 62', address: 'Plot 14, Sector 62, Noida', state: 'Uttar Pradesh', state_code: '09', city: 'Noida', pin_code: '201309', contact_person: 'Amit Kumar', mobile: '9822222222', status: 'active' },
    { id: 'site-abc-s2-okhla', tenant_id: 'ten-sharma-grocery', customer_id: 'cust-sh-abc', site_code: 'SITE-OKH', site_name: 'Delhi Okhla', address: 'B-24, Okhla Phase 1, New Delhi', state: 'Delhi', state_code: '07', city: 'New Delhi', pin_code: '110020', contact_person: 'Manoj Tiwari', mobile: '9822222225', status: 'active' },
    { id: 'site-abc-s3-noida62', tenant_id: 'ten-national-dairy', customer_id: 'cust-nd-abc', site_code: 'SITE-N62', site_name: 'Noida Sector 62', address: 'Plot 14, Sector 62, Noida', state: 'Uttar Pradesh', state_code: '09', city: 'Noida', pin_code: '201309', contact_person: 'Amit Kumar', mobile: '9822222222', status: 'active' },
  ];

  // Dynamic Pricing: Potato Default ₹30, ABC Customer ₹28, ABC Noida 62 ₹25, ABC Gurugram ₹27
  const customerPrices: CustomerPrice[] = [
    { id: 'cp-1', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', product_id: 'prd-fb-1', rate: 28, effective_from: twoDaysAgo, is_active: true, updated_at: today },
    { id: 'cp-2', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', product_id: 'prd-fb-2', rate: 38, effective_from: twoDaysAgo, is_active: true, updated_at: today },
    { id: 'cp-3', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', product_id: 'prd-fb-3', rate: 34, effective_from: twoDaysAgo, is_active: true, updated_at: today },
  ];

  const sitePrices: SitePrice[] = [
    { id: 'sp-1', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', site_id: 'site-abc-noida62', product_id: 'prd-fb-1', rate: 25, effective_from: twoDaysAgo, is_active: true, updated_at: today },
    { id: 'sp-2', tenant_id: 'ten-fresh-basket', customer_id: 'cust-fb-abc', site_id: 'site-abc-ggn', product_id: 'prd-fb-1', rate: 27, effective_from: twoDaysAgo, is_active: true, updated_at: today },
  ];

  // Generate 200+ realistic Orders, 100+ Deliveries, 50+ Invoices, 30+ Payments
  const orders: Order[] = [];
  const deliveries: Delivery[] = [];
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const ledgerEntries: LedgerEntry[] = [];

  // Opening balance ledger entries
  customers.forEach((c) => {
    if (c.opening_balance > 0) {
      ledgerEntries.push({
        id: `led-open-${c.id}`,
        tenant_id: c.tenant_id,
        customer_id: c.id,
        entry_date: twoDaysAgo,
        doc_type: 'opening_balance',
        doc_number: 'OPEN-BAL',
        particulars: 'Opening Balance B/F',
        debit: c.opening_balance_type === 'debit' ? c.opening_balance : 0,
        credit: c.opening_balance_type === 'credit' ? c.opening_balance : 0,
        created_at: twoDaysAgo,
      });
    }
  });

  const fbCustomers = [
    { c: customers[0], s: sites[0] },
    { c: customers[0], s: sites[1] },
    { c: customers[1], s: sites[4] },
    { c: customers[2], s: sites[5] },
    { c: customers[3], s: sites[6] },
    { c: customers[4], s: sites[7] },
  ];

  for (let i = 1; i <= 205; i++) {
    const pair = fbCustomers[i % fbCustomers.length];
    const p1 = products[i % 10];
    const p2 = products[(i + 3) % 10];
    const q1 = 10 + (i % 5) * 5;
    const q2 = 5 + (i % 4) * 5;
    const r1 = p1.id === 'prd-fb-1' && pair.s.id === 'site-abc-noida62' ? 25 : p1.default_selling_price;
    const r2 = p2.default_selling_price;
    const sub1 = round2(q1 * r1);
    const sub2 = round2(q2 * r2);
    const sub = round2(sub1 + sub2);
    const discPct = pair.c.default_discount_pct;
    const disc1 = round2(sub1 * (discPct / 100));
    const disc2 = round2(sub2 * (discPct / 100));
    const discTotal = round2(disc1 + disc2);
    const taxable = round2(sub - discTotal);

    const status: Order['status'] =
      i <= 110 ? 'delivered' : i <= 145 ? 'accepted' : i <= 185 ? 'pending' : 'partially_delivered';
    const isBilled = i <= 60;
    const orderId = `ord-seed-${i}`;
    const orderNumber = `ORD-2026-27-${String(i).padStart(6, '0')}`;
    const dayOffset = Math.floor((205 - i) / 8);
    const orderDate = new Date(Date.now() - dayOffset * 86400000).toISOString().slice(0, 10);

    const order: Order = {
      id: orderId,
      tenant_id: 'ten-fresh-basket',
      order_number: orderNumber,
      order_date: orderDate,
      delivery_date: i > 145 ? today : orderDate,
      customer_id: pair.c.id,
      site_id: pair.s.id,
      status,
      billing_status: isBilled ? 'billed' : 'unbilled',
      payment_status: i <= 35 ? 'paid' : 'unpaid',
      source: i % 2 === 0 ? 'customer_portal' : 'supplier_admin',
      subtotal_amount: sub,
      discount_pct: discPct,
      discount_amount: discTotal,
      discount_source: discPct > 0 ? 'customer' : 'none',
      taxable_amount: taxable,
      tax_amount: 0,
      total_amount: taxable,
      reserved_credit_amount: isBilled ? 0 : taxable,
      credit_override: false,
      created_at: orderDate,
      created_by: 'usr-buyer-abc',
      items: [
        {
          id: `oi-${i}-1`,
          tenant_id: 'ten-fresh-basket',
          order_id: orderId,
          product_id: p1.id,
          product_name_snapshot: p1.name,
          unit_code: p1.unit_code,
          hsn_sac_code: p1.hsn_sac_code,
          gst_rate_pct: p1.gst_rate_pct,
          ordered_qty: q1,
          delivered_qty: status === 'delivered' ? q1 : status === 'partially_delivered' ? round2(q1 * 0.8) : 0,
          unit_rate: r1,
          rate_source: 'default',
          line_subtotal: sub1,
          line_discount: disc1,
          line_taxable: round2(sub1 - disc1),
          line_tax: 0,
          line_total: round2(sub1 - disc1),
        },
        {
          id: `oi-${i}-2`,
          tenant_id: 'ten-fresh-basket',
          order_id: orderId,
          product_id: p2.id,
          product_name_snapshot: p2.name,
          unit_code: p2.unit_code,
          hsn_sac_code: p2.hsn_sac_code,
          gst_rate_pct: p2.gst_rate_pct,
          ordered_qty: q2,
          delivered_qty: status === 'delivered' ? q2 : 0,
          unit_rate: r2,
          rate_source: 'default',
          line_subtotal: sub2,
          line_discount: disc2,
          line_taxable: round2(sub2 - disc2),
          line_tax: 0,
          line_total: round2(sub2 - disc2),
        },
      ],
    };
    orders.push(order);

    if (i <= 110) {
      const delId = `del-seed-${i}`;
      const challanNum = `DC-2026-27-${String(i).padStart(6, '0')}`;
      const del: Delivery = {
        id: delId,
        tenant_id: 'ten-fresh-basket',
        order_id: orderId,
        order_number: orderNumber,
        customer_id: pair.c.id,
        site_id: pair.s.id,
        delivery_date: orderDate,
        delivered_at: `${orderDate}T07:30:00Z`,
        delivered_by: 'usr-sup1-del',
        receiver_name: pair.s.contact_person,
        billing_status: isBilled ? 'billed' : 'unbilled',
        challan_number: challanNum,
        challan_show_rates: false,
        items: order.items.map((oi) => ({
          id: `di-${i}-${oi.id}`,
          tenant_id: 'ten-fresh-basket',
          delivery_id: delId,
          order_item_id: oi.id,
          product_id: oi.product_id,
          product_name: oi.product_name_snapshot,
          unit_code: oi.unit_code,
          delivered_qty: oi.delivered_qty,
          billed_qty: isBilled ? oi.delivered_qty : 0,
          original_rate: oi.unit_rate,
          billing_rate: oi.unit_rate,
          gst_rate_pct: oi.gst_rate_pct,
        })),
      };
      deliveries.push(del);

      if (i <= 55) {
        const invId = `inv-seed-${i}`;
        const invNum = `INV-2627-${String(i).padStart(6, '0')}`;
        const isPaid = i <= 35;
        const paidAmt = isPaid ? taxable : 0;
        const outAmt = round2(taxable - paidAmt);
        const dueDate = new Date(new Date(orderDate).getTime() + 15 * 86400000).toISOString().slice(0, 10);

        const inv: Invoice = {
          id: invId,
          tenant_id: 'ten-fresh-basket',
          invoice_number: invNum,
          invoice_type: 'tax_invoice',
          billing_mode: 'daily',
          invoice_date: orderDate,
          due_date: dueDate,
          customer_id: pair.c.id,
          site_id: pair.s.id,
          place_of_supply_state: pair.c.state,
          place_of_supply_code: pair.c.state_code,
          is_inter_state: pair.c.state_code !== '07',
          status: isPaid ? 'paid' : dueDate < today ? 'overdue' : 'posted',
          subtotal_amount: sub,
          discount_amount: discTotal,
          taxable_amount: taxable,
          cgst_amount: 0,
          sgst_amount: 0,
          igst_amount: 0,
          round_off: 0,
          grand_total: taxable,
          paid_amount: paidAmt,
          outstanding_amount: outAmt,
          delivery_ids: [delId],
          created_at: orderDate,
          items: order.items.map((oi) => ({
            id: `ii-${i}-${oi.id}`,
            product_id: oi.product_id,
            product_name: oi.product_name_snapshot,
            hsn_sac_code: oi.hsn_sac_code,
            unit_code: oi.unit_code,
            quantity: oi.ordered_qty,
            rate: oi.unit_rate,
            gross_amount: oi.line_subtotal,
            discount_amount: oi.line_discount,
            taxable_amount: oi.line_taxable,
            gst_rate_pct: oi.gst_rate_pct,
            cgst_amount: 0,
            sgst_amount: 0,
            igst_amount: 0,
            line_total: oi.line_total,
            challan_ref: challanNum,
            delivery_date: orderDate,
          })),
        };
        invoices.push(inv);

        ledgerEntries.push({
          id: `led-inv-${i}`,
          tenant_id: 'ten-fresh-basket',
          customer_id: pair.c.id,
          entry_date: orderDate,
          doc_type: 'invoice',
          doc_id: invId,
          doc_number: invNum,
          particulars: `Sales Invoice ${invNum}`,
          debit: taxable,
          credit: 0,
          created_at: orderDate,
        });

        if (isPaid) {
          const rcpNum = `RCP-2026-27-${String(i).padStart(6, '0')}`;
          const payId = `pay-seed-${i}`;
          payments.push({
            id: payId,
            tenant_id: 'ten-fresh-basket',
            receipt_number: rcpNum,
            customer_id: pair.c.id,
            payment_date: orderDate,
            payment_mode: i % 3 === 0 ? 'upi' : 'neft',
            amount: taxable,
            allocated_amount: taxable,
            unallocated_amount: 0,
            reference_number: `UTR${100000 + i}`,
            status: 'posted',
            allocations: [{ invoice_id: invId, invoice_number: invNum, allocated_amount: taxable, is_reversed: false }],
            created_at: orderDate,
          });
          ledgerEntries.push({
            id: `led-pay-${i}`,
            tenant_id: 'ten-fresh-basket',
            customer_id: pair.c.id,
            entry_date: orderDate,
            doc_type: 'payment',
            doc_id: payId,
            doc_number: rcpNum,
            particulars: `Payment Received (${i % 3 === 0 ? 'UPI' : 'NEFT'})`,
            debit: 0,
            credit: taxable,
            created_at: orderDate,
          });
        }
      }
    }
  }

  const creditNotes: CreditNote[] = [
    {
      id: 'cn-seed-1',
      tenant_id: 'ten-fresh-basket',
      credit_note_number: 'CN-2026-27-000001',
      customer_id: 'cust-fb-royal',
      note_date: yesterday,
      reason: 'damaged_goods',
      subtotal_amount: 150,
      tax_amount: 0,
      total_amount: 150,
      status: 'posted',
      remarks: '5 KG damaged tomato adjusted',
      created_at: yesterday,
    },
  ];
  ledgerEntries.push({
    id: 'led-cn-1',
    tenant_id: 'ten-fresh-basket',
    customer_id: 'cust-fb-royal',
    entry_date: yesterday,
    doc_type: 'credit_note',
    doc_id: 'cn-seed-1',
    doc_number: 'CN-2026-27-000001',
    particulars: 'Credit Note (Damaged Goods)',
    debit: 0,
    credit: 150,
    created_at: yesterday,
  });

  const debitNotes: DebitNote[] = [];

  const issues: Issue[] = [
    {
      id: 'iss-seed-1',
      tenant_id: 'ten-fresh-basket',
      issue_number: 'ISS-2026-27-000001',
      customer_id: 'cust-fb-abc',
      order_id: 'ord-seed-1',
      order_number: 'ORD-2026-27-000001',
      category: 'damaged_product',
      status: 'open',
      description: '2 KG Tomatoes crushed in crate during transit.',
      approved_credit_amount: 0,
      evidence_urls: [],
      items: [
        {
          id: 'ii-seed-1',
          product_id: 'prd-fb-2',
          product_name: 'Tomato (Hybrid)',
          claimed_qty: 2,
          approved_qty: 0,
          unit_rate: 38,
          gst_rate_pct: 0,
        },
      ],
      created_at: yesterday,
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: 'aud-1',
      tenant_id: 'ten-fresh-basket',
      actor_name: 'Rajesh Gupta',
      action: 'tenant.activated',
      entity_type: 'subscription',
      metadata: { plan: 'growth' },
      created_at: twoDaysAgo,
    },
  ];

  return {
    profiles,
    tenants,
    tenantMembers,
    businessSettings,
    plans: INITIAL_PLANS,
    subscriptions,
    categories,
    products,
    customers,
    sites,
    customerPrices,
    sitePrices,
    orders,
    deliveries,
    invoices,
    payments,
    ledgerEntries,
    creditNotes,
    debitNotes,
    issues,
    auditLogs,
  };
}

