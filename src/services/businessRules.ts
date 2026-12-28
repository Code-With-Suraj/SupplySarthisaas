import { CustomerPrice, Invoice, LedgerEntry, Order, Product, SitePrice } from '@/types/database';
import { round2 } from '@/utils/formatters';

/**
 * 3-Level Dynamic Pricing Engine
 * Priority 1: Site-Specific Price
 * Priority 2: Customer-Specific Price
 * Priority 3: Default Product Price
 */
export function resolveEffectivePrice(params: {
  product: Product;
  customerId?: string;
  siteId?: string;
  customerPrices: CustomerPrice[];
  sitePrices: SitePrice[];
  asOfDate?: string;
}): { rate: number; source: 'site' | 'customer' | 'default' } {
  const today = params.asOfDate ?? new Date().toISOString().slice(0, 10);

  if (params.siteId) {
    const sitePrice = params.sitePrices.find(
      (sp) =>
        sp.site_id === params.siteId &&
        sp.product_id === params.product.id &&
        sp.is_active &&
        sp.effective_from <= today &&
        (!sp.effective_to || sp.effective_to >= today)
    );
    if (sitePrice) return { rate: sitePrice.rate, source: 'site' };
  }

  if (params.customerId) {
    const custPrice = params.customerPrices.find(
      (cp) =>
        cp.customer_id === params.customerId &&
        cp.product_id === params.product.id &&
        cp.is_active &&
        cp.effective_from <= today &&
        (!cp.effective_to || cp.effective_to >= today)
    );
    if (custPrice) return { rate: custPrice.rate, source: 'customer' };
  }

  return { rate: params.product.default_selling_price, source: 'default' };
}

/**
 * Discount Priority: Site-specific discount overrides customer discount (non-stacking by default).
 */
export function resolveEffectiveDiscountPct(params: {
  customerDiscountPct: number;
  siteDiscountPct?: number | null;
}): { discountPct: number; source: 'site' | 'customer' | 'none' } {
  if (params.siteDiscountPct !== null && params.siteDiscountPct !== undefined) {
    return { discountPct: params.siteDiscountPct, source: 'site' };
  }
  if (params.customerDiscountPct > 0) {
    return { discountPct: params.customerDiscountPct, source: 'customer' };
  }
  return { discountPct: 0, source: 'none' };
}

/**
 * Calculate line & GST amounts (Intra-state CGST+SGST vs Inter-state IGST)
 */
export function calculateGSTLine(params: {
  quantity: number;
  rate: number;
  discountPct: number;
  gstRatePct: number;
  isInterState: boolean;
  gstRegistered: boolean;
  taxInclusive?: boolean;
}) {
  const gross = round2(params.quantity * params.rate);
  const discount = round2(gross * (params.discountPct / 100));
  const afterDiscount = round2(gross - discount);

  if (!params.gstRegistered || params.gstRatePct <= 0) {
    return {
      grossAmount: gross,
      discountAmount: discount,
      taxableAmount: afterDiscount,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      taxAmount: 0,
      lineTotal: afterDiscount,
    };
  }

  let taxable = afterDiscount;
  let tax = 0;

  if (params.taxInclusive) {
    taxable = round2(afterDiscount / (1 + params.gstRatePct / 100));
    tax = round2(afterDiscount - taxable);
  } else {
    tax = round2(taxable * (params.gstRatePct / 100));
  }

  const cgst = params.isInterState ? 0 : round2(tax / 2);
  const sgst = params.isInterState ? 0 : round2(tax - cgst);
  const igst = params.isInterState ? tax : 0;

  return {
    grossAmount: gross,
    discountAmount: discount,
    taxableAmount: taxable,
    cgstAmount: cgst,
    sgstAmount: sgst,
    igstAmount: igst,
    taxAmount: tax,
    lineTotal: round2(taxable + tax),
  };
}

/**
 * Available Credit = Credit Limit - Outstanding Receivables - Reserved Credit (unbilled open orders)
 */
