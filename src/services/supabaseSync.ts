import { supabase } from '@/lib/supabase';
import { compressImageToWebP } from '@/utils/image';
import type {
  AppNotification,
  AuditLog,
  BusinessSettings,
  Category,
  CreditNote,
  CustomerPrice,
  CustomerSite,
  DebitNote,
  Delivery,
  GoodsReceipt,
  InventoryItem,
  Invoice,
  Issue,
  LedgerEntry,
  Order,
  OrderStatus,
  Payment,
  Plan,
  PlanCode,
  PlanFeatureFlags,
  PlanFeatureKey,
  Product,
  PurchaseOrder,
  PurchaseOrderStatus,
  SitePrice,
  StockMovement,
  StockMovementType,
  Subscription,
  SupplierCustomer,
  Tenant,
  TenantMember,
  Vendor,
  VendorCreditNote,
  VendorDebitNote,
  VendorLedgerEntry,
  VendorPayment,
} from '@/types/database';

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

const KNOWN_FEATURE_KEYS: PlanFeatureKey[] = [
  'digital_pod',
  'procurement_stock',
  'inventory_control',
  'site_wise_pricing',
  'tally_export',
  'advanced_analytics',
  'audit_logs',
];

function mapPlanWithFeatures(p: Record<string, unknown>): Plan {
  const rawFeatures = Array.isArray(p.plan_features) ? p.plan_features : [];
  const features: Partial<PlanFeatureFlags> = {};
  for (const row of rawFeatures) {
    if (row && typeof row === 'object') {
      const r = row as { feature_key?: string; is_enabled?: boolean };
      if (r.feature_key && (KNOWN_FEATURE_KEYS as string[]).includes(r.feature_key)) {
        features[r.feature_key as PlanFeatureKey] = Boolean(r.is_enabled);
      }
    }
  }
  return {
    id: String(p.id),
    code: p.code as PlanCode,
    name: String(p.name),
    description: String(p.description ?? ''),
    monthly_price: num(p.monthly_price),
    yearly_price: num(p.yearly_price),
    trial_days: num(p.trial_days, 14),
    grace_period_days: num(p.grace_period_days, 3),
    max_customers: num(p.max_customers, 25),
    max_monthly_orders: num(p.max_monthly_orders, 300),
    max_staff_seats: num(p.max_staff_seats, 1),
    is_active: Boolean(p.is_active ?? true),
    ...(Object.keys(features).length > 0 ? { features } : {}),
  };
}

export interface LiveWorkspaceSnapshot {
  tenants: Tenant[];
  tenantMembers: TenantMember[];
  businessSettings: BusinessSettings[];
  plans: Plan[];
  subscriptions: Subscription[];
  categories: Category[];
  products: Product[];
  customers: SupplierCustomer[];
  sites: CustomerSite[];
  customerPrices: CustomerPrice[];
  sitePrices: SitePrice[];
  orders: Order[];
  deliveries: Delivery[];
  invoices: Invoice[];
  payments: Payment[];
  ledgerEntries: LedgerEntry[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  inventoryItems: InventoryItem[];
  stockMovements: StockMovement[];
  vendorPayments: VendorPayment[];
  vendorCreditNotes: VendorCreditNote[];
  vendorDebitNotes: VendorDebitNote[];
  vendorLedgerEntries: VendorLedgerEntry[];
  creditNotes: CreditNote[];
  debitNotes: DebitNote[];
  issues: Issue[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
}

export async function fetchTenantWorkspaceFromSupabase(tenantId: string): Promise<LiveWorkspaceSnapshot> {
  if (!supabase) throw new Error('Supabase client not configured.');

  const [
    tenantsRes,
    membersRes,
    settingsRes,
    plansRes,
    subsRes,
    catsRes,
    prodsRes,
    custsRes,
    sitesRes,
    custPricesRes,
    sitePricesRes,
    ordersRes,
    orderItemsRes,
    delsRes,
    delItemsRes,
    challansRes,
    invsRes,
    invItemsRes,
    paysRes,
    payAllocsRes,
    ledgerRes,
    cnRes,
    dnRes,
    issuesRes,
    issueItemsRes,
    notifsRes,
    auditsRes,
    vendorsRes,
    poRes,
    poItemsRes,
    grnRes,
    grnItemsRes,
    invStockRes,
    stockMovRes,
    vpRes,
    vcnRes,
    vdnRes,
    vLedRes,
  ] = await Promise.all([
    supabase.from('tenants').select('*').eq('id', tenantId),
    supabase.from('tenant_members').select('*, profiles!tenant_members_user_id_fkey(full_name, email)').eq('tenant_id', tenantId),
    supabase.from('business_settings').select('*').eq('tenant_id', tenantId),
    supabase.from('plans').select('*, plan_features(feature_key, is_enabled)').order('sort_order'),
    supabase.from('subscriptions').select('*, plans(code)').eq('tenant_id', tenantId),
    supabase.from('categories').select('*').eq('tenant_id', tenantId).order('sort_order'),
    supabase.from('products').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('supplier_customers').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('customer_sites').select('*').eq('tenant_id', tenantId),
    supabase.from('customer_prices').select('*').eq('tenant_id', tenantId),
    supabase.from('site_prices').select('*').eq('tenant_id', tenantId),
    supabase.from('orders').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('order_items').select('*').eq('tenant_id', tenantId),
    supabase.from('deliveries').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('delivery_items').select('*').eq('tenant_id', tenantId),
    supabase.from('delivery_challans').select('*').eq('tenant_id', tenantId),
    supabase.from('invoices').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('invoice_items').select('*').eq('tenant_id', tenantId),
    supabase.from('payments').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('payment_allocations').select('*').eq('tenant_id', tenantId),
    supabase.from('ledger_entries').select('*').eq('tenant_id', tenantId).order('entry_date', { ascending: true }),
    supabase.from('credit_notes').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('debit_notes').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('issues').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('issue_items').select('*').eq('tenant_id', tenantId),
    supabase.from('notifications').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('audit_logs').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(50),
    supabase.from('vendors').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('purchase_orders').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('purchase_order_items').select('*').eq('tenant_id', tenantId),
    supabase.from('goods_receipts').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('goods_receipt_items').select('*').eq('tenant_id', tenantId),
    supabase.from('inventory_items').select('*').eq('tenant_id', tenantId),
    supabase.from('stock_movements').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(200),
    supabase.from('vendor_payments').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('vendor_credit_notes').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('vendor_debit_notes').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }),
    supabase.from('vendor_ledger_entries').select('*').eq('tenant_id', tenantId).order('entry_date', { ascending: true }),
  ]);

  const catMap = new Map<string, string>();
  const categories: Category[] = (catsRes.data ?? []).map((c) => {
    catMap.set(c.id, c.name);
    return {
      id: c.id,
      tenant_id: c.tenant_id,
      name: c.name,
      description: c.description ?? undefined,
      sort_order: num(c.sort_order),
      is_active: Boolean(c.is_active),
    };
  });

  const prodImagePaths = (prodsRes.data ?? [])
    .map((p) => p.primary_image_path as string | null)
    .filter((x): x is string => Boolean(x));
  const prodSignedUrls = new Map<string, string>();
  if (prodImagePaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from('product-images')
      .createSignedUrls(prodImagePaths, 3600);
    for (const s of signedList ?? []) {
      if (s.path && s.signedUrl) prodSignedUrls.set(s.path, s.signedUrl);
    }
  }

  const products: Product[] = (prodsRes.data ?? []).map((p) => ({
    id: p.id,
    tenant_id: p.tenant_id,
    product_code: p.product_code,
    sku: p.sku ?? p.product_code,
    name: p.name,
    category_id: p.category_id ?? '',
    category_name: p.category_id ? catMap.get(p.category_id) : undefined,
    description: p.description ?? undefined,
    unit_code: p.unit_code,
    hsn_sac_code: p.hsn_sac_code ?? '',
    gst_rate_pct: num(p.gst_rate_pct),
    default_selling_price: num(p.default_selling_price),
    min_order_qty: num(p.min_order_qty, 1),
    qty_increment: num(p.qty_increment, 1),
    max_order_qty: p.max_order_qty != null ? num(p.max_order_qty) : undefined,
    is_available: Boolean(p.is_available),
    is_archived: Boolean(p.is_archived),
    primary_image_path: (p.primary_image_path as string | null) ?? undefined,
    image_url: p.primary_image_path ? prodSignedUrls.get(p.primary_image_path as string) : undefined,
    updated_at: String(p.updated_at ?? '').slice(0, 10),
  }));

  const prodNameMap = new Map<string, { name: string; unit: Product['unit_code'] }>();
  products.forEach((p) => prodNameMap.set(p.id, { name: p.name, unit: p.unit_code }));

  const orderMap = new Map<string, string>();
  const orderItemsByOrder = new Map<string, Order['items']>();
  for (const oi of orderItemsRes.data ?? []) {
    const arr = orderItemsByOrder.get(oi.order_id) ?? [];
    arr.push({
      id: oi.id,
      tenant_id: oi.tenant_id,
      order_id: oi.order_id,
      product_id: oi.product_id,
      product_name_snapshot: oi.product_name_snapshot,
      unit_code: oi.unit_code,
      hsn_sac_code: oi.hsn_sac_code ?? undefined,
      gst_rate_pct: num(oi.gst_rate_pct),
      ordered_qty: num(oi.ordered_qty),
      delivered_qty: num(oi.delivered_qty),
      dispatched_qty: num(oi.dispatched_qty),
      returned_qty: num(oi.returned_qty),
      wastage_qty: num(oi.wastage_qty),
      unit_rate: num(oi.unit_rate),
      rate_source: oi.rate_source,
      line_subtotal: num(oi.line_subtotal),
      line_discount: num(oi.line_discount),
      line_taxable: num(oi.line_taxable),
      line_tax: num(oi.line_tax),
      line_total: num(oi.line_total),
    });
    orderItemsByOrder.set(oi.order_id, arr);
  }

  const orders: Order[] = (ordersRes.data ?? []).map((o) => {
    orderMap.set(o.id, o.order_number);
    return {
      id: o.id,
      tenant_id: o.tenant_id,
      order_number: o.order_number,
      order_date: o.order_date,
      delivery_date: o.delivery_date,
      customer_id: o.customer_id,
      site_id: o.site_id,
      status: o.status as OrderStatus,
      billing_status: o.billing_status,
      payment_status: o.payment_status,
      source: o.source,
      subtotal_amount: num(o.subtotal_amount),
      discount_pct: num(o.discount_pct),
      discount_amount: num(o.discount_amount),
      discount_source: o.discount_source ?? 'none',
      taxable_amount: num(o.taxable_amount),
      tax_amount: num(o.tax_amount),
      total_amount: num(o.total_amount),
      reserved_credit_amount: num(o.reserved_credit_amount),
      credit_override: Boolean(o.credit_override),
      credit_override_reason: o.credit_override_reason ?? undefined,
      rejection_reason: o.rejection_reason ?? undefined,
      remarks: o.remarks ?? undefined,
      idempotency_key: o.idempotency_key ?? undefined,
      created_at: String(o.created_at ?? '').slice(0, 10),
      created_at_iso: o.created_at ? String(o.created_at) : undefined,
      created_by: o.created_by ?? '',
      items: orderItemsByOrder.get(o.id) ?? [],
    };
  });

  const challanByDelivery = new Map<string, { challan_number: string; show_rates: boolean }>();
  for (const ch of challansRes.data ?? []) {
    challanByDelivery.set(ch.delivery_id, { challan_number: ch.challan_number, show_rates: Boolean(ch.show_rates) });
  }

  const delItemsByDel = new Map<string, Delivery['items']>();
  for (const di of delItemsRes.data ?? []) {
    const arr = delItemsByDel.get(di.delivery_id) ?? [];
    const prod = prodNameMap.get(di.product_id);
    arr.push({
      id: di.id,
      tenant_id: di.tenant_id,
      delivery_id: di.delivery_id,
      order_item_id: di.order_item_id,
      product_id: di.product_id,
      product_name: prod?.name ?? 'Product',
      unit_code: prod?.unit ?? 'KG',
      delivered_qty: num(di.delivered_qty),
      billed_qty: num(di.billed_qty),
      dispatched_qty: num(di.dispatched_qty),
      pending_return_qty: num(di.pending_return_qty),
      returned_qty: num(di.returned_qty),
      wastage_qty: num(di.wastage_qty),
      return_verification_status: (di.return_verification_status as 'none' | 'pending' | 'verified') ?? 'none',
      return_verified_by: di.return_verified_by ?? undefined,
      return_verified_at: di.return_verified_at ?? undefined,
      return_remarks: di.return_remarks ?? undefined,
      original_rate: num(di.original_rate),
      billing_rate: num(di.billing_rate),
      gst_rate_pct: num(di.gst_rate_pct),
    });
    delItemsByDel.set(di.delivery_id, arr);
  }

  const deliveries: Delivery[] = (delsRes.data ?? []).map((d) => {
    const ch = challanByDelivery.get(d.id);
    return {
      id: d.id,
      tenant_id: d.tenant_id,
      order_id: d.order_id,
      order_number: orderMap.get(d.order_id) ?? '—',
      customer_id: d.customer_id,
      site_id: d.site_id,
      delivery_date: d.delivery_date,
      delivered_at: d.delivered_at,
      delivered_by: d.delivered_by ?? '',
      receiver_name: d.receiver_name ?? undefined,
      remarks: d.remarks ?? undefined,
      billing_status: d.billing_status,
      challan_number: ch?.challan_number,
      challan_show_rates: ch?.show_rates ?? false,
      idempotency_key: d.idempotency_key ?? undefined,
      items: delItemsByDel.get(d.id) ?? [],
    };
  });

  const invItemsByInv = new Map<string, Invoice['items']>();
  for (const ii of invItemsRes.data ?? []) {
    const arr = invItemsByInv.get(ii.invoice_id) ?? [];
    arr.push({
      id: ii.id,
      product_id: ii.product_id ?? undefined,
      product_name: ii.product_name,
      hsn_sac_code: ii.hsn_sac_code ?? undefined,
      unit_code: ii.unit_code,
      quantity: num(ii.quantity),
      rate: num(ii.rate),
      gross_amount: num(ii.gross_amount),
      discount_amount: num(ii.discount_amount),
      taxable_amount: num(ii.taxable_amount),
      gst_rate_pct: num(ii.gst_rate_pct),
      cgst_amount: num(ii.cgst_amount),
      sgst_amount: num(ii.sgst_amount),
      igst_amount: num(ii.igst_amount),
      line_total: num(ii.line_total),
      challan_ref: ii.challan_ref ?? undefined,
      delivery_date: ii.delivery_date ?? undefined,
    });
    invItemsByInv.set(ii.invoice_id, arr);
  }

  const invNumMap = new Map<string, string>();
  const invoices: Invoice[] = (invsRes.data ?? []).map((inv) => {
    invNumMap.set(inv.id, inv.invoice_number);
    return {
      id: inv.id,
      tenant_id: inv.tenant_id,
      invoice_number: inv.invoice_number,
      invoice_type: inv.invoice_type,
      billing_mode: inv.billing_mode,
      invoice_date: inv.invoice_date,
      due_date: inv.due_date,
      customer_id: inv.customer_id,
      site_id: inv.site_id ?? undefined,
      place_of_supply_state: inv.place_of_supply_state,
      place_of_supply_code: inv.place_of_supply_code,
      is_inter_state: Boolean(inv.is_inter_state),
      status: inv.status,
      subtotal_amount: num(inv.subtotal_amount),
      discount_amount: num(inv.discount_amount),
      taxable_amount: num(inv.taxable_amount),
      cgst_amount: num(inv.cgst_amount),
      sgst_amount: num(inv.sgst_amount),
      igst_amount: num(inv.igst_amount),
      round_off: num(inv.round_off),
      grand_total: num(inv.grand_total),
      paid_amount: num(inv.paid_amount),
      outstanding_amount: num(inv.outstanding_amount),
      delivery_ids: [],
      remarks: inv.remarks ?? undefined,
      created_at: String(inv.created_at ?? '').slice(0, 10),
      items: invItemsByInv.get(inv.id) ?? [],
    };
  });

  const allocsByPay = new Map<string, Payment['allocations']>();
  for (const al of payAllocsRes.data ?? []) {
    const arr = allocsByPay.get(al.payment_id) ?? [];
    arr.push({
      invoice_id: al.invoice_id,
      invoice_number: invNumMap.get(al.invoice_id) ?? '—',
      allocated_amount: num(al.allocated_amount),
      is_reversed: Boolean(al.is_reversed),
    });
    allocsByPay.set(al.payment_id, arr);
  }

  const payments: Payment[] = (paysRes.data ?? []).map((p) => ({
    id: p.id,
    tenant_id: p.tenant_id,
    receipt_number: p.receipt_number,
    customer_id: p.customer_id,
    payment_date: p.payment_date,
    payment_mode: p.payment_mode,
    amount: num(p.amount),
    allocated_amount: num(p.allocated_amount),
    unallocated_amount: num(p.unallocated_amount),
    reference_number: p.reference_number ?? undefined,
    bank_name: p.bank_name ?? undefined,
    remarks: p.remarks ?? undefined,
    status: p.status,
    idempotency_key: p.idempotency_key ?? undefined,
    reversed_at: p.reversed_at ?? undefined,
    reversal_reason: p.reversal_reason ?? undefined,
    allocations: allocsByPay.get(p.id) ?? [],
    created_at: String(p.created_at ?? '').slice(0, 10),
    cheque_number: p.cheque_number ?? undefined,
    cheque_date: p.cheque_date ?? undefined,
    cheque_branch: p.cheque_branch ?? undefined,
    cheque_ifsc: p.cheque_ifsc ?? undefined,
    drawer_name: p.drawer_name ?? undefined,
    is_pdc: Boolean(p.is_pdc),
    cheque_status: p.cheque_status ?? undefined,
    deposit_bank: p.deposit_bank ?? undefined,
    deposit_date: p.deposit_date ?? undefined,
    clearance_date: p.clearance_date ?? undefined,
    bounce_date: p.bounce_date ?? undefined,
    bounce_reason: p.bounce_reason ?? undefined,
    bounce_charges: p.bounce_charges != null ? num(p.bounce_charges) : undefined,
  }));

  const issueItemsByIssue = new Map<string, Issue['items']>();
  for (const ii of issueItemsRes.data ?? []) {
    const arr = issueItemsByIssue.get(ii.issue_id) ?? [];
    const prodInfo = ii.product_id ? prodNameMap.get(ii.product_id) : undefined;
    arr.push({
      id: ii.id,
      product_id: ii.product_id ?? undefined,
      product_name: ii.description || prodInfo?.name || 'Claim Line Item',
      description: ii.description ?? undefined,
      hsn_sac_code: ii.hsn_sac_code ?? undefined,
      unit_code: ii.unit_code ?? prodInfo?.unit ?? undefined,
      delivery_item_id: ii.delivery_item_id ?? undefined,
      claimed_qty: num(ii.claimed_qty),
      approved_qty: num(ii.approved_qty),
      unit_rate: num(ii.unit_rate),
      gst_rate_pct: num(ii.gst_rate_pct),
      taxable_amount: ii.taxable_amount != null ? num(ii.taxable_amount) : undefined,
      tax_amount: ii.tax_amount != null ? num(ii.tax_amount) : undefined,
      line_total: ii.line_total != null ? num(ii.line_total) : undefined,
    });
    issueItemsByIssue.set(ii.issue_id, arr);
  }

  const issues: Issue[] = (issuesRes.data ?? []).map((iss) => ({
    id: iss.id,
    tenant_id: iss.tenant_id,
    issue_number: iss.issue_number,
    issue_type: iss.issue_type ?? (iss.order_id ? 'order_linked' : 'standalone'),
    customer_id: iss.customer_id,
    order_id: iss.order_id ?? undefined,
    order_number: iss.order_id ? (orderMap.get(iss.order_id) ?? '—') : undefined,
    delivery_id: iss.delivery_id ?? undefined,
    invoice_id: iss.invoice_id ?? undefined,
    reference_invoice_number: iss.reference_invoice_number ?? undefined,
    reference_invoice_date: iss.reference_invoice_date ?? undefined,
    accounting_reason_code: iss.accounting_reason_code ?? undefined,
    is_inter_state: Boolean(iss.is_inter_state),
    place_of_supply_code: iss.place_of_supply_code ?? undefined,
    claimed_subtotal: num(iss.claimed_subtotal),
    claimed_tax_amount: num(iss.claimed_tax_amount),
    claimed_total_amount: num(iss.claimed_total_amount),
    cgst_amount: num(iss.cgst_amount),
    sgst_amount: num(iss.sgst_amount),
    igst_amount: num(iss.igst_amount),
    category: iss.category,
    status: iss.status,
    description: iss.description,
    supplier_remarks: iss.supplier_remarks ?? undefined,
    approved_credit_amount: num(iss.approved_credit_amount),
    credit_note_id: iss.credit_note_id ?? undefined,
    evidence_urls: Array.isArray(iss.evidence_urls) ? iss.evidence_urls : [],
    items: issueItemsByIssue.get(iss.id) ?? [],
    created_at: String(iss.created_at ?? '').slice(0, 10),
  }));