export function calculateCreditSummary(params: {
  creditLimit: number;
  creditLimitEnabled: boolean;
  ledgerEntries: LedgerEntry[];
  orders: Order[];
  customerId: string;
}) {
  const outstanding = round2(
    params.ledgerEntries
      .filter((e) => e.customer_id === params.customerId)
      .reduce((acc, e) => acc + e.debit - e.credit, 0)
  );

  const reserved = round2(
    params.orders
      .filter(
        (o) =>
          o.customer_id === params.customerId &&
          ['pending', 'accepted', 'processing', 'partially_delivered', 'delivered'].includes(o.status) &&
          o.billing_status !== 'billed'
      )
      .reduce((acc, o) => acc + o.reserved_credit_amount, 0)
  );

  const available = params.creditLimitEnabled
    ? round2(Math.max(0, params.creditLimit - outstanding - reserved))
    : 999999999.99;

  return {
    creditLimit: params.creditLimit,
    creditLimitEnabled: params.creditLimitEnabled,
    outstanding,
    reserved,
    available,
  };
}

/**
 * Consolidate Demand Planning across active (non-cancelled, non-rejected) orders
 */
export interface DemandRow {
  product_id: string;
  product_code: string;
  product_name: string;
  unit_code: string;
  total_ordered_qty: number;
  accepted_qty: number;
  delivered_qty: number;
  pending_qty: number;
  customer_count: number;
  order_count: number;
}

export function aggregateDemandSummary(orders: Order[], products: Product[]): DemandRow[] {
  const activeOrders = orders.filter((o) => !['cancelled', 'rejected', 'draft'].includes(o.status));
  const map = new Map<string, {
    product_id: string;
    total_ordered_qty: number;
    accepted_qty: number;
    delivered_qty: number;
    customers: Set<string>;
    orders: Set<string>;
  }>();

  for (const order of activeOrders) {
    for (const item of order.items) {
      const entry = map.get(item.product_id) ?? {
        product_id: item.product_id,
        total_ordered_qty: 0,
        accepted_qty: 0,
        delivered_qty: 0,
        customers: new Set<string>(),
        orders: new Set<string>(),
      };
      entry.total_ordered_qty += item.ordered_qty;
      if (['accepted', 'processing', 'partially_delivered', 'delivered'].includes(order.status)) {
        entry.accepted_qty += item.ordered_qty;
      }
      entry.delivered_qty += item.delivered_qty;
      entry.customers.add(order.customer_id);
      entry.orders.add(order.id);
      map.set(item.product_id, entry);
    }
  }

  return Array.from(map.values()).map((row) => {
    const prod = products.find((p) => p.id === row.product_id);
    return {
      product_id: row.product_id,
      product_code: prod?.product_code ?? '—',
      product_name: prod?.name ?? 'Unknown Product',
      unit_code: prod?.unit_code ?? 'KG',
      total_ordered_qty: round2(row.total_ordered_qty),
      accepted_qty: round2(row.accepted_qty),
      delivered_qty: round2(row.delivered_qty),
      pending_qty: round2(Math.max(0, row.total_ordered_qty - row.delivered_qty)),
      customer_count: row.customers.size,
      order_count: row.orders.size,
    };
  });
}

/**
 * Customer Ledger Running Balance
 * Closing = Opening + Debit - Credit
 */
export function computeLedgerWithRunningBalance(entries: LedgerEntry[]) {
  let running = 0;
  return entries.map((e) => {
    running = round2(running + e.debit - e.credit);
    return { ...e, running_balance: running };
  });
}

/**
 * Invoice Ageing Buckets from due_date and outstanding_amount
 */
export interface AgeingBuckets {
  notDue: number;
  dueToday: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  above90: number;
  totalOutstanding: number;
}