  return {
    tenants: (tenantsRes.data ?? []).map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      business_type: t.business_type,
      business_description: t.business_description ?? undefined,
      owner_name: t.owner_name,
      owner_user_id: t.owner_user_id ?? '',
      gst_registered: Boolean(t.gst_registered),
      gstin: t.gstin ?? '',
      pan: t.pan ?? undefined,
      address: t.address ?? '',
      state: t.state,
      state_code: t.state_code,
      city: t.city ?? '',
      pin_code: t.pin_code ?? '',
      email: t.email ?? '',
      mobile: t.mobile ?? '',
      status: t.status,
      created_at: String(t.created_at ?? '').slice(0, 10),
    })),
    tenantMembers: (membersRes.data ?? []).map((m) => {
      const prof = m.profiles as { full_name?: string; email?: string } | null;
      return {
        id: m.id,
        tenant_id: m.tenant_id,
        user_id: m.user_id,
        full_name: prof?.full_name ?? 'Staff',
        email: prof?.email ?? '',
        role_code: m.role_code,
        designation: m.designation ?? m.role_code,
        is_active: Boolean(m.is_active),
      };
    }),
    businessSettings: (settingsRes.data ?? []).map((b) => ({
      tenant_id: b.tenant_id,
      financial_year_start_month: num(b.financial_year_start_month, 4),
      tax_inclusive_pricing: Boolean(b.tax_inclusive_pricing),
      invoice_prefix: b.invoice_prefix,
      order_prefix: b.order_prefix,
      challan_prefix: b.challan_prefix,
      receipt_prefix: b.receipt_prefix,
      credit_note_prefix: b.credit_note_prefix,
      debit_note_prefix: b.debit_note_prefix,
      starting_doc_number: num(b.starting_doc_number, 1),
      default_payment_terms: b.default_payment_terms,
      default_credit_period_days: num(b.default_credit_period_days, 15),
      bank_name: b.bank_name ?? '',
      bank_account_no: b.bank_account_no ?? '',
      bank_ifsc: b.bank_ifsc ?? '',
      bank_branch: b.bank_branch ?? '',
      upi_id: b.upi_id ?? '',
      invoice_footer: b.invoice_footer ?? '',
      terms_and_conditions: b.terms_and_conditions ?? '',
      registrations: (b.registrations && typeof b.registrations === 'object') ? b.registrations : {},
      document_branding: (b.document_branding && typeof b.document_branding === 'object') ? b.document_branding : {},
      order_cutoff_time: String(b.order_cutoff_time ?? '20:00').slice(0, 5),
      buyer_same_day_edit_window_minutes: num(b.buyer_same_day_edit_window_minutes, 30),
      buyer_future_edit_window_minutes: num(b.buyer_future_edit_window_minutes, 120),
      working_days: Array.isArray(b.working_days) ? b.working_days : ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      tally_config: b.tally_config ?? {
        salesLedger: 'Sales Account',
        cgstLedger: 'Output CGST',
        sgstLedger: 'Output SGST',
        igstLedger: 'Output IGST',
        bankLedger: 'Bank Account',
        cashLedger: 'Cash',
      },
    })),
    plans: (plansRes.data ?? []).map((p) => mapPlanWithFeatures(p as Record<string, unknown>)),
    subscriptions: (subsRes.data ?? []).map((s) => {
      const planObj = s.plans as { code?: PlanCode } | null;
      return {
        id: s.id,
        tenant_id: s.tenant_id,
        plan_code: planObj?.code ?? 'trial',
        billing_cycle: s.billing_cycle,
        status: s.status,
        trial_ends_at: s.trial_ends_at ?? new Date().toISOString(),
        current_period_end: s.current_period_end ?? s.trial_ends_at ?? new Date().toISOString(),
        grace_period_ends_at: s.grace_period_ends_at ?? undefined,
      };
    }),
    categories,
    products,
    customers: (custsRes.data ?? []).map((c) => ({
      id: c.id,
      tenant_id: c.tenant_id,
      buyer_org_id: c.buyer_org_id ?? undefined,
      customer_code: c.customer_code,
      business_name: c.business_name,
      contact_person: c.contact_person ?? '',
      mobile: c.mobile ?? '',
      email: c.email ?? '',
      gstin: c.gstin ?? undefined,
      billing_address: c.billing_address ?? '',
      state: c.state,
      state_code: c.state_code,
      city: c.city ?? '',
      pin_code: c.pin_code ?? '',
      opening_balance: num(c.opening_balance),
      opening_balance_type: c.opening_balance_type,
      credit_limit_enabled: Boolean(c.credit_limit_enabled),
      credit_limit: num(c.credit_limit),
      credit_period_days: num(c.credit_period_days, 15),
      default_discount_pct: num(c.default_discount_pct),
      payment_terms: c.payment_terms ?? 'Net 15 Days',
      billing_frequency: c.billing_frequency,
      status: c.status,
      allow_supplier_order_entry: c.allow_supplier_order_entry !== false,
      supplier_order_permission_updated_at: c.supplier_order_permission_updated_at ?? null,
      supplier_order_permission_updated_by: c.supplier_order_permission_updated_by ?? null,
      orders_paused: Boolean(c.orders_paused),
      orders_paused_reason: c.orders_paused_reason ?? null,
      orders_paused_at: c.orders_paused_at ?? null,
      orders_paused_by: c.orders_paused_by ?? null,
      auto_pause_exempt: Boolean(c.auto_pause_exempt),
      created_at: String(c.created_at ?? '').slice(0, 10),
    })),
    sites: (sitesRes.data ?? []).map((s) => ({
      id: s.id,
      tenant_id: s.tenant_id,
      customer_id: s.customer_id,
      site_code: s.site_code,
      site_name: s.site_name,
      address: s.address,
      state: s.state,
      state_code: s.state_code,
      city: s.city ?? '',
      pin_code: s.pin_code ?? '',
      contact_person: s.contact_person ?? '',
      mobile: s.mobile ?? '',
      email: s.email ?? undefined,
      delivery_instructions: s.delivery_instructions ?? undefined,
      gstin: s.gstin ?? undefined,
      site_discount_pct: s.site_discount_pct != null ? num(s.site_discount_pct) : null,
      status: s.status,
    })),
    customerPrices: (custPricesRes.data ?? []).map((cp) => ({
      id: cp.id,
      tenant_id: cp.tenant_id,
      customer_id: cp.customer_id,
      product_id: cp.product_id,
      rate: num(cp.rate),
      effective_from: cp.effective_from,
      effective_to: cp.effective_to ?? undefined,
      is_active: Boolean(cp.is_active),
      updated_at: String(cp.updated_at ?? '').slice(0, 10),
    })),
    sitePrices: (sitePricesRes.data ?? []).map((sp) => ({
      id: sp.id,
      tenant_id: sp.tenant_id,
      customer_id: sp.customer_id,
      site_id: sp.site_id,
      product_id: sp.product_id,
      rate: num(sp.rate),
      effective_from: sp.effective_from,
      effective_to: sp.effective_to ?? undefined,
      is_active: Boolean(sp.is_active),
      updated_at: String(sp.updated_at ?? '').slice(0, 10),
    })),
    orders,
    deliveries,
    invoices,
    payments,
    ledgerEntries: (ledgerRes.data ?? []).map((le) => ({
      id: le.id,
      tenant_id: le.tenant_id,
      customer_id: le.customer_id,
      entry_date: le.entry_date,
      doc_type: le.doc_type,
      doc_id: le.doc_id ?? undefined,
      doc_number: le.doc_number,
      particulars: le.particulars,
      debit: num(le.debit),
      credit: num(le.credit),
      created_at: le.created_at,
    })),
    creditNotes: (cnRes.data ?? []).map((cn) => ({
      id: cn.id,
      tenant_id: cn.tenant_id,
      credit_note_number: cn.credit_note_number,
      customer_id: cn.customer_id,
      invoice_id: cn.invoice_id ?? undefined,
      issue_id: cn.issue_id ?? undefined,
      note_date: cn.note_date,
      reason: cn.reason,
      original_invoice_number: cn.original_invoice_number ?? undefined,
      original_invoice_date: cn.original_invoice_date ?? undefined,
      accounting_reason_code: cn.accounting_reason_code ?? undefined,
      is_inter_state: Boolean(cn.is_inter_state),
      cgst_amount: cn.cgst_amount != null ? num(cn.cgst_amount) : undefined,
      sgst_amount: cn.sgst_amount != null ? num(cn.sgst_amount) : undefined,
      igst_amount: cn.igst_amount != null ? num(cn.igst_amount) : undefined,
      subtotal_amount: num(cn.subtotal_amount),
      tax_amount: num(cn.tax_amount),
      total_amount: num(cn.total_amount),
      status: cn.status,
      remarks: cn.remarks ?? undefined,
      created_at: String(cn.created_at ?? '').slice(0, 10),
    })),
    debitNotes: (dnRes.data ?? []).map((dn) => ({
      id: dn.id,
      tenant_id: dn.tenant_id,
      debit_note_number: dn.debit_note_number,
      customer_id: dn.customer_id,
      invoice_id: dn.invoice_id ?? undefined,
      note_date: dn.note_date,
      reason: dn.reason,
      subtotal_amount: num(dn.subtotal_amount),
      tax_amount: num(dn.tax_amount),
      total_amount: num(dn.total_amount),
      status: dn.status,
      remarks: dn.remarks ?? undefined,
      created_at: String(dn.created_at ?? '').slice(0, 10),
    })),
    issues,
    vendors: (vendorsRes.data ?? []).map((v) => ({
      id: v.id,
      tenant_id: v.tenant_id,
      vendor_code: v.vendor_code,
      business_name: v.business_name,
      contact_person: v.contact_person ?? '',
      mobile: v.mobile ?? '',
      email: v.email ?? undefined,
      gstin: v.gstin ?? undefined,
      address: v.address ?? '',
      city: v.city ?? '',
      state: v.state ?? 'Delhi',
      state_code: v.state_code ?? '07',
      pin_code: v.pin_code ?? '',
      payment_terms: v.payment_terms ?? 'Net 15 Days',
      credit_period_days: num(v.credit_period_days, 15),
      bank_details: v.bank_details ?? undefined,
      status: (v.status as 'active' | 'inactive') ?? 'active',
      created_at: String(v.created_at ?? '').slice(0, 10),
    })),
    purchaseOrders: (() => {
      const itemsByPo = new Map<string, PurchaseOrder['items']>();
      for (const it of poItemsRes.data ?? []) {
        const arr = itemsByPo.get(it.po_id) ?? [];
        arr.push({
          id: it.id,
          product_id: it.product_id,
          product_name: it.product_name,
          unit_code: it.unit_code,
          hsn_sac_code: it.hsn_sac_code ?? undefined,
          ordered_qty: num(it.ordered_qty),
          received_qty: num(it.received_qty),
          unit_rate: num(it.unit_rate),
          gst_rate_pct: num(it.gst_rate_pct),
          taxable_amount: num(it.taxable_amount),
          cgst_amount: num(it.cgst_amount),
          sgst_amount: num(it.sgst_amount),
          igst_amount: num(it.igst_amount),
          line_total: num(it.line_total),
        });
        itemsByPo.set(it.po_id, arr);
      }
      return (poRes.data ?? []).map((po) => ({
        id: po.id,
        tenant_id: po.tenant_id,
        po_number: po.po_number,
        vendor_id: po.vendor_id,
        po_date: po.po_date,
        expected_date: po.expected_date,
        status: po.status as PurchaseOrderStatus,
        is_inter_state: Boolean(po.is_inter_state),
        subtotal_amount: num(po.subtotal_amount),
        cgst_amount: num(po.cgst_amount),
        sgst_amount: num(po.sgst_amount),
        igst_amount: num(po.igst_amount),
        tax_amount: num(po.tax_amount),
        grand_total: num(po.grand_total),
        remarks: po.remarks ?? undefined,
        items: itemsByPo.get(po.id) ?? [],
        pdf_download_count: num(po.pdf_download_count),
        last_printed_at: po.last_printed_at ?? undefined,
        shared_with_vendor_at: po.shared_with_vendor_at ?? undefined,
        created_at: String(po.created_at ?? '').slice(0, 10),
      }));
    })(),
    goodsReceipts: (() => {
      const itemsByGrn = new Map<string, GoodsReceipt['items']>();
      for (const it of grnItemsRes.data ?? []) {
        const arr = itemsByGrn.get(it.grn_id) ?? [];
        arr.push({
          id: it.id,
          po_item_id: it.po_item_id ?? '',
          product_id: it.product_id,
          product_name: it.product_name,
          unit_code: it.unit_code,
          received_qty: num(it.received_qty),
          unit_rate: num(it.unit_rate),
          batch_number: it.batch_number ?? undefined,
          expiry_date: it.expiry_date ?? undefined,
        });
        itemsByGrn.set(it.grn_id, arr);
      }
      return (grnRes.data ?? []).map((g) => ({
        id: g.id,
        tenant_id: g.tenant_id,
        grn_number: g.grn_number,
        po_id: g.po_id,
        po_number: g.po_number,
        vendor_id: g.vendor_id,
        vendor_bill_number: g.vendor_bill_number ?? undefined,
        received_date: g.received_date,
        warehouse_location: g.warehouse_location ?? 'Main Store',
        remarks: g.remarks ?? undefined,
        total_value: num(g.total_value),
        items: itemsByGrn.get(g.id) ?? [],
        created_at: String(g.created_at ?? '').slice(0, 10),
      }));
    })(),
    inventoryItems: (invStockRes.data ?? []).map((i) => ({
      id: i.id,
      tenant_id: i.tenant_id,
      product_id: i.product_id,
      stock_qty: num(i.on_hand_qty),
      reorder_level: num(i.reorder_level, 10),
      target_level: num(i.target_stock_qty, 100),
      avg_cost: num(i.avg_cost),
      warehouse_location: i.warehouse_bin ?? 'Main Store',
      updated_at: String(i.updated_at ?? ''),
    })),
    stockMovements: (stockMovRes.data ?? []).map((m) => {
      const prod = prodNameMap.get(m.product_id);
      const q = num(m.qty);
      return {
        id: m.id,
        tenant_id: m.tenant_id,
        product_id: m.product_id,
        product_name: prod?.name ?? 'Product',
        unit_code: prod?.unit ?? 'KG',
        movement_type: m.movement_type as StockMovementType,
        qty_in: q > 0 ? q : 0,
        qty_out: q < 0 ? Math.abs(q) : 0,
        balance_after: num(m.balance_after),
        unit_cost: num(m.unit_cost),
        reference_doc: m.reference_number ?? undefined,
        remarks: m.remarks ?? undefined,
        created_by: m.actor_user_id ?? 'System',
        created_at: String(m.created_at ?? ''),
      };
    }),
    vendorPayments: (vpRes.data ?? []).map((vp) => ({
      id: vp.id,
      tenant_id: vp.tenant_id,
      voucher_number: vp.voucher_number,
      vendor_id: vp.vendor_id,
      po_id: vp.po_id ?? undefined,
      payment_date: vp.payment_date,
      payment_mode: vp.payment_mode,
      amount: num(vp.amount),
      reference_number: vp.reference_number ?? undefined,
      bank_name: vp.bank_name ?? undefined,
      remarks: vp.remarks ?? undefined,
      status: vp.status,
      reversed_at: vp.reversed_at ?? undefined,
      reversal_reason: vp.reversal_reason ?? undefined,
      created_at: String(vp.created_at ?? '').slice(0, 10),
    })),
    vendorCreditNotes: (vcnRes.data ?? []).map((cn) => ({
      id: cn.id,
      tenant_id: cn.tenant_id,
      note_number: cn.note_number,
      vendor_id: cn.vendor_id,
      po_id: cn.po_id ?? undefined,
      note_date: cn.note_date,
      reason: cn.reason,
      subtotal_amount: num(cn.subtotal_amount),
      tax_amount: num(cn.tax_amount),
      total_amount: num(cn.total_amount),
      status: cn.status,
      remarks: cn.remarks ?? undefined,
      created_at: String(cn.created_at ?? '').slice(0, 10),
    })),
    vendorDebitNotes: (vdnRes.data ?? []).map((dn) => ({
      id: dn.id,
      tenant_id: dn.tenant_id,
      note_number: dn.note_number,
      vendor_id: dn.vendor_id,
      po_id: dn.po_id ?? undefined,
      note_date: dn.note_date,
      reason: dn.reason,
      subtotal_amount: num(dn.subtotal_amount),
      tax_amount: num(dn.tax_amount),
      total_amount: num(dn.total_amount),
      status: dn.status,
      remarks: dn.remarks ?? undefined,
      created_at: String(dn.created_at ?? '').slice(0, 10),
    })),
    vendorLedgerEntries: (vLedRes.data ?? []).map((l) => ({
      id: l.id,
      tenant_id: l.tenant_id,
      vendor_id: l.vendor_id,
      entry_date: l.entry_date,
      doc_type: l.doc_type,
      doc_id: l.doc_id ?? undefined,
      doc_number: l.doc_number,
      particulars: l.particulars,
      debit: num(l.debit),
      credit: num(l.credit),
      created_at: String(l.created_at ?? ''),
    })),
    notifications: (notifsRes.data ?? []).map((n) => ({
      id: n.id,
      tenant_id: n.tenant_id ?? undefined,
      user_id: n.user_id,
      event_type: n.event_type,
      title: n.title,
      body: n.body,
      link: n.link ?? undefined,
      is_read: Boolean(n.is_read),
      created_at: n.created_at,
    })),
    auditLogs: (auditsRes.data ?? []).map((a) => ({
      id: a.id,
      tenant_id: a.tenant_id ?? undefined,
      actor_name: a.actor_user_id ? String(a.actor_user_id).slice(0, 8) : 'System',
      action: a.action,
      entity_type: a.entity_type,
      entity_id: a.entity_id ?? undefined,
      metadata: a.metadata ?? {},
      created_at: a.created_at,
    })),
  };
}

// Live Write Helpers (called when dataSource === 'supabase')
export async function sbCreateCategory(tenantId: string, name: string, description?: string) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('categories')
    .insert({ tenant_id: tenantId, name: name.trim(), description: description?.trim() || null, is_active: true })
    .select('*')
    .single();
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function sbCreateStaffInvitation(
  tenantId: string,
  email: string,
  roleCode: TenantMember['role_code'],
  mobile?: string,
) {
  if (!supabase) return null;
  const rawToken = `ss_staff_${crypto.randomUUID().replace(/-/g, '')}`;
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  const { data, error } = await supabase
    .from('invitations')
    .insert({
      tenant_id: tenantId,
      invitation_type: 'staff',
      target_role_code: roleCode,
      email: email.trim().toLowerCase(),
      mobile: mobile?.trim() || null,
      token_hash: rawToken,
      status: 'pending',
      expires_at: expiresAt,
    })
    .select('*')
    .single();
  if (error) {
    throw new Error(error.message);
  }
  return { row: data, token: rawToken };
}

export async function sbCreateCustomerInvitation(
  tenantId: string,
  customerId: string,
  token: string,
  email?: string,
  mobile?: string,
) {
  if (!supabase) return null;
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  const { data, error } = await supabase
    .from('invitations')
    .insert({
      tenant_id: tenantId,
      invitation_type: 'customer',
      target_customer_id: customerId,
      email: email?.trim().toLowerCase() || null,
      mobile: mobile?.trim() || null,
      token_hash: token,
      status: 'pending',
      expires_at: expiresAt,
    })
    .select('*')
    .single();
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function sbAcceptInvitation(token: string) {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { data, error } = await supabase.rpc('accept_invitation', { p_token: token.trim() });
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    result: data as {
      ok: boolean;
      type: 'staff' | 'customer';
      tenant_id: string;
      role_code?: string;
      customer_id?: string;
      buyer_org_id?: string;
    },
  };
}

export async function sbUploadProductImage(
  tenantId: string,
  file: File
): Promise<{ path: string; signedUrl: string; sizeBytes: number }> {
  if (!supabase) throw new Error('Supabase not configured.');
  const webpFile = await compressImageToWebP(file, { maxDimension: 1024, quality: 0.78 });
  const path = `${tenantId}/${crypto.randomUUID()}.webp`;
  const { error: uploadErr } = await supabase.storage
    .from('product-images')
    .upload(path, webpFile, {
      upsert: false,
      contentType: 'image/webp',
      cacheControl: '31536000',
    });
  if (uploadErr) {
    throw new Error(uploadErr.message);
  }
  const { data: signed, error: signErr } = await supabase.storage
    .from('product-images')
    .createSignedUrl(path, 3600);
  if (signErr || !signed?.signedUrl) {
    throw new Error(signErr?.message ?? 'Failed to generate image preview URL.');
  }
  return { path, signedUrl: signed.signedUrl, sizeBytes: webpFile.size };
}

export async function sbUpsertProduct(tenantId: string, prod: Omit<Product, 'id' | 'tenant_id' | 'updated_at'> & { id?: string }) {
  if (!supabase) return { error: 'Supabase not configured' };
  const payload = {
    ...(prod.id ? { id: prod.id } : {}),
    tenant_id: tenantId,
    product_code: prod.product_code,
    sku: prod.sku || prod.product_code,
    name: prod.name,
    category_id: prod.category_id || null,
    description: prod.description || null,
    unit_code: prod.unit_code,
    hsn_sac_code: prod.hsn_sac_code || null,
    gst_rate_pct: prod.gst_rate_pct,
    default_selling_price: prod.default_selling_price,
    min_order_qty: prod.min_order_qty,
    qty_increment: prod.qty_increment,
    is_available: prod.is_available,
    is_archived: prod.is_archived,
    ...(prod.primary_image_path !== undefined ? { primary_image_path: prod.primary_image_path || null } : {}),
  };
  const { data, error } = await supabase.from('products').upsert(payload).select().single();
  return { data, error: error?.message };
}

export async function sbToggleProductArchive(tenantId: string, productId: string, archive: boolean) {
  if (!supabase) return;
  await supabase.from('products').update({ is_archived: archive }).eq('tenant_id', tenantId).eq('id', productId);
}

export async function sbDeleteProduct(
  tenantId: string,
  productId: string,
  imagePath?: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured.' };
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('tenant_id', tenantId)
    .eq('id', productId);
  if (error) {
    if (error.code === '23503' || error.message.toLowerCase().includes('foreign key')) {
      return {
        ok: false,
        error: 'This product is linked to existing orders, deliveries, or purchases. Please Archive it instead.',
      };
    }
    return { ok: false, error: error.message };
  }
  if (imagePath) {
    await supabase.storage.from('product-images').remove([imagePath]).catch(() => undefined);
  }
  return { ok: true };
}

export async function sbCreateCustomer(tenantId: string, c: Omit<SupplierCustomer, 'id' | 'tenant_id' | 'created_at'>) {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('create_supplier_customer_with_balance', {
    p_tenant_id: tenantId,
    p_customer_code: c.customer_code,
    p_business_name: c.business_name,
    p_contact_person: c.contact_person,
    p_mobile: c.mobile,
    p_email: c.email,
    p_gstin: c.gstin ?? '',
    p_billing_address: c.billing_address,
    p_state: c.state,
    p_state_code: c.state_code,
    p_city: c.city,
    p_pin_code: c.pin_code,
    p_opening_balance: c.opening_balance,
    p_opening_balance_type: c.opening_balance_type,
    p_credit_limit_enabled: c.credit_limit_enabled,
    p_credit_limit: c.credit_limit,
    p_credit_period_days: c.credit_period_days,
    p_default_discount_pct: c.default_discount_pct,
    p_payment_terms: c.payment_terms,
    p_billing_frequency: c.billing_frequency,
  });
  return { id: data as string | null, error: error?.message };
}

export async function sbUpdateCustomer(
  tenantId: string,
  customerId: string,
  patch: Partial<Omit<SupplierCustomer, 'id' | 'tenant_id' | 'created_at'>>
) {
  if (!supabase) return { error: 'Supabase not configured' };
  const payload: Record<string, unknown> = {};
  if (patch.customer_code !== undefined) payload.customer_code = patch.customer_code;
  if (patch.business_name !== undefined) payload.business_name = patch.business_name;
  if (patch.contact_person !== undefined) payload.contact_person = patch.contact_person;
  if (patch.mobile !== undefined) payload.mobile = patch.mobile;
  if (patch.email !== undefined) payload.email = patch.email;
  if (patch.gstin !== undefined) payload.gstin = patch.gstin || null;
  if (patch.billing_address !== undefined) payload.billing_address = patch.billing_address;
  if (patch.state !== undefined) payload.state = patch.state;
  if (patch.state_code !== undefined) payload.state_code = patch.state_code;
  if (patch.city !== undefined) payload.city = patch.city;
  if (patch.pin_code !== undefined) payload.pin_code = patch.pin_code;
  if (patch.credit_limit_enabled !== undefined) payload.credit_limit_enabled = patch.credit_limit_enabled;
  if (patch.credit_limit !== undefined) payload.credit_limit = patch.credit_limit;
  if (patch.credit_period_days !== undefined) payload.credit_period_days = patch.credit_period_days;
  if (patch.default_discount_pct !== undefined) payload.default_discount_pct = patch.default_discount_pct;
  if (patch.payment_terms !== undefined) payload.payment_terms = patch.payment_terms;
  if (patch.billing_frequency !== undefined) payload.billing_frequency = patch.billing_frequency;
  if (patch.status !== undefined) payload.status = patch.status;
  const { error } = await supabase
    .from('supplier_customers')
    .update(payload)
    .eq('tenant_id', tenantId)
    .eq('id', customerId);
  return { error: error?.message };
}

export async function sbCheckPreRegisteredBuyerEmail(email: string): Promise<{
  eligible: boolean;
  role: 'staff' | 'customer_owner' | 'site_manager' | null;
  account_exists: boolean;
  error?: string;
}> {
  if (!supabase) return { eligible: false, role: null, account_exists: false, error: 'Supabase not configured' };
  const normalized = email.trim().toLowerCase();
  if (!normalized) return { eligible: false, role: null, account_exists: false };
  const { data, error } = await supabase.rpc('check_pre_registered_buyer_email', {
    p_email: normalized,
  });
  if (error) {
    return { eligible: false, role: null, account_exists: false, error: error.message };
  }
  const row = (data ?? {}) as {
    eligible?: boolean;
    role?: 'staff' | 'customer_owner' | 'site_manager' | null;
    account_exists?: boolean;
  };
  return {
    eligible: Boolean(row.eligible),
    role: row.role ?? null,
    account_exists: Boolean(row.account_exists),
  };
}

export async function sbLinkBuyerAccessByEmail(): Promise<{
  ok: boolean;
  linked_customers?: number;
  linked_sites?: number;
  has_buyer_access?: boolean;
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('link_buyer_access_by_email');
  if (error) return { ok: false, error: error.message };
  const row = (data ?? {}) as {
    ok?: boolean;
    linked_customers?: number;
    linked_sites?: number;
    has_buyer_access?: boolean;
  };
  return {
    ok: Boolean(row.ok),
    linked_customers: row.linked_customers ?? 0,
    linked_sites: row.linked_sites ?? 0,
    has_buyer_access: Boolean(row.has_buyer_access),
  };
}

export async function sbCreateVendor(
  tenantId: string,
  v: Omit<Vendor, 'id' | 'tenant_id' | 'created_at'>
): Promise<{ id?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase
    .from('vendors')
    .insert({
      tenant_id: tenantId,
      vendor_code: v.vendor_code,
      business_name: v.business_name,
      contact_person: v.contact_person ?? '',
      mobile: v.mobile ?? '',
      email: v.email?.trim() ? v.email.trim().toLowerCase() : null,
      gstin: v.gstin?.trim() ? v.gstin.trim().toUpperCase() : null,
      address: v.address ?? '',
      city: v.city ?? '',
      state: v.state ?? 'Delhi',
      state_code: v.state_code ?? '07',
      pin_code: v.pin_code ?? '',
      payment_terms: v.payment_terms ?? 'Net 15 Days',
      credit_period_days: v.credit_period_days ?? 15,
      bank_details: v.bank_details ?? null,
      status: v.status ?? 'active',
    })
    .select('id')
    .single();
  return { id: data?.id as string | undefined, error: error?.message };
}

export async function sbUpdateVendor(
  tenantId: string,
  vendorId: string,
  patch: Partial<Omit<Vendor, 'id' | 'tenant_id' | 'created_at'>>
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.vendor_code !== undefined) payload.vendor_code = patch.vendor_code;
  if (patch.business_name !== undefined) payload.business_name = patch.business_name;
  if (patch.contact_person !== undefined) payload.contact_person = patch.contact_person;
  if (patch.mobile !== undefined) payload.mobile = patch.mobile;
  if (patch.email !== undefined) payload.email = patch.email?.trim() ? patch.email.trim().toLowerCase() : null;
  if (patch.gstin !== undefined) payload.gstin = patch.gstin?.trim() ? patch.gstin.trim().toUpperCase() : null;
  if (patch.address !== undefined) payload.address = patch.address;
  if (patch.city !== undefined) payload.city = patch.city;
  if (patch.state !== undefined) payload.state = patch.state;
  if (patch.state_code !== undefined) payload.state_code = patch.state_code;
  if (patch.pin_code !== undefined) payload.pin_code = patch.pin_code;
  if (patch.payment_terms !== undefined) payload.payment_terms = patch.payment_terms;
  if (patch.credit_period_days !== undefined) payload.credit_period_days = patch.credit_period_days;
  if (patch.bank_details !== undefined) payload.bank_details = patch.bank_details ?? null;
  if (patch.status !== undefined) payload.status = patch.status;
  const { error } = await supabase
    .from('vendors')
    .update(payload)
    .eq('tenant_id', tenantId)
    .eq('id', vendorId);
  return { error: error?.message };
}

export async function sbCreatePurchaseOrder(po: PurchaseOrder): Promise<{ id?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data: poRow, error: poErr } = await supabase
    .from('purchase_orders')
    .insert({
      tenant_id: po.tenant_id,
      po_number: po.po_number,
      vendor_id: po.vendor_id,
      po_date: po.po_date,
      expected_date: po.expected_date,
      status: po.status,
      is_inter_state: po.is_inter_state,
      subtotal_amount: po.subtotal_amount,
      cgst_amount: po.cgst_amount,
      sgst_amount: po.sgst_amount,
      igst_amount: po.igst_amount,
      tax_amount: po.tax_amount,
      grand_total: po.grand_total,
      remarks: po.remarks ?? null,
    })
    .select('id')
    .single();
  if (poErr || !poRow) return { error: poErr?.message ?? 'Failed to insert PO' };

  const poId = poRow.id as string;
  if (po.items.length > 0) {
    const { error: itemsErr } = await supabase.from('purchase_order_items').insert(
      po.items.map((it) => ({
        tenant_id: po.tenant_id,
        po_id: poId,
        product_id: it.product_id,
        product_name: it.product_name,
        unit_code: it.unit_code,
        hsn_sac_code: it.hsn_sac_code ?? null,
        ordered_qty: it.ordered_qty,
        received_qty: it.received_qty,
        unit_rate: it.unit_rate,
        gst_rate_pct: it.gst_rate_pct,
        taxable_amount: it.taxable_amount,
        cgst_amount: it.cgst_amount,
        sgst_amount: it.sgst_amount,
        igst_amount: it.igst_amount,
        line_total: it.line_total,
      }))
    );
    if (itemsErr) return { id: poId, error: itemsErr.message };
  }
  return { id: poId };
}

export async function sbUpdatePurchaseOrderStatus(
  tenantId: string,
  poId: string,
  status: PurchaseOrderStatus
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { error } = await supabase
    .from('purchase_orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('tenant_id', tenantId)
    .eq('id', poId);
  return { error: error?.message };
}

export async function sbMarkPOPrinted(tenantId: string, poId: string, currentCount: number) {
  if (!supabase) return;
  await supabase
    .from('purchase_orders')
    .update({
      pdf_download_count: (currentCount || 0) + 1,
      last_printed_at: new Date().toISOString(),
    })
    .eq('tenant_id', tenantId)
    .eq('id', poId);
}

export async function sbMarkPOShared(tenantId: string, poId: string) {
  if (!supabase) return;
  await supabase
    .from('purchase_orders')
    .update({ shared_with_vendor_at: new Date().toISOString() })
    .eq('tenant_id', tenantId)
    .eq('id', poId);
}

export async function sbRecordGoodsReceipt(params: {
  grn: GoodsReceipt;
  poStatus: PurchaseOrderStatus;
  poItemUpdates: { id: string; received_qty: number }[];
  ledgerEntry?: Omit<VendorLedgerEntry, 'id' | 'created_at'>;
}): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { grn } = params;
  const { data: grnRow, error: grnErr } = await supabase
    .from('goods_receipts')
    .insert({
      tenant_id: grn.tenant_id,
      grn_number: grn.grn_number,
      po_id: grn.po_id,
      po_number: grn.po_number,
      vendor_id: grn.vendor_id,
      vendor_bill_number: grn.vendor_bill_number ?? null,
      received_date: grn.received_date,
      warehouse_location: grn.warehouse_location,
      remarks: grn.remarks ?? null,
      total_value: grn.total_value,
    })
    .select('id')
    .single();
  if (grnErr || !grnRow) return { error: grnErr?.message ?? 'Failed to insert GRN' };

  const grnId = grnRow.id as string;
  if (grn.items.length > 0) {
    await supabase.from('goods_receipt_items').insert(
      grn.items.map((it) => ({
        tenant_id: grn.tenant_id,
        grn_id: grnId,
        po_item_id: it.po_item_id || null,
        product_id: it.product_id,
        product_name: it.product_name,
        unit_code: it.unit_code,
        received_qty: it.received_qty,
        unit_rate: it.unit_rate,
        batch_number: it.batch_number ?? null,
        expiry_date: it.expiry_date ?? null,
      }))
    );

    // Update inventory_items & log purchase_inward movement in stock_movements
    for (const it of grn.items) {
      await sbRecordStockAdjustment({
        tenantId: grn.tenant_id,
        productId: it.product_id,
        movementType: 'purchase_inward',
        qty: it.received_qty,
        unitCost: it.unit_rate,
        referenceNumber: grn.grn_number,
        remarks: `GRN ${grn.grn_number} against ${grn.po_number}`,
      });
    }
  }

  for (const upd of params.poItemUpdates) {
    await supabase
      .from('purchase_order_items')
      .update({ received_qty: upd.received_qty })
      .eq('tenant_id', grn.tenant_id)
      .eq('id', upd.id);
  }
  await supabase
    .from('purchase_orders')
    .update({ status: params.poStatus, updated_at: new Date().toISOString() })
    .eq('tenant_id', grn.tenant_id)
    .eq('id', grn.po_id);

  if (params.ledgerEntry) {
    await supabase.from('vendor_ledger_entries').insert({
      tenant_id: params.ledgerEntry.tenant_id,
      vendor_id: params.ledgerEntry.vendor_id,
      entry_date: params.ledgerEntry.entry_date,
      doc_type: params.ledgerEntry.doc_type,
      doc_id: grnId,
      doc_number: params.ledgerEntry.doc_number,
      particulars: params.ledgerEntry.particulars,
      debit: params.ledgerEntry.debit,
      credit: params.ledgerEntry.credit,
    });
  }
  return {};
}

export async function sbUpdateInventoryConfig(
  tenantId: string,
  productId: string,
  patch: { reorder_level?: number; target_level?: number; warehouse_location?: string }
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const payload: Record<string, unknown> = {
    tenant_id: tenantId,
    product_id: productId,
    updated_at: new Date().toISOString(),
  };
  if (patch.reorder_level !== undefined) payload.reorder_level = patch.reorder_level;
  if (patch.target_level !== undefined) payload.target_stock_qty = patch.target_level;
  if (patch.warehouse_location !== undefined) payload.warehouse_bin = patch.warehouse_location;
  const { error } = await supabase
    .from('inventory_items')
    .upsert(payload, { onConflict: 'tenant_id,product_id' });
  return { error: error?.message };
}