export function computeAgeingBuckets(invoices: Invoice[], asOfDate: string = new Date().toISOString().slice(0, 10)): AgeingBuckets {
  const buckets: AgeingBuckets = {
    notDue: 0,
    dueToday: 0,
    days1to30: 0,
    days31to60: 0,
    days61to90: 0,
    above90: 0,
    totalOutstanding: 0,
  };

  const asOfMs = new Date(asOfDate).getTime();

  for (const inv of invoices) {
    if (inv.status === 'reversed' || inv.outstanding_amount <= 0) continue;
    const dueMs = new Date(inv.due_date).getTime();
    const diffDays = Math.floor((asOfMs - dueMs) / (1000 * 60 * 60 * 24));
    const amt = inv.outstanding_amount;
    buckets.totalOutstanding = round2(buckets.totalOutstanding + amt);

    if (diffDays < 0) buckets.notDue = round2(buckets.notDue + amt);
    else if (diffDays === 0) buckets.dueToday = round2(buckets.dueToday + amt);
    else if (diffDays <= 30) buckets.days1to30 = round2(buckets.days1to30 + amt);
    else if (diffDays <= 60) buckets.days31to60 = round2(buckets.days31to60 + amt);
    else if (diffDays <= 90) buckets.days61to90 = round2(buckets.days61to90 + amt);
    else buckets.above90 = round2(buckets.above90 + amt);
  }

  return buckets;
}

/**
 * Determine whether an invoice must be titled "TAX INVOICE" or "BILL OF SUPPLY".
 * Rule:
 * - If supplier is GST-registered AND at least one delivered/billed item has GST > 0
 *   (or total tax amount > 0), it is a "tax_invoice".
 * - Otherwise (unregistered supplier, or all delivered items are 0% / exempt / nil-rated),
 *   it is a "bill_of_supply".
 */
export function resolveInvoiceType(params: {
  gstRegistered: boolean;
  items: Array<{
    gst_rate_pct: number;
    cgst_amount?: number;
    sgst_amount?: number;
    igst_amount?: number;
  }>;
  totalTaxAmount?: number;
}): 'tax_invoice' | 'bill_of_supply' {
  if (!params.gstRegistered) return 'bill_of_supply';
  const hasGstLine = params.items.some(
    (it) =>
      Number(it.gst_rate_pct) > 0 ||
      Number(it.cgst_amount ?? 0) > 0 ||
      Number(it.sgst_amount ?? 0) > 0 ||
      Number(it.igst_amount ?? 0) > 0
  );
  if (hasGstLine || Number(params.totalTaxAmount ?? 0) > 0) {
    return 'tax_invoice';
  }
  return 'bill_of_supply';
}

/**
 * Safely extract a 2-digit Indian GST State Code from explicit state_code or GSTIN prefix.
 */
export function resolveGSTStateCode(stateCode?: string | null, gstin?: string | null): string {
  const cleanCode = (stateCode ?? '').trim().replace(/\D/g, '');
  if (cleanCode.length >= 1 && cleanCode.length <= 2) {
    return cleanCode.padStart(2, '0');
  }
  const cleanGstin = (gstin ?? '').trim().toUpperCase();
  if (/^\d{2}/.test(cleanGstin)) {
    return cleanGstin.slice(0, 2);
  }
  return '';
}

export type GSTTaxMode = 'cgst_sgst' | 'igst' | 'none';

export interface GSTTreatment {
  supplierStateCode: string;
  placeOfSupplyCode: string;
  placeOfSupplyState: string;
  isInterState: boolean;
  taxMode: GSTTaxMode;
  invoiceType: 'tax_invoice' | 'bill_of_supply';
  hasGstItems: boolean;
}

/**
 * Auto-detect Indian GST Accounting treatment for invoices:
 * - Place of Supply precedence: Delivery Site state -> Customer billing state -> Supplier state
 * - Intra-State (supplier state == PoS state) => CGST + SGST
 * - Inter-State (supplier state != PoS state) => IGST
 * - Document Type:
 *   - GST-registered supplier + any item GST% > 0 => 'tax_invoice' (TAX INVOICE)
 *   - Unregistered supplier OR all items 0% / exempt => 'bill_of_supply' (BILL OF SUPPLY)
 */