export async function sbRecordVendorPayment(
  vp: VendorPayment,
  ledgerEntry?: Omit<VendorLedgerEntry, 'id' | 'created_at'>
): Promise<{ id?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase
    .from('vendor_payments')
    .insert({
      tenant_id: vp.tenant_id,
      voucher_number: vp.voucher_number,
      vendor_id: vp.vendor_id,
      po_id: vp.po_id ?? null,
      payment_date: vp.payment_date,
      payment_mode: vp.payment_mode,
      amount: vp.amount,
      reference_number: vp.reference_number ?? null,
      bank_name: vp.bank_name ?? null,
      remarks: vp.remarks ?? null,
      status: vp.status,
    })
    .select('id')
    .single();
  if (error || !data) return { error: error?.message };
  if (ledgerEntry) {
    await supabase.from('vendor_ledger_entries').insert({
      tenant_id: ledgerEntry.tenant_id,
      vendor_id: ledgerEntry.vendor_id,
      entry_date: ledgerEntry.entry_date,
      doc_type: ledgerEntry.doc_type,
      doc_id: data.id,
      doc_number: ledgerEntry.doc_number,
      particulars: ledgerEntry.particulars,
      debit: ledgerEntry.debit,
      credit: ledgerEntry.credit,
    });
  }
  return { id: data.id as string };
}

export async function sbReverseVendorPayment(
  tenantId: string,
  paymentId: string,
  reason: string,
  reversalEntry?: Omit<VendorLedgerEntry, 'id' | 'created_at'>
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { error } = await supabase
    .from('vendor_payments')
    .update({ status: 'reversed', reversed_at: new Date().toISOString(), reversal_reason: reason })
    .eq('tenant_id', tenantId)
    .eq('id', paymentId);
  if (error) return { error: error.message };
  if (reversalEntry) {
    await supabase.from('vendor_ledger_entries').insert({
      tenant_id: reversalEntry.tenant_id,
      vendor_id: reversalEntry.vendor_id,
      entry_date: reversalEntry.entry_date,
      doc_type: reversalEntry.doc_type,
      doc_id: paymentId,
      doc_number: reversalEntry.doc_number,
      particulars: reversalEntry.particulars,
      debit: reversalEntry.debit,
      credit: reversalEntry.credit,
    });
  }
  return {};
}

export async function sbCreateVendorCreditNote(
  note: VendorCreditNote,
  ledgerEntry?: Omit<VendorLedgerEntry, 'id' | 'created_at'>
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase
    .from('vendor_credit_notes')
    .insert({
      tenant_id: note.tenant_id,
      note_number: note.note_number,
      vendor_id: note.vendor_id,
      po_id: note.po_id ?? null,
      note_date: note.note_date,
      reason: note.reason,
      subtotal_amount: note.subtotal_amount,
      tax_amount: note.tax_amount,
      total_amount: note.total_amount,
      status: note.status,
      remarks: note.remarks ?? null,
    })
    .select('id')
    .single();
  if (error || !data) return { error: error?.message };
  if (ledgerEntry) {
    await supabase.from('vendor_ledger_entries').insert({
      tenant_id: ledgerEntry.tenant_id,
      vendor_id: ledgerEntry.vendor_id,
      entry_date: ledgerEntry.entry_date,
      doc_type: ledgerEntry.doc_type,
      doc_id: data.id,
      doc_number: ledgerEntry.doc_number,
      particulars: ledgerEntry.particulars,
      debit: ledgerEntry.debit,
      credit: ledgerEntry.credit,
    });
  }
  return {};
}

export async function sbCreateVendorDebitNote(
  note: VendorDebitNote,
  ledgerEntry?: Omit<VendorLedgerEntry, 'id' | 'created_at'>
): Promise<{ error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase
    .from('vendor_debit_notes')
    .insert({
      tenant_id: note.tenant_id,
      note_number: note.note_number,
      vendor_id: note.vendor_id,
      po_id: note.po_id ?? null,
      note_date: note.note_date,
      reason: note.reason,
      subtotal_amount: note.subtotal_amount,
      tax_amount: note.tax_amount,
      total_amount: note.total_amount,
      status: note.status,
      remarks: note.remarks ?? null,
    })
    .select('id')
    .single();
  if (error || !data) return { error: error?.message };
  if (ledgerEntry) {
    await supabase.from('vendor_ledger_entries').insert({
      tenant_id: ledgerEntry.tenant_id,
      vendor_id: ledgerEntry.vendor_id,
      entry_date: ledgerEntry.entry_date,
      doc_type: ledgerEntry.doc_type,
      doc_id: data.id,
      doc_number: ledgerEntry.doc_number,
      particulars: ledgerEntry.particulars,
      debit: ledgerEntry.debit,
      credit: ledgerEntry.credit,
    });
  }
  return {};
}

export async function sbCreateSite(tenantId: string, s: Omit<CustomerSite, 'id' | 'tenant_id'>) {
  if (!supabase) return;
  await supabase.from('customer_sites').insert({
    tenant_id: tenantId,
    customer_id: s.customer_id,
    site_code: s.site_code,
    site_name: s.site_name,
    address: s.address,
    state: s.state,
    state_code: s.state_code,
    city: s.city,
    pin_code: s.pin_code,
    contact_person: s.contact_person,
    mobile: s.mobile,
    email: s.email?.trim() ? s.email.trim().toLowerCase() : null,
    delivery_instructions: s.delivery_instructions ?? null,
    site_discount_pct: s.site_discount_pct ?? null,
    status: s.status,
  });
}

export async function sbUpdateSite(
  tenantId: string,
  siteId: string,
  patch: Partial<Omit<CustomerSite, 'id' | 'tenant_id'>>
) {
  if (!supabase) return { error: 'Supabase not configured' };
  const payload: Record<string, unknown> = {};
  if (patch.customer_id !== undefined) payload.customer_id = patch.customer_id;
  if (patch.site_code !== undefined) payload.site_code = patch.site_code;
  if (patch.site_name !== undefined) payload.site_name = patch.site_name;
  if (patch.address !== undefined) payload.address = patch.address;
  if (patch.state !== undefined) payload.state = patch.state;
  if (patch.state_code !== undefined) payload.state_code = patch.state_code;
  if (patch.city !== undefined) payload.city = patch.city;
  if (patch.pin_code !== undefined) payload.pin_code = patch.pin_code;
  if (patch.contact_person !== undefined) payload.contact_person = patch.contact_person;
  if (patch.mobile !== undefined) payload.mobile = patch.mobile;
  if (patch.email !== undefined) payload.email = patch.email?.trim() ? patch.email.trim().toLowerCase() : null;
  if (patch.delivery_instructions !== undefined) payload.delivery_instructions = patch.delivery_instructions ?? null;
  if (patch.site_discount_pct !== undefined) payload.site_discount_pct = patch.site_discount_pct ?? null;
  if (patch.status !== undefined) payload.status = patch.status;
  const { error } = await supabase
    .from('customer_sites')
    .update(payload)
    .eq('tenant_id', tenantId)
    .eq('id', siteId);
  return { error: error?.message };
}

export async function sbUpsertCustomerPrice(tenantId: string, customerId: string, productId: string, rate: number) {
  if (!supabase) return;
  await supabase.from('customer_prices').upsert(
    { tenant_id: tenantId, customer_id: customerId, product_id: productId, rate, is_active: true },
    { onConflict: 'tenant_id,customer_id,product_id' }
  );
}

export async function sbUpsertSitePrice(tenantId: string, customerId: string, siteId: string, productId: string, rate: number) {
  if (!supabase) return;
  await supabase.from('site_prices').upsert(
    { tenant_id: tenantId, customer_id: customerId, site_id: siteId, product_id: productId, rate, is_active: true },
    { onConflict: 'tenant_id,site_id,product_id' }
  );
}

export async function sbSetSupplierOrderPermission(
  tenantId: string,
  customerId: string,
  allow: boolean
): Promise<{ ok: boolean; error?: string; updatedAt?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('set_supplier_order_permission', {
    p_tenant_id: tenantId,
    p_customer_id: customerId,
    p_allow: allow,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; updated_at?: string } | null;
  return { ok: Boolean(res?.ok ?? true), updatedAt: res?.updated_at };
}

export async function sbPlaceOrder(params: {
  tenantId: string; customerId: string; siteId: string; deliveryDate: string;
  items: { product_id: string; quantity: number }[]; remarks?: string; source?: string;
  idempotencyKey?: string; creditOverride?: boolean; creditOverrideReason?: string;
}) {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('place_order', {
    p_tenant_id: params.tenantId,
    p_customer_id: params.customerId,
    p_site_id: params.siteId,
    p_delivery_date: params.deliveryDate,
    p_items: params.items,
    p_remarks: params.remarks ?? null,
    p_source: params.source ?? 'customer_portal',
    p_idempotency_key: params.idempotencyKey ?? null,
    p_credit_override: Boolean(params.creditOverride),
    p_credit_override_reason: params.creditOverrideReason ?? null,
  });
  return { id: data as string | null, error: error?.message };
}

export async function sbBuyerUpdateOrder(params: {
  tenantId: string;
  orderId: string;
  deliveryDate: string;
  items: { product_id: string; quantity: number }[];
  remarks?: string;
}): Promise<{ ok: boolean; error?: string; orderNumber?: string; totalAmount?: number }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('buyer_update_order', {
    p_tenant_id: params.tenantId,
    p_order_id: params.orderId,
    p_delivery_date: params.deliveryDate,
    p_items: params.items,
    p_remarks: params.remarks ?? null,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; order_number?: string; total_amount?: number } | null;
  return {
    ok: Boolean(res?.ok ?? true),
    orderNumber: res?.order_number,
    totalAmount: res?.total_amount != null ? num(res.total_amount) : undefined,
  };
}

export async function sbBuyerDeleteOrder(
  tenantId: string,
  orderId: string
): Promise<{ ok: boolean; error?: string; orderNumber?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('buyer_delete_order', {
    p_tenant_id: tenantId,
    p_order_id: orderId,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; order_number?: string } | null;
  return {
    ok: Boolean(res?.ok ?? true),
    orderNumber: res?.order_number,
  };
}

export async function sbUpdateOrderStatus(tenantId: string, orderId: string, status: OrderStatus, reason?: string) {
  if (!supabase) return;
  const releaseCredit = ['rejected', 'cancelled', 'delivered', 'closed'].includes(status);
  await supabase
    .from('orders')
    .update({
      status,
      updated_at: new Date().toISOString(),
      ...(reason ? { rejection_reason: reason } : {}),
      ...(releaseCredit ? { reserved_credit_amount: 0 } : {}),
    })
    .eq('tenant_id', tenantId)
    .eq('id', orderId);
}

export async function sbApplyOrderItemDecision(params: {
  tenantId: string;
  orderId: string;
  status: OrderStatus;
  subtotalAmount: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
  reservedCreditAmount: number;
  rejectionReason?: string;
}) {
  if (!supabase) return;
  await supabase
    .from('orders')
    .update({
      status: params.status,
      subtotal_amount: params.subtotalAmount,
      discount_amount: params.discountAmount,
      taxable_amount: params.taxableAmount,
      tax_amount: params.taxAmount,
      total_amount: params.totalAmount,
      reserved_credit_amount: params.reservedCreditAmount,
      rejection_reason: params.rejectionReason ?? null,
    })
    .eq('tenant_id', params.tenantId)
    .eq('id', params.orderId);
}

export async function sbRecordWarehouseDispatch(params: {
  tenantId: string;
  orderId: string;
  items: { order_item_id: string; dispatched_qty: number }[];
  remarks?: string;
}): Promise<{ ok: boolean; dispatched_items?: number; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('record_warehouse_dispatch', {
    p_tenant_id: params.tenantId,
    p_order_id: params.orderId,
    p_items: params.items,
    p_remarks: params.remarks ?? null,
  });
  if (error) return { ok: false, error: error.message };
  const row = (data ?? {}) as { ok?: boolean; dispatched_items?: number };
  return { ok: Boolean(row.ok), dispatched_items: row.dispatched_items ?? 0 };
}

export async function sbVerifyDeliveryReturn(params: {
  tenantId: string;
  deliveryItemId: string;
  verifiedReturnQty: number;
  verifiedWastageQty: number;
  remarks?: string;
}): Promise<{ ok: boolean; new_on_hand_qty?: number; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('verify_delivery_return', {
    p_tenant_id: params.tenantId,
    p_delivery_item_id: params.deliveryItemId,
    p_verified_return_qty: params.verifiedReturnQty,
    p_verified_wastage_qty: params.verifiedWastageQty,
    p_remarks: params.remarks ?? null,
  });
  if (error) return { ok: false, error: error.message };
  const row = (data ?? {}) as { ok?: boolean; new_on_hand_qty?: number };
  return { ok: Boolean(row.ok), new_on_hand_qty: row.new_on_hand_qty };
}

export async function sbRecordStockAdjustment(params: {
  tenantId: string;
  productId: string;
  movementType: string;
  qty: number;
  unitCost?: number;
  referenceNumber?: string;
  remarks?: string;
}): Promise<{ ok: boolean; balance_after?: number; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('record_stock_adjustment_rpc', {
    p_tenant_id: params.tenantId,
    p_product_id: params.productId,
    p_movement_type: params.movementType,
    p_qty: params.qty,
    p_unit_cost: params.unitCost ?? 0,
    p_reference_number: params.referenceNumber ?? null,
    p_remarks: params.remarks ?? null,
  });
  if (error) return { ok: false, error: error.message };
  const row = (data ?? {}) as { ok?: boolean; balance_after?: number };
  return { ok: Boolean(row.ok), balance_after: row.balance_after };
}

export async function sbRecordDelivery(params: {
  tenantId: string; orderId: string; items: { order_item_id: string; delivered_qty: number }[];
  deliveryDate: string; receiverName?: string; remarks?: string; generateChallan?: boolean; challanShowRates?: boolean; idempotencyKey?: string;
}) {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('record_delivery', {
    p_tenant_id: params.tenantId,
    p_order_id: params.orderId,
    p_items: params.items,
    p_delivery_date: params.deliveryDate,
    p_receiver_name: params.receiverName ?? null,
    p_remarks: params.remarks ?? null,
    p_generate_challan: params.generateChallan !== false,
    p_challan_show_rates: Boolean(params.challanShowRates),
    p_idempotency_key: params.idempotencyKey ?? null,
  });
  return { id: data as string | null, error: error?.message };
}

export async function sbUpdateDeliveredRate(tenantId: string, deliveryItemId: string, newRate: number, reason: string) {
  if (!supabase) return;
  await supabase.rpc('update_delivered_rate', {
    p_tenant_id: tenantId,
    p_delivery_item_id: deliveryItemId,
    p_new_rate: newRate,
    p_reason: reason,
  });
}

export async function sbGenerateInvoice(params: {
  tenantId: string; customerId: string; deliveryIds: string[]; billingMode: string; invoiceDate: string; siteId?: string; remarks?: string;
}) {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('generate_invoice', {
    p_tenant_id: params.tenantId,
    p_customer_id: params.customerId,
    p_delivery_ids: params.deliveryIds,
    p_billing_mode: params.billingMode,
    p_invoice_date: params.invoiceDate,
    p_site_id: params.siteId ?? null,
    p_remarks: params.remarks ?? null,
  });
  return { id: data as string | null, error: error?.message };
}

export async function sbCreateManualInvoice(params: {
  tenantId: string;
  customerId: string;
  siteId?: string;
  invoiceDate: string;
  discountPct?: number;
  remarks?: string;
  items: Array<{
    productId?: string;
    productName: string;
    hsnSacCode?: string;
    unitCode: string;
    quantity: number;
    rate: number;
    gstRatePct: number;
  }>;
}) {
  if (!supabase) return { error: 'Supabase not configured' };
  const payloadItems = params.items.map((it) => ({
    product_id: it.productId || null,
    product_name: it.productName,
    hsn_sac_code: it.hsnSacCode || null,
    unit_code: it.unitCode,
    quantity: it.quantity,
    rate: it.rate,
    gst_rate_pct: it.gstRatePct,
  }));
  const { data, error } = await supabase.rpc('create_manual_invoice', {
    p_tenant_id: params.tenantId,
    p_customer_id: params.customerId,
    p_items: payloadItems,
    p_invoice_date: params.invoiceDate,
    p_site_id: params.siteId ?? null,
    p_discount_pct: params.discountPct ?? null,
    p_remarks: params.remarks ?? null,
  });
  return { id: data as string | null, error: error?.message };
}

export async function sbRecordPayment(params: {
  tenantId: string; customerId: string; amount: number; paymentMode: string; paymentDate: string;
  referenceNumber?: string; bankName?: string; remarks?: string; allocations?: { invoice_id: string; amount: number }[]; idempotencyKey?: string;
}) {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('record_payment', {
    p_tenant_id: params.tenantId,
    p_customer_id: params.customerId,
    p_amount: params.amount,
    p_payment_mode: params.paymentMode,
    p_payment_date: params.paymentDate,
    p_reference_number: params.referenceNumber ?? null,
    p_bank_name: params.bankName ?? null,
    p_remarks: params.remarks ?? null,
    p_allocations: params.allocations ?? null,
    p_idempotency_key: params.idempotencyKey ?? null,
  });
  return { id: data as string | null, error: error?.message };
}

export async function sbReversePayment(tenantId: string, paymentId: string, reason: string) {
  if (!supabase) return;
  await supabase.rpc('reverse_payment', { p_tenant_id: tenantId, p_payment_id: paymentId, p_reason: reason });
}

export async function sbUpdateChequeMetadata(
  tenantId: string,
  paymentId: string,
  patch: {
    cheque_number?: string;
    cheque_date?: string;
    cheque_branch?: string;
    cheque_ifsc?: string;
    drawer_name?: string;
    is_pdc?: boolean;
    cheque_status?: Payment['cheque_status'];
    deposit_bank?: string;
    deposit_date?: string;
    clearance_date?: string;
    bounce_date?: string;
    bounce_reason?: string;
    bounce_charges?: number;
  }
) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const payload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) payload[k] = v;
  }
  if (Object.keys(payload).length === 0) return { ok: true };
  const { error } = await supabase
    .from('payments')
    .update(payload)
    .eq('tenant_id', tenantId)
    .eq('id', paymentId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function sbCreateCreditNote(tenantId: string, customerId: string, amount: number, reason: string, remarks?: string) {
  if (!supabase) return;
  await supabase.rpc('create_credit_note', { p_tenant_id: tenantId, p_customer_id: customerId, p_amount: amount, p_reason: reason, p_remarks: remarks ?? null });
}

export async function sbCreateDebitNote(tenantId: string, customerId: string, amount: number, reason: string, remarks?: string) {
  if (!supabase) return;
  await supabase.rpc('create_debit_note', { p_tenant_id: tenantId, p_customer_id: customerId, p_amount: amount, p_reason: reason, p_remarks: remarks ?? null });
}

export async function sbApproveComplaint(tenantId: string, issueId: string, approvedItems: { item_id: string; approved_qty: number }[], remarks?: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('approve_complaint_with_credit_note', {
    p_tenant_id: tenantId,
    p_issue_id: issueId,
    p_approved_items: approvedItems.map((a) => ({ issue_item_id: a.item_id, approved_qty: a.approved_qty })),
    p_remarks: remarks ?? null,
  });
  if (error) throw new Error(error.message);
}

export async function sbUpdateTenantProfile(tenantId: string, patch: Partial<Tenant>) {
  if (!supabase) return { error: undefined as string | undefined };
  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name;
  if (patch.business_type !== undefined) payload.business_type = patch.business_type;
  if (patch.business_description !== undefined) payload.business_description = patch.business_description?.trim() || null;
  if (patch.owner_name !== undefined) payload.owner_name = patch.owner_name;
  if (patch.gst_registered !== undefined) payload.gst_registered = patch.gst_registered;
  if (patch.gstin !== undefined) payload.gstin = patch.gstin || null;
  if (patch.pan !== undefined) payload.pan = patch.pan || null;
  if (patch.address !== undefined) payload.address = patch.address;
  if (patch.state !== undefined) payload.state = patch.state;
  if (patch.state_code !== undefined) payload.state_code = patch.state_code;
  if (patch.city !== undefined) payload.city = patch.city;
  if (patch.pin_code !== undefined) payload.pin_code = patch.pin_code;
  if (patch.email !== undefined) payload.email = patch.email;
  if (patch.mobile !== undefined) payload.mobile = patch.mobile;
  if (Object.keys(payload).length === 0) return { error: undefined as string | undefined };
  const { error } = await supabase.from('tenants').update(payload).eq('id', tenantId);
  return { error: error?.message };
}

export async function sbUpdateBusinessSettings(tenantId: string, patch: Partial<BusinessSettings>) {
  if (!supabase) return { error: undefined as string | undefined };
  const { error } = await supabase.from('business_settings').update(patch).eq('tenant_id', tenantId);
  return { error: error?.message };
}

export async function sbMarkNotificationRead(id: string) {
  if (!supabase) return;
  await supabase.from('notifications').update({ is_read: true, read_at: new Date().toISOString() }).eq('id', id);
}

// =========================================================================
// Platform Super Admin Live PostgreSQL Sync & CRUD
// =========================================================================
export async function fetchPlatformWorkspaceFromSupabase(): Promise<Pick<LiveWorkspaceSnapshot, 'tenants' | 'subscriptions' | 'plans' | 'customers' | 'auditLogs'>> {
  if (!supabase) throw new Error('Supabase client not configured.');
  const [tenantsRes, subsRes, plansRes, custsRes, auditsRes] = await Promise.all([
    supabase.from('tenants').select('*').order('created_at', { ascending: false }),
    supabase.from('subscriptions').select('*, plans(code)'),
    supabase.from('plans').select('*, plan_features(feature_key, is_enabled)').order('sort_order'),
    supabase.from('supplier_customers').select('id, tenant_id, customer_code, business_name, status, created_at'),
    supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
  ]);

  return {
    tenants: (tenantsRes.data ?? []).map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      business_type: t.business_type,
      business_description: t.business_description ?? undefined,
      owner_name: t.owner_name,
      owner_user_id: t.owner_user_id ?? '',
      gst_registered: Boolean(t.gst_registered),
      gstin: t.gstin ?? '',
      pan: t.pan ?? undefined,
      address: t.address ?? '',
      state: t.state,
      state_code: t.state_code,
      city: t.city ?? '',
      pin_code: t.pin_code ?? '',
      email: t.email ?? '',
      mobile: t.mobile ?? '',
      status: t.status,
      created_at: String(t.created_at ?? '').slice(0, 10),
    })),
    subscriptions: (subsRes.data ?? []).map((s) => {
      const planObj = s.plans as { code?: PlanCode } | null;
      return {
        id: s.id,
        tenant_id: s.tenant_id,
        plan_code: planObj?.code ?? 'trial',
        billing_cycle: s.billing_cycle,
        status: s.status,
        trial_ends_at: s.trial_ends_at ?? new Date().toISOString(),
        current_period_end: s.current_period_end ?? s.trial_ends_at ?? new Date().toISOString(),
        grace_period_ends_at: s.grace_period_ends_at ?? undefined,
      };
    }),
    plans: (plansRes.data ?? []).map((p) => mapPlanWithFeatures(p as Record<string, unknown>)),
    customers: (custsRes.data ?? []).map((c) => ({
      id: c.id,
      tenant_id: c.tenant_id,
      customer_code: c.customer_code,
      business_name: c.business_name,
      contact_person: '',
      mobile: '',
      email: '',
      billing_address: '',
      state: 'Delhi',
      state_code: '07',
      city: '',
      pin_code: '',
      opening_balance: 0,
      opening_balance_type: 'debit' as const,
      credit_limit_enabled: true,
      credit_limit: 0,
      credit_period_days: 15,
      default_discount_pct: 0,
      payment_terms: 'Net 15 Days',
      billing_frequency: 'monthly' as const,
      status: c.status,
      created_at: String(c.created_at ?? '').slice(0, 10),
    })),
    auditLogs: (auditsRes.data ?? []).map((a) => ({
      id: a.id,
      tenant_id: a.tenant_id ?? undefined,
      actor_name: a.actor_user_id ? String(a.actor_user_id).slice(0, 8) : 'System',
      action: a.action,
      entity_type: a.entity_type,
      entity_id: a.entity_id ?? undefined,
      metadata: a.metadata ?? {},
      created_at: a.created_at,
    })),
  };
}

export async function sbAdminUpdateSubscription(
  tenantId: string,
  status: Subscription['status'],
  planCode?: PlanCode,
  extendDays?: number
) {
  if (!supabase) return;
  let planId: string | undefined;
  if (planCode) {
    const { data: plan } = await supabase.from('plans').select('id').eq('code', planCode).maybeSingle();
    planId = plan?.id as string | undefined;
  }
  const { data: existing } = await supabase.from('subscriptions').select('trial_ends_at').eq('tenant_id', tenantId).maybeSingle();
  const patch: Record<string, unknown> = { status };
  if (planId) patch.plan_id = planId;
  if (extendDays) {
    const base = existing?.trial_ends_at ? new Date(existing.trial_ends_at).getTime() : Date.now();
    const nextEnd = new Date(base + extendDays * 86400000).toISOString();
    patch.trial_ends_at = nextEnd;
    patch.current_period_end = nextEnd;
  }
  await supabase.from('subscriptions').update(patch).eq('tenant_id', tenantId);
}

export async function sbFetchPublicPlans(): Promise<Plan[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('plans')
    .select('*, plan_features(feature_key, is_enabled)')
    .order('sort_order');
  if (error || !data || !data.length) return null;
  return data.map((p) => mapPlanWithFeatures(p as Record<string, unknown>));
}