export function resolveGSTTreatment(params: {
  gstRegistered: boolean;
  supplierStateCode?: string | null;
  supplierGstin?: string | null;
  customerStateCode?: string | null;
  customerState?: string | null;
  customerGstin?: string | null;
  siteStateCode?: string | null;
  siteState?: string | null;
  siteGstin?: string | null;
  items: Array<{ gst_rate_pct: number; cgst_amount?: number; sgst_amount?: number; igst_amount?: number }>;
  totalTaxAmount?: number;
}): GSTTreatment {
  const supplierStateCode = resolveGSTStateCode(params.supplierStateCode, params.supplierGstin);
  const siteCode = resolveGSTStateCode(params.siteStateCode, params.siteGstin);
  const custCode = resolveGSTStateCode(params.customerStateCode, params.customerGstin);

  const placeOfSupplyCode = siteCode || custCode || supplierStateCode;
  const placeOfSupplyState =
    (siteCode && params.siteState ? params.siteState : '') ||
    params.customerState ||
    params.siteState ||
    '';

  const isInterState =
    Boolean(supplierStateCode && placeOfSupplyCode) && supplierStateCode !== placeOfSupplyCode;

  const invoiceType = resolveInvoiceType({
    gstRegistered: params.gstRegistered,
    items: params.items,
    totalTaxAmount: params.totalTaxAmount,
  });
  const hasGstItems = invoiceType === 'tax_invoice';

  const taxMode: GSTTaxMode = !hasGstItems ? 'none' : isInterState ? 'igst' : 'cgst_sgst';

  return {
    supplierStateCode,
    placeOfSupplyCode,
    placeOfSupplyState,
    isInterState,
    taxMode,
    invoiceType,
    hasGstItems,
  };
}

/**
 * Checks whether a supplier is allowed to place an order on behalf of a customer.
 * - Offline customers (not yet linked to a buyer portal account) are permitted for onboarding.
 * - Portal-linked customers (buyer_org_id present) have permission ON by default and may turn it OFF from their Buyer Portal.
 */
export function canSupplierPlaceOrderOnBehalf(customer?: {
  buyer_org_id?: string | null;
  allow_supplier_order_entry?: boolean | null;
}): { allowed: boolean; status: 'allowed' | 'blocked' | 'no_portal'; reason?: string } {
  if (!customer) {
    return { allowed: false, status: 'blocked', reason: 'Customer account not found.' };
  }
  if (!customer.buyer_org_id) {
    return { allowed: true, status: 'no_portal' };
  }
  if (customer.allow_supplier_order_entry === false) {
    return {
      allowed: false,
      status: 'blocked',
      reason:
        'This customer has disabled permission to place orders on their behalf. They can enable it from their Buyer Portal.',
    };
  }
  return { allowed: true, status: 'allowed' };
}

// ---------------------------------------------------------------------------
// Buyer Order Edit & Delete Time Window Rules
// ---------------------------------------------------------------------------

export const DEFAULT_SAME_DAY_EDIT_WINDOW_MINUTES = 30;
export const DEFAULT_FUTURE_EDIT_WINDOW_MINUTES = 120;

const IST_DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Converts a timestamp (ISO string or Date) to YYYY-MM-DD in Asia/Kolkata (IST).
 */
export function toISTDateString(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return typeof input === 'string' ? input.slice(0, 10) : '';
  return IST_DATE_FORMATTER.format(d);
}

/**
 * Formats a minute duration into a concise human-readable label (e.g. "30 min", "2 hrs", "1h 30m").
 */
export function formatWindowDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m === 0) return 'Disabled';
  if (m < 60) return `${m} min`;
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (rem === 0) return `${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`;
  return `${hrs}h ${rem}m`;
}

export interface BuyerOrderModificationStatus {
  allowed: boolean;
  isSameDayDelivery: boolean;
  windowMinutes: number;
  windowLabel: string;
  expiresAtIso?: string;
  remainingMs: number;
  remainingLabel: string;
  reason?: string;
}

/**
 * Authoritative client-side mirror of the PostgreSQL buyer_update_order / buyer_delete_order
 * time-window rules:
 * - Same-day delivery (delivery_date <= order created date in IST): default 30 minutes
 * - Next-day or future delivery (delivery_date > order created date in IST): default 120 minutes (2 hours)
 * - Only pending/draft orders with no deliveries recorded are eligible
 * - Setting a window to 0 disables buyer edit/delete for that category
 */