export async function sbDeleteOrder(
  tenantId: string,
  orderId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  const { data, error } = await supabase.rpc('delete_supplier_order', {
    p_tenant_id: tenantId,
    p_order_id: orderId,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; error?: string } | null;
  if (!res?.ok) return { ok: false, error: res?.error ?? 'Could not delete order.' };
  return { ok: true };
}

export async function sbDeleteChallan(
  tenantId: string,
  deliveryId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  const { data, error } = await supabase.rpc('delete_supplier_challan', {
    p_tenant_id: tenantId,
    p_delivery_id: deliveryId,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; error?: string } | null;
  if (!res?.ok) return { ok: false, error: res?.error ?? 'Could not delete challan.' };
  return { ok: true };
}

export async function sbDeleteInvoice(
  tenantId: string,
  invoiceId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  const { data, error } = await supabase.rpc('delete_supplier_invoice', {
    p_tenant_id: tenantId,
    p_invoice_id: invoiceId,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; error?: string } | null;
  if (!res?.ok) return { ok: false, error: res?.error ?? 'Could not delete invoice.' };
  return { ok: true };
}

export async function sbDeleteNote(
  tenantId: string,
  noteType: 'credit' | 'debit',
  noteId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  const { data, error } = await supabase.rpc('delete_supplier_note', {
    p_tenant_id: tenantId,
    p_note_type: noteType,
    p_note_id: noteId,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; error?: string } | null;
  if (!res?.ok) return { ok: false, error: res?.error ?? 'Could not delete note.' };
  return { ok: true };
}

export async function sbAdminUpdatePlan(
  planCode: PlanCode,
  patch: Partial<Plan>
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name.trim();
  if (patch.description !== undefined) payload.description = patch.description.trim();
  if (patch.monthly_price !== undefined) payload.monthly_price = patch.monthly_price;
  if (patch.yearly_price !== undefined) payload.yearly_price = patch.yearly_price;
  if (patch.trial_days !== undefined) payload.trial_days = patch.trial_days;
  if (patch.grace_period_days !== undefined) payload.grace_period_days = patch.grace_period_days;
  if (patch.max_customers !== undefined) payload.max_customers = patch.max_customers;
  if (patch.max_monthly_orders !== undefined) payload.max_monthly_orders = patch.max_monthly_orders;
  if (patch.max_staff_seats !== undefined) payload.max_staff_seats = patch.max_staff_seats;
  if (patch.is_active !== undefined) payload.is_active = patch.is_active;

  const { error } = await supabase.from('plans').update(payload).eq('code', planCode);
  if (error) return { ok: false, error: error.message };

  if (patch.features) {
    const { data: planRow } = await supabase
      .from('plans')
      .select('id')
      .eq('code', planCode)
      .maybeSingle();
    if (planRow?.id) {
      const featureLabels: Record<PlanFeatureKey, string> = {
        digital_pod: 'Digital Proof of Delivery (POD)',
        procurement_stock: 'Procurement & Stock (Purchases, Vendors & Inventory)',
        inventory_control: 'Inventory & Stock Control',
        site_wise_pricing: 'Site-wise Dynamic Pricing',
        tally_export: 'Tally XML Export',
        cheque_tracking: 'Cheque & PDC Tracking',
        advanced_analytics: 'Advanced Analytics',
        audit_logs: 'Audit Logs',
      };
      const rows = (Object.entries(patch.features) as Array<[PlanFeatureKey, boolean | undefined]>)
        .filter(([, v]) => typeof v === 'boolean')
        .map(([feature_key, is_enabled]) => ({
          plan_id: planRow.id as string,
          feature_key,
          feature_label: featureLabels[feature_key],
          is_enabled: Boolean(is_enabled),
        }));
      if (rows.length > 0) {
        const { error: fErr } = await supabase
          .from('plan_features')
          .upsert(rows, { onConflict: 'plan_id,feature_key' });
        if (fErr) return { ok: false, error: fErr.message };
      }
    }
  }

  return { ok: true };
}

export async function sbUpdateStaffRole(
  tenantId: string,
  memberId: string,
  roleCode: TenantMember['role_code']
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  const { data, error } = await supabase.rpc('update_staff_role', {
    p_tenant_id: tenantId,
    p_member_id: memberId,
    p_role_code: roleCode,
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  const result = data as { ok?: boolean; error?: string } | null;
  if (result && result.ok === false) {
    return { ok: false, error: result.error ?? 'Failed to update staff role.' };
  }
  return { ok: true };
}

export async function sbSubmitComplaint(params: {
  tenantId: string;
  customerId: string;
  orderId?: string;
  issueType?: 'order_linked' | 'standalone';
  invoiceId?: string;
  referenceInvoiceNumber?: string;
  referenceInvoiceDate?: string;
  accountingReasonCode?: Issue['accounting_reason_code'];
  isInterState?: boolean;
  placeOfSupplyCode?: string;
  category: Issue['category'];
  description: string;
  evidenceUrls?: string[];
  items: {
    product_id?: string;
    description?: string;
    hsn_sac_code?: string;
    unit_code?: string;
    claimed_qty: number;
    unit_rate: number;
    gst_rate_pct: number;
  }[];
}) {
  if (!supabase) return { error: 'Supabase not configured' };
  const issueNumber = `ISS-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
  const isInter = Boolean(params.isInterState);
  let claimedSubtotal = 0;
  let claimedTax = 0;
  const computedItems = params.items.map((it) => {
    const taxable = Math.round(it.claimed_qty * it.unit_rate * 100) / 100;
    const tax = Math.round(taxable * (it.gst_rate_pct / 100) * 100) / 100;
    claimedSubtotal = Math.round((claimedSubtotal + taxable) * 100) / 100;
    claimedTax = Math.round((claimedTax + tax) * 100) / 100;
    return {
      ...it,
      taxable_amount: taxable,
      tax_amount: tax,
      line_total: Math.round((taxable + tax) * 100) / 100,
    };
  });
  const claimedTotal = Math.round((claimedSubtotal + claimedTax) * 100) / 100;
  const cgst = isInter ? 0 : Math.round((claimedTax / 2) * 100) / 100;
  const sgst = isInter ? 0 : Math.round((claimedTax - cgst) * 100) / 100;
  const igst = isInter ? claimedTax : 0;

  const { data: iss, error } = await supabase
    .from('issues')
    .insert({
      tenant_id: params.tenantId,
      issue_number: issueNumber,
      issue_type: params.issueType ?? (params.orderId ? 'order_linked' : 'standalone'),
      customer_id: params.customerId,
      order_id: params.orderId || null,
      invoice_id: params.invoiceId || null,
      reference_invoice_number: params.referenceInvoiceNumber || null,
      reference_invoice_date: params.referenceInvoiceDate || null,
      accounting_reason_code: params.accountingReasonCode || null,
      is_inter_state: isInter,
      place_of_supply_code: params.placeOfSupplyCode || null,
      claimed_subtotal: claimedSubtotal,
      claimed_tax_amount: claimedTax,
      claimed_total_amount: claimedTotal,
      cgst_amount: cgst,
      sgst_amount: sgst,
      igst_amount: igst,
      category: params.category,
      status: 'open',
      description: params.description,
      evidence_urls: params.evidenceUrls ?? [],
    })
    .select()
    .single();
  if (error || !iss) return { error: error?.message ?? 'Failed to create complaint' };
  if (computedItems.length > 0) {
    const { error: itemErr } = await supabase.from('issue_items').insert(
      computedItems.map((it) => ({
        tenant_id: params.tenantId,
        issue_id: iss.id,
        product_id: it.product_id || null,
        description: it.description || null,
        hsn_sac_code: it.hsn_sac_code || null,
        unit_code: it.unit_code || null,
        claimed_qty: it.claimed_qty,
        approved_qty: 0,
        unit_rate: it.unit_rate,
        gst_rate_pct: it.gst_rate_pct,
        taxable_amount: it.taxable_amount,
        tax_amount: it.tax_amount,
        line_total: it.line_total,
      }))
    );
    if (itemErr) return { error: itemErr.message };
  }
  return { id: iss.id as string };
}

export async function sbFetchBuyerSupplierAvailability(
  tenantIds: string[]
): Promise<Record<string, boolean>> {
  if (!supabase || tenantIds.length === 0) return {};
  const { data, error } = await supabase.rpc('get_buyer_supplier_availability', {
    p_tenant_ids: tenantIds,
  });
  if (error || !data) return {};
  const map: Record<string, boolean> = {};
  for (const row of data as { tenant_id: string; is_available: boolean }[]) {
    map[row.tenant_id] = Boolean(row.is_available);
  }
  return map;
}

export async function sbRejectComplaint(tenantId: string, issueId: string, remarks: string) {
  if (!supabase) return;
  await supabase.from('issues').update({ status: 'rejected', supplier_remarks: remarks }).eq('tenant_id', tenantId).eq('id', issueId);
}

// =========================================================================
// Buyer (Customer Owner & Site Manager) Multi-Supplier Live PostgreSQL Sync
// =========================================================================
export async function fetchBuyerWorkspaceFromSupabase(buyerOrgId: string) {
  if (!supabase) throw new Error('Supabase client not configured.');
  const { data: rels } = await supabase
    .from('supplier_customers')
    .select('*')
    .eq('buyer_org_id', buyerOrgId);

  const tenantIds = Array.from(new Set((rels ?? []).map((r) => r.tenant_id as string)));
  if (tenantIds.length === 0) {
    return {
      tenants: [] as Tenant[],
      businessSettings: [] as BusinessSettings[],
      categories: [] as Category[],
      products: [] as Product[],
      customers: [] as SupplierCustomer[],
      sites: [] as CustomerSite[],
      customerPrices: [] as CustomerPrice[],
      sitePrices: [] as SitePrice[],
      orders: [] as Order[],
      deliveries: [] as Delivery[],
      invoices: [] as Invoice[],
      creditNotes: [] as CreditNote[],
      debitNotes: [] as DebitNote[],
      ledgerEntries: [] as LedgerEntry[],
      issues: [] as Issue[],
    };
  }

  const [
    tenantsRes,
    settingsRes,
    catsRes,
    prodsRes,
    sitesRes,
    cpRes,
    spRes,
    ordRes,
    oiRes,
    delRes,
    diRes,
    chRes,
    invRes,
    iiRes,
    cnRes,
    dnRes,
    issRes,
    issiRes,
    ledRes,
  ] = await Promise.all([
    supabase.from('tenants').select('*').in('id', tenantIds),
    supabase.rpc('get_buyer_order_policies', { p_tenant_ids: tenantIds }),
    supabase.from('categories').select('*').in('tenant_id', tenantIds),
    supabase.from('products').select('*').in('tenant_id', tenantIds),
    supabase.from('customer_sites').select('*').in('tenant_id', tenantIds),
    supabase.from('customer_prices').select('*').in('tenant_id', tenantIds),
    supabase.from('site_prices').select('*').in('tenant_id', tenantIds),
    supabase.from('orders').select('*').in('tenant_id', tenantIds).order('created_at', { ascending: false }),
    supabase.from('order_items').select('*').in('tenant_id', tenantIds),
    supabase.from('deliveries').select('*').in('tenant_id', tenantIds).order('created_at', { ascending: false }),
    supabase.from('delivery_items').select('*').in('tenant_id', tenantIds),
    supabase.from('delivery_challans').select('*').in('tenant_id', tenantIds),
    supabase.from('invoices').select('*').in('tenant_id', tenantIds).order('created_at', { ascending: false }),
    supabase.from('invoice_items').select('*').in('tenant_id', tenantIds),
    supabase.from('credit_notes').select('*').in('tenant_id', tenantIds).order('created_at', { ascending: false }),
    supabase.from('debit_notes').select('*').in('tenant_id', tenantIds).order('created_at', { ascending: false }),
    supabase.from('issues').select('*').in('tenant_id', tenantIds).order('created_at', { ascending: false }),
    supabase.from('issue_items').select('*').in('tenant_id', tenantIds),
    supabase.from('ledger_entries').select('*').in('tenant_id', tenantIds).order('entry_date', { ascending: true }),
  ]);

  const prodNameMap = new Map<string, { name: string; unit: Product['unit_code'] }>();
  for (const p of prodsRes.data ?? []) {
    prodNameMap.set(p.id, { name: p.name, unit: p.unit_code });
  }

  const catNameMap = new Map<string, string>();
  for (const c of catsRes.data ?? []) {
    catNameMap.set(c.id, c.name);
  }

  const prodImagePaths = (prodsRes.data ?? [])
    .map((p) => p.primary_image_path as string | null)
    .filter((x): x is string => Boolean(x));
  const prodSignedUrls = new Map<string, string>();
  if (prodImagePaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from('product-images')
      .createSignedUrls(prodImagePaths, 3600);
    for (const s of signedList ?? []) {
      if (s.path && s.signedUrl) prodSignedUrls.set(s.path, s.signedUrl);
    }
  }

  const orderNumMap = new Map<string, string>();
  for (const o of ordRes.data ?? []) {
    orderNumMap.set(o.id, o.order_number);
  }

  const challanByDelivery = new Map<string, { challan_number: string; show_rates: boolean }>();
  for (const ch of chRes.data ?? []) {
    challanByDelivery.set(ch.delivery_id, {
      challan_number: ch.challan_number,
      show_rates: Boolean(ch.show_rates),
    });
  }

  const delItemsByDel = new Map<string, Delivery['items']>();
  for (const di of diRes.data ?? []) {
    const arr = delItemsByDel.get(di.delivery_id) ?? [];
    const prod = prodNameMap.get(di.product_id);
    arr.push({
      id: di.id,
      tenant_id: di.tenant_id,
      delivery_id: di.delivery_id,
      order_item_id: di.order_item_id,
      product_id: di.product_id,
      product_name: prod?.name ?? 'Product',
      unit_code: prod?.unit ?? 'KG',
      delivered_qty: num(di.delivered_qty),
      billed_qty: num(di.billed_qty),
      dispatched_qty: num(di.dispatched_qty),
      pending_return_qty: num(di.pending_return_qty),
      returned_qty: num(di.returned_qty),
      wastage_qty: num(di.wastage_qty),
      return_verification_status: (di.return_verification_status as 'none' | 'pending' | 'verified') ?? 'none',
      return_verified_by: di.return_verified_by ?? undefined,
      return_verified_at: di.return_verified_at ?? undefined,
      return_remarks: di.return_remarks ?? undefined,
      original_rate: num(di.original_rate),
      billing_rate: num(di.billing_rate),
      gst_rate_pct: num(di.gst_rate_pct),
    });
    delItemsByDel.set(di.delivery_id, arr);
  }

  const invItemsByInv = new Map<string, Invoice['items']>();
  for (const ii of iiRes.data ?? []) {
    const arr = invItemsByInv.get(ii.invoice_id) ?? [];
    arr.push({
      id: ii.id,
      product_id: ii.product_id ?? undefined,
      product_name: ii.product_name,
      hsn_sac_code: ii.hsn_sac_code ?? undefined,
      unit_code: ii.unit_code,
      quantity: num(ii.quantity),
      rate: num(ii.rate),
      gross_amount: num(ii.gross_amount),
      discount_amount: num(ii.discount_amount),
      taxable_amount: num(ii.taxable_amount),
      gst_rate_pct: num(ii.gst_rate_pct),
      cgst_amount: num(ii.cgst_amount),
      sgst_amount: num(ii.sgst_amount),
      igst_amount: num(ii.igst_amount),
      line_total: num(ii.line_total),
      challan_ref: ii.challan_ref ?? undefined,
      delivery_date: ii.delivery_date ?? undefined,
    });
    invItemsByInv.set(ii.invoice_id, arr);
  }

  const oiByOrder = new Map<string, Order['items']>();
  for (const oi of oiRes.data ?? []) {
    const arr = oiByOrder.get(oi.order_id) ?? [];
    arr.push({
      id: oi.id,
      tenant_id: oi.tenant_id,
      order_id: oi.order_id,
      product_id: oi.product_id,
      product_name_snapshot: oi.product_name_snapshot,
      unit_code: oi.unit_code,
      hsn_sac_code: oi.hsn_sac_code ?? undefined,
      gst_rate_pct: num(oi.gst_rate_pct),
      ordered_qty: num(oi.ordered_qty),
      delivered_qty: num(oi.delivered_qty),
      dispatched_qty: num(oi.dispatched_qty),
      returned_qty: num(oi.returned_qty),
      wastage_qty: num(oi.wastage_qty),
      unit_rate: num(oi.unit_rate),
      rate_source: oi.rate_source,
      line_subtotal: num(oi.line_subtotal),
      line_discount: num(oi.line_discount),
      line_taxable: num(oi.line_taxable),
      line_tax: num(oi.line_tax),
      line_total: num(oi.line_total),
    });
    oiByOrder.set(oi.order_id, arr);
  }

  return {
    tenants: (tenantsRes.data ?? []).map((t) => ({
      id: t.id, name: t.name, slug: t.slug, business_type: t.business_type, owner_name: t.owner_name,
      owner_user_id: t.owner_user_id ?? '', gst_registered: Boolean(t.gst_registered), gstin: t.gstin ?? '',
      address: t.address ?? '', state: t.state, state_code: t.state_code, city: t.city ?? '',
      pin_code: t.pin_code ?? '', email: t.email ?? '', mobile: t.mobile ?? '', status: t.status,
      created_at: String(t.created_at ?? '').slice(0, 10),
    })),
    businessSettings: ((settingsRes.data ?? []) as Array<Record<string, unknown>>).map((b) => ({
      tenant_id: String(b.tenant_id),
      financial_year_start_month: 4,
      tax_inclusive_pricing: Boolean(b.tax_inclusive_pricing),
      invoice_prefix: 'INV',
      order_prefix: 'ORD',
      challan_prefix: 'DC',
      receipt_prefix: 'RCP',
      credit_note_prefix: 'CN',
      debit_note_prefix: 'DN',
      starting_doc_number: 1,
      default_payment_terms: 'Net 15 Days',
      default_credit_period_days: 15,
      bank_name: '',
      bank_account_no: '',
      bank_ifsc: '',
      bank_branch: '',
      upi_id: '',
      invoice_footer: '',
      terms_and_conditions: '',
      registrations: {},
      order_cutoff_time: String(b.order_cutoff_time ?? '20:00').slice(0, 5),
      buyer_same_day_edit_window_minutes: num(b.buyer_same_day_edit_window_minutes, 30),
      buyer_future_edit_window_minutes: num(b.buyer_future_edit_window_minutes, 120),
      working_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      tally_config: { salesLedger: 'Sales Account', cgstLedger: 'Output CGST', sgstLedger: 'Output SGST', igstLedger: 'Output IGST', bankLedger: 'Bank Account', cashLedger: 'Cash' },
    })),
    categories: (catsRes.data ?? []).map((c) => ({
      id: c.id, tenant_id: c.tenant_id, name: c.name, description: c.description ?? undefined,
      sort_order: num(c.sort_order), is_active: Boolean(c.is_active),
    })),
    products: (prodsRes.data ?? []).map((p) => ({
      id: p.id,
      tenant_id: p.tenant_id,
      product_code: p.product_code,
      sku: p.sku ?? p.product_code,
      name: p.name,
      category_id: p.category_id ?? '',
      category_name: p.category_id ? catNameMap.get(p.category_id) : undefined,
      description: p.description ?? undefined,
      unit_code: p.unit_code,
      hsn_sac_code: p.hsn_sac_code ?? '',
      gst_rate_pct: num(p.gst_rate_pct),
      default_selling_price: num(p.default_selling_price),
      min_order_qty: num(p.min_order_qty, 1),
      qty_increment: num(p.qty_increment, 1),
      max_order_qty: p.max_order_qty != null ? num(p.max_order_qty) : undefined,
      is_available: Boolean(p.is_available),
      is_archived: Boolean(p.is_archived),
      primary_image_path: (p.primary_image_path as string | null) ?? undefined,
      image_url: p.primary_image_path ? prodSignedUrls.get(p.primary_image_path as string) : undefined,
      updated_at: String(p.updated_at ?? '').slice(0, 10),
    })),
    customers: (rels ?? []).map((c) => ({
      id: c.id, tenant_id: c.tenant_id, buyer_org_id: c.buyer_org_id ?? undefined,
      customer_code: c.customer_code, business_name: c.business_name, contact_person: c.contact_person ?? '',
      mobile: c.mobile ?? '', email: c.email ?? '', gstin: c.gstin ?? undefined,
      billing_address: c.billing_address ?? '', state: c.state, state_code: c.state_code,
      city: c.city ?? '', pin_code: c.pin_code ?? '', opening_balance: num(c.opening_balance),
      opening_balance_type: c.opening_balance_type, credit_limit_enabled: Boolean(c.credit_limit_enabled),
      credit_limit: num(c.credit_limit), credit_period_days: num(c.credit_period_days, 15),
      default_discount_pct: num(c.default_discount_pct), payment_terms: c.payment_terms ?? 'Net 15 Days',
      billing_frequency: c.billing_frequency, status: c.status,
      allow_supplier_order_entry: c.allow_supplier_order_entry !== false,
      supplier_order_permission_updated_at: c.supplier_order_permission_updated_at ?? null,
      supplier_order_permission_updated_by: c.supplier_order_permission_updated_by ?? null,
      orders_paused: Boolean(c.orders_paused),
      orders_paused_reason: c.orders_paused_reason ?? null,
      orders_paused_at: c.orders_paused_at ?? null,
      orders_paused_by: c.orders_paused_by ?? null,
      auto_pause_exempt: Boolean(c.auto_pause_exempt),
      created_at: String(c.created_at ?? '').slice(0, 10),
    })),
    sites: (sitesRes.data ?? []).map((s) => ({
      id: s.id, tenant_id: s.tenant_id, customer_id: s.customer_id, site_code: s.site_code,
      site_name: s.site_name, address: s.address, state: s.state, state_code: s.state_code,
      city: s.city ?? '', pin_code: s.pin_code ?? '', contact_person: s.contact_person ?? '',
      mobile: s.mobile ?? '', email: s.email ?? undefined, delivery_instructions: s.delivery_instructions ?? undefined,
      site_discount_pct: s.site_discount_pct != null ? num(s.site_discount_pct) : null, status: s.status,
    })),
    customerPrices: (cpRes.data ?? []).map((cp) => ({
      id: cp.id, tenant_id: cp.tenant_id, customer_id: cp.customer_id, product_id: cp.product_id,
      rate: num(cp.rate), effective_from: cp.effective_from, is_active: Boolean(cp.is_active),
      updated_at: String(cp.updated_at ?? '').slice(0, 10),
    })),
    sitePrices: (spRes.data ?? []).map((sp) => ({
      id: sp.id, tenant_id: sp.tenant_id, customer_id: sp.customer_id, site_id: sp.site_id,
      product_id: sp.product_id, rate: num(sp.rate), effective_from: sp.effective_from,
      is_active: Boolean(sp.is_active), updated_at: String(sp.updated_at ?? '').slice(0, 10),
    })),
    orders: (ordRes.data ?? []).map((o) => ({
      id: o.id, tenant_id: o.tenant_id, order_number: o.order_number, order_date: o.order_date,
      delivery_date: o.delivery_date, customer_id: o.customer_id, site_id: o.site_id,
      status: o.status as OrderStatus, billing_status: o.billing_status, payment_status: o.payment_status,
      source: o.source, subtotal_amount: num(o.subtotal_amount), discount_pct: num(o.discount_pct),
      discount_amount: num(o.discount_amount), discount_source: o.discount_source ?? 'none',
      taxable_amount: num(o.taxable_amount), tax_amount: num(o.tax_amount), total_amount: num(o.total_amount),
      reserved_credit_amount: num(o.reserved_credit_amount), credit_override: Boolean(o.credit_override),
      remarks: o.remarks ?? undefined, created_at: String(o.created_at ?? '').slice(0, 10),
      created_at_iso: o.created_at ? String(o.created_at) : undefined,
      created_by: o.created_by ?? '', items: oiByOrder.get(o.id) ?? [],
    })),
    deliveries: (delRes.data ?? []).map((d) => {
      const ch = challanByDelivery.get(d.id);
      return {
        id: d.id,
        tenant_id: d.tenant_id,
        order_id: d.order_id,
        order_number: orderNumMap.get(d.order_id) ?? '—',
        customer_id: d.customer_id,
        site_id: d.site_id,
        delivery_date: d.delivery_date,
        delivered_at: d.delivered_at,
        delivered_by: d.delivered_by ?? '',
        receiver_name: d.receiver_name ?? undefined,
        remarks: d.remarks ?? undefined,
        billing_status: d.billing_status,
        challan_number: ch?.challan_number,
        challan_show_rates: ch?.show_rates ?? false,
        idempotency_key: d.idempotency_key ?? undefined,
        items: delItemsByDel.get(d.id) ?? [],
      };
    }),
    invoices: (invRes.data ?? []).map((inv) => ({
      id: inv.id, tenant_id: inv.tenant_id, invoice_number: inv.invoice_number, invoice_type: inv.invoice_type,
      billing_mode: inv.billing_mode, invoice_date: inv.invoice_date, due_date: inv.due_date,
      customer_id: inv.customer_id, site_id: inv.site_id ?? undefined,
      place_of_supply_state: inv.place_of_supply_state, place_of_supply_code: inv.place_of_supply_code,
      is_inter_state: Boolean(inv.is_inter_state), status: inv.status,
      subtotal_amount: num(inv.subtotal_amount), discount_amount: num(inv.discount_amount),
      taxable_amount: num(inv.taxable_amount), cgst_amount: num(inv.cgst_amount),
      sgst_amount: num(inv.sgst_amount), igst_amount: num(inv.igst_amount),
      round_off: num(inv.round_off), grand_total: num(inv.grand_total),
      paid_amount: num(inv.paid_amount), outstanding_amount: num(inv.outstanding_amount),
      delivery_ids: [], remarks: inv.remarks ?? undefined, created_at: String(inv.created_at ?? '').slice(0, 10),
      items: invItemsByInv.get(inv.id) ?? [],
    })),
    ledgerEntries: (ledRes.data ?? []).map((le) => ({
      id: le.id, tenant_id: le.tenant_id, customer_id: le.customer_id, entry_date: le.entry_date,
      doc_type: le.doc_type, doc_id: le.doc_id ?? undefined, doc_number: le.doc_number,
      particulars: le.particulars, debit: num(le.debit), credit: num(le.credit), created_at: le.created_at,
    })),
    creditNotes: (cnRes.data ?? []).map((cn) => ({
      id: cn.id,
      tenant_id: cn.tenant_id,
      credit_note_number: cn.credit_note_number,
      customer_id: cn.customer_id,
      invoice_id: cn.invoice_id ?? undefined,
      issue_id: cn.issue_id ?? undefined,
      note_date: cn.note_date,
      reason: cn.reason,
      original_invoice_number: cn.original_invoice_number ?? undefined,
      original_invoice_date: cn.original_invoice_date ?? undefined,
      accounting_reason_code: cn.accounting_reason_code ?? undefined,
      is_inter_state: Boolean(cn.is_inter_state),
      cgst_amount: cn.cgst_amount != null ? num(cn.cgst_amount) : undefined,
      sgst_amount: cn.sgst_amount != null ? num(cn.sgst_amount) : undefined,
      igst_amount: cn.igst_amount != null ? num(cn.igst_amount) : undefined,
      subtotal_amount: num(cn.subtotal_amount),
      tax_amount: num(cn.tax_amount),
      total_amount: num(cn.total_amount),
      status: cn.status,
      remarks: cn.remarks ?? undefined,
      created_at: String(cn.created_at ?? '').slice(0, 10),
    })),
    debitNotes: (dnRes.data ?? []).map((dn) => ({
      id: dn.id,
      tenant_id: dn.tenant_id,
      debit_note_number: dn.debit_note_number,
      customer_id: dn.customer_id,
      invoice_id: dn.invoice_id ?? undefined,
      note_date: dn.note_date,
      reason: dn.reason,
      subtotal_amount: num(dn.subtotal_amount),
      tax_amount: num(dn.tax_amount),
      total_amount: num(dn.total_amount),
      status: dn.status,
      remarks: dn.remarks ?? undefined,
      created_at: String(dn.created_at ?? '').slice(0, 10),
    })),
    issues: (issRes.data ?? []).map((iss) => {
      const items = (issiRes.data ?? [])
        .filter((ii) => ii.issue_id === iss.id)
        .map((ii) => {
          const prodInfo = ii.product_id ? prodNameMap.get(ii.product_id) : undefined;
          return {
            id: ii.id,
            product_id: ii.product_id ?? undefined,
            product_name: ii.description || prodInfo?.name || 'Claim Line Item',
            description: ii.description ?? undefined,
            hsn_sac_code: ii.hsn_sac_code ?? undefined,
            unit_code: ii.unit_code ?? prodInfo?.unit ?? undefined,
            claimed_qty: num(ii.claimed_qty),
            approved_qty: num(ii.approved_qty),
            unit_rate: num(ii.unit_rate),
            gst_rate_pct: num(ii.gst_rate_pct),
            taxable_amount: ii.taxable_amount != null ? num(ii.taxable_amount) : undefined,
            tax_amount: ii.tax_amount != null ? num(ii.tax_amount) : undefined,
            line_total: ii.line_total != null ? num(ii.line_total) : undefined,
          };
        });
      return {
        id: iss.id,
        tenant_id: iss.tenant_id,
        issue_number: iss.issue_number,
        issue_type: iss.issue_type ?? (iss.order_id ? 'order_linked' : 'standalone'),
        customer_id: iss.customer_id,
        order_id: iss.order_id ?? undefined,
        order_number: iss.order_id ? (orderNumMap.get(iss.order_id) ?? '—') : undefined,
        delivery_id: iss.delivery_id ?? undefined,
        invoice_id: iss.invoice_id ?? undefined,
        reference_invoice_number: iss.reference_invoice_number ?? undefined,
        reference_invoice_date: iss.reference_invoice_date ?? undefined,
        accounting_reason_code: iss.accounting_reason_code ?? undefined,
        is_inter_state: Boolean(iss.is_inter_state),
        place_of_supply_code: iss.place_of_supply_code ?? undefined,
        claimed_subtotal: num(iss.claimed_subtotal),
        claimed_tax_amount: num(iss.claimed_tax_amount),
        claimed_total_amount: num(iss.claimed_total_amount),
        cgst_amount: num(iss.cgst_amount),
        sgst_amount: num(iss.sgst_amount),
        igst_amount: num(iss.igst_amount),
        category: iss.category,
        description: iss.description,
        status: iss.status,
        supplier_remarks: iss.supplier_remarks ?? undefined,
        approved_credit_amount: num(iss.approved_credit_amount),
        credit_note_id: iss.credit_note_id ?? undefined,
        evidence_urls: Array.isArray(iss.evidence_urls) ? iss.evidence_urls : [],
        created_at: String(iss.created_at ?? '').slice(0, 10),
        items,
      };
    }),
  };
}