export function getBuyerOrderModificationStatus(params: {
  order: Pick<Order, 'status' | 'delivery_date' | 'order_date' | 'created_at' | 'created_at_iso'>;
  settings?: {
    buyer_same_day_edit_window_minutes?: number;
    buyer_future_edit_window_minutes?: number;
  };
  hasDeliveries?: boolean;
  nowMs?: number;
}): BuyerOrderModificationStatus {
  const { order, settings, hasDeliveries = false } = params;
  const nowMs = params.nowMs ?? Date.now();

  const sameDayMinutes =
    settings?.buyer_same_day_edit_window_minutes ?? DEFAULT_SAME_DAY_EDIT_WINDOW_MINUTES;
  const futureMinutes =
    settings?.buyer_future_edit_window_minutes ?? DEFAULT_FUTURE_EDIT_WINDOW_MINUTES;

  const createdRaw = order.created_at_iso || (order.created_at?.includes('T') ? order.created_at : '');
  const createdMs = createdRaw ? new Date(createdRaw).getTime() : NaN;
  const orderIstDate = !Number.isNaN(createdMs)
    ? toISTDateString(new Date(createdMs))
    : (order.order_date || order.created_at || '').slice(0, 10);

  const deliveryDate = (order.delivery_date || '').slice(0, 10);
  const isSameDayDelivery = Boolean(deliveryDate && orderIstDate && deliveryDate <= orderIstDate);
  const windowMinutes = Math.max(0, isSameDayDelivery ? sameDayMinutes : futureMinutes);
  const windowLabel = formatWindowDuration(windowMinutes);

  if (!['pending', 'draft'].includes(order.status)) {
    return {
      allowed: false,
      isSameDayDelivery,
      windowMinutes,
      windowLabel,
      remainingMs: 0,
      remainingLabel: '',
      reason: `Order is already ${order.status.replace('_', ' ')} and cannot be edited or deleted.`,
    };
  }

  if (hasDeliveries) {
    return {
      allowed: false,
      isSameDayDelivery,
      windowMinutes,
      windowLabel,
      remainingMs: 0,
      remainingLabel: '',
      reason: 'Delivery has already been recorded for this order.',
    };
  }

  if (windowMinutes <= 0) {
    return {
      allowed: false,
      isSameDayDelivery,
      windowMinutes: 0,
      windowLabel: 'Disabled',
      remainingMs: 0,
      remainingLabel: '',
      reason: 'Order edit/delete is disabled by this supplier.',
    };
  }

  if (Number.isNaN(createdMs)) {
    return {
      allowed: false,
      isSameDayDelivery,
      windowMinutes,
      windowLabel,
      remainingMs: 0,
      remainingLabel: '',
      reason: 'Order timestamp unavailable to verify edit/delete window.',
    };
  }

  const expiresMs = createdMs + windowMinutes * 60 * 1000;
  const remainingMs = Math.max(0, expiresMs - nowMs);
  const expiresAtIso = new Date(expiresMs).toISOString();

  if (remainingMs <= 0) {
    return {
      allowed: false,
      isSameDayDelivery,
      windowMinutes,
      windowLabel,
      expiresAtIso,
      remainingMs: 0,
      remainingLabel: '',
      reason: `${isSameDayDelivery ? 'Same-day' : 'Next-day+'} delivery edit/delete window (${windowLabel}) has expired.`,
    };
  }

  const totalRemainingMinutes = Math.ceil(remainingMs / 60000);
  const remHrs = Math.floor(totalRemainingMinutes / 60);
  const remMins = totalRemainingMinutes % 60;
  const remainingLabel =
    remHrs > 0
      ? remMins > 0
        ? `${remHrs}h ${remMins}m left`
        : `${remHrs}h left`
      : `${totalRemainingMinutes}m left`;

  return {
    allowed: true,
    isSameDayDelivery,
    windowMinutes,
    windowLabel,
    expiresAtIso,
    remainingMs,
    remainingLabel,
  };
}

