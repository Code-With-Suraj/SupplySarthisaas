import {
  CreditNote,
  CustomerExpense,
  DebitNote,
  Delivery,
  EWayBill,
  InventoryItem,
  Invoice,
  Order,
  Payment,
  PaymentPromise,
  ProcurementPlanItem,
  Product,
  PurchaseOrder,
  ReminderRule,
  SupplierCustomer,
  Tenant,
  Vendor,
} from '@/types/database';
import { round2 } from '@/utils/formatters';

function round4(n: number): number {
  return Math.round((Number.isFinite(n) ? n : 0) * 10000) / 10000;
}

/** Current date in YYYY-MM-DD formatted for Asia/Kolkata (or supplied IANA timezone). */
export function getBusinessDate(offsetDays = 0, timeZone = 'Asia/Kolkata'): string {
  const base = new Date();
  base.setDate(base.getDate() + offsetDays);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(base);
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function formatDMYSlash(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

// ============================================================================
// 1. SMART PROCUREMENT CALCULATION ENGINE
// ============================================================================

export interface ProcurementLineInput {
  confirmedDemand: number;
  alreadyDelivered: number;
  physicalStock: number;
  reservedStock?: number;
  damagedStock?: number;
  expiredStock?: number;
  incomingQty?: number;
  safetyStock?: number;
  wastageAllowance?: number;
  packSize?: number;
  rate?: number;
}

export function calculateProcurementLine(input: ProcurementLineInput) {
  const remainingDemand = round4(Math.max(0, input.confirmedDemand - input.alreadyDelivered));
  const usableStock = round4(
    Math.max(
      0,
      input.physicalStock -
        (input.reservedStock ?? 0) -
        (input.damagedStock ?? 0) -
        (input.expiredStock ?? 0)
    )
  );
  const incomingQty = round4(Math.max(0, input.incomingQty ?? 0));
  const safetyStock = round4(Math.max(0, input.safetyStock ?? 0));
  const wastageAllowance = round4(Math.max(0, input.wastageAllowance ?? 0));
  const adjustedDemand = round4(remainingDemand + safetyStock + wastageAllowance);
  const netRequiredQty = round4(Math.max(0, adjustedDemand - usableStock - incomingQty));

  const packSize = input.packSize && input.packSize > 1 ? input.packSize : 1;
  const suggestedQty =
    netRequiredQty > 0
      ? round4(Math.ceil(netRequiredQty / packSize - 1e-9) * packSize)
      : 0;
  const rate = round2(Math.max(0, input.rate ?? 0));
  const estimatedAmount = round2(suggestedQty * rate);

  return {
    remainingDemand,
    usableStock,
    incomingQty,
    safetyStock,
    wastageAllowance,
    adjustedDemand,
    netRequiredQty,
    suggestedQty,
    estimatedAmount,
  };
}

export function computeSmartProcurement(params: {
  orders: Order[];
  products: Product[];
  inventoryItems: InventoryItem[];
  purchaseOrders: PurchaseOrder[];
  vendors: Vendor[];
  deliveryDate?: string;
  includePendingOrders?: boolean;
  defaultSafetyStockPct?: number;
  defaultWastagePct?: number;
  productFilter?: string;
  customerId?: string;
  siteId?: string;
  statusFilter?: string;
}): {
  items: ProcurementPlanItem[];
  totalOrders: number;
  totalCustomers: number;
  totalSites: number;
  pendingOrdersCount: number;
  pendingOrdersAmount: number;
} {
  const {
    orders,
    products,
    inventoryItems,
    purchaseOrders,
    vendors,
    deliveryDate,
    includePendingOrders = false,
    defaultSafetyStockPct = 0,
    defaultWastagePct = 0,
    productFilter,
    customerId,
    siteId,
    statusFilter,
  } = params;

  const eligibleOrders = orders.filter((o) => {
    if (['cancelled', 'rejected', 'draft'].includes(o.status)) return false;
    if (deliveryDate && o.delivery_date !== deliveryDate) return false;
    if (customerId && o.customer_id !== customerId) return false;
    if (siteId && o.site_id !== siteId) return false;
    if (statusFilter && statusFilter !== 'all' && o.status !== statusFilter) return false;
    return true;
  });

  const pendingOrders = eligibleOrders.filter((o) => o.status === 'pending');
  const confirmedOrders = includePendingOrders
    ? eligibleOrders
    : eligibleOrders.filter((o) =>
        ['accepted', 'processing', 'partially_delivered'].includes(o.status)
      );

  const customers = new Set(confirmedOrders.map((o) => o.customer_id));
  const sites = new Set(confirmedOrders.map((o) => o.site_id));

  // Incoming quantities from confirmed/open POs due on or before selected delivery date
  const incomingMap = new Map<string, { qty: number; vendorId?: string; lastRate?: number }>();
  for (const po of purchaseOrders) {
    if (['cancelled', 'draft', 'received'].includes(po.status)) continue;
    if (deliveryDate && po.expected_date > deliveryDate) continue;
    for (const item of po.items) {
      const openQty = Math.max(0, item.ordered_qty - item.received_qty);
      if (openQty <= 0) continue;
      const cur = incomingMap.get(item.product_id) ?? { qty: 0 };
      incomingMap.set(item.product_id, {
        qty: round4(cur.qty + openQty),
        vendorId: cur.vendorId ?? po.vendor_id,
        lastRate: item.unit_rate || cur.lastRate,
      });
    }
  }

  // Last known purchase rate per product from any non-cancelled PO
  const lastRateMap = new Map<string, { rate: number; vendorId: string }>();
  for (const po of purchaseOrders) {
    if (po.status === 'cancelled') continue;
    for (const item of po.items) {
      if (item.unit_rate > 0 && !lastRateMap.has(item.product_id)) {
        lastRateMap.set(item.product_id, { rate: item.unit_rate, vendorId: po.vendor_id });
      }
    }
  }

  const demandMap = new Map<string, { confirmed: number; delivered: number; pending: number }>();
  for (const o of confirmedOrders) {
    for (const it of o.items) {
      if (it.approval_status === 'rejected') continue;
      if (productFilter && it.product_id !== productFilter) continue;
      const cur = demandMap.get(it.product_id) ?? { confirmed: 0, delivered: 0, pending: 0 };
      demandMap.set(it.product_id, {
        confirmed: round4(cur.confirmed + it.ordered_qty),
        delivered: round4(cur.delivered + it.delivered_qty),
        pending: o.status === 'pending' ? round4(cur.pending + Math.max(0, it.ordered_qty - it.delivered_qty)) : cur.pending,
      });
    }
  }

  const items: ProcurementPlanItem[] = [];
  for (const [productId, d] of demandMap.entries()) {
    const product = products.find((p) => p.id === productId);
    if (!product) continue;
    const inv = inventoryItems.find((x) => x.product_id === productId);
    const inc = incomingMap.get(productId);
    const last = lastRateMap.get(productId);

    const physicalStock = inv?.stock_qty ?? 0;
    const incomingQty = inc?.qty ?? 0;
    const remainingBase = Math.max(0, d.confirmed - d.delivered);
    const safetyStock = round4(remainingBase * (defaultSafetyStockPct / 100));
    const wastageAllowance = round4(remainingBase * (defaultWastagePct / 100));
    const estRate = round2(last?.rate ?? inv?.avg_cost ?? 0);

    const calc = calculateProcurementLine({
      confirmedDemand: d.confirmed,
      alreadyDelivered: d.delivered,
      physicalStock,
      incomingQty,
      safetyStock,
      wastageAllowance,
      packSize: 1,
      rate: estRate,
    });

    const vendorId = inc?.vendorId ?? last?.vendorId;
    const vendor = vendors.find((v) => v.id === vendorId);

    items.push({
      id: `pp-${productId}`,
      product_id: productId,
      product_code: product.product_code,
      product_name: product.name,
      category_name: product.category_name,
      unit_code: product.unit_code,
      confirmed_demand: d.confirmed,
      already_delivered: d.delivered,
      remaining_demand: calc.remainingDemand,
      pending_order_qty: d.pending,
      physical_stock: physicalStock,
      reserved_stock: 0,
      damaged_stock: 0,
      expired_stock: 0,
      usable_stock: calc.usableStock,
      incoming_qty: calc.incomingQty,
      safety_stock: calc.safetyStock,
      wastage_allowance: calc.wastageAllowance,
      net_required_qty: calc.netRequiredQty,
      pack_size: 1,
      suggested_qty: calc.suggestedQty,
      final_qty: calc.suggestedQty,
      estimated_rate: estRate,
      estimated_amount: calc.estimatedAmount,
      vendor_id: vendor?.id,
      vendor_name: vendor?.business_name,
      is_excluded: false,
      has_missing_rate: calc.suggestedQty > 0 && estRate <= 0,
    });
  }

  return {
    items: items.sort((a, b) => b.net_required_qty - a.net_required_qty || a.product_name.localeCompare(b.product_name)),
    totalOrders: confirmedOrders.length,
    totalCustomers: customers.size,
    totalSites: sites.size,
    pendingOrdersCount: pendingOrders.length,
    pendingOrdersAmount: round2(pendingOrders.reduce((s, o) => s + o.total_amount, 0)),
  };
}

// ============================================================================
// 2. DIGITAL PROOF OF DELIVERY (POD) VALIDATOR
// ============================================================================

export function validatePODQuantities(params: {
  dispatchedQty: number;
  acceptedQty: number;
  rejectedQty: number;
  shortQty: number;
}): { ok: boolean; error?: string; receivedQty: number; billableQty: number } {
  const { dispatchedQty, acceptedQty, rejectedQty, shortQty } = params;
  if ([dispatchedQty, acceptedQty, rejectedQty, shortQty].some((n) => !Number.isFinite(n) || n < 0)) {
    return { ok: false, error: 'Quantities cannot be negative.', receivedQty: 0, billableQty: 0 };
  }
  const sum = round4(acceptedQty + rejectedQty + shortQty);
  if (Math.abs(sum - round4(dispatchedQty)) > 0.001) {
    return {
      ok: false,
      error: `Dispatched (${dispatchedQty}) must equal Accepted (${acceptedQty}) + Rejected (${rejectedQty}) + Short (${shortQty}) = ${sum}.`,
      receivedQty: round4(acceptedQty + rejectedQty),
      billableQty: round4(acceptedQty),
    };
  }
  return {
    ok: true,
    receivedQty: round4(acceptedQty + rejectedQty),
    billableQty: round4(acceptedQty),
  };
}

// ============================================================================
// 3. PAYMENT RECOVERY ENGINE (8-BUCKET AGEING + ELIGIBILITY)
// ============================================================================

export interface DetailedAgeingBuckets {
  notDue: number;
  dueToday: number;
  days1to7: number;
  days8to15: number;
  days16to30: number;
  days31to60: number;
  days61to90: number;
  above90: number;
  totalOutstanding: number;
  totalOverdue: number;
  dueNext7Days: number;
}

export function computeDetailedAgeing(
  invoices: Invoice[],
  asOfDate: string = getBusinessDate()
): DetailedAgeingBuckets {
  const buckets: DetailedAgeingBuckets = {
    notDue: 0,
    dueToday: 0,
    days1to7: 0,
    days8to15: 0,
    days16to30: 0,
    days31to60: 0,
    days61to90: 0,
    above90: 0,
    totalOutstanding: 0,
    totalOverdue: 0,
    dueNext7Days: 0,
  };
  const asOfMs = new Date(`${asOfDate}T00:00:00`).getTime();

  for (const inv of invoices) {
    if (inv.status === 'reversed' || inv.status === 'draft' || inv.outstanding_amount <= 0) continue;
    const dueMs = new Date(`${inv.due_date.slice(0, 10)}T00:00:00`).getTime();
    const diffDays = Math.floor((asOfMs - dueMs) / 86400000);
    const amt = inv.outstanding_amount;
    buckets.totalOutstanding = round2(buckets.totalOutstanding + amt);

    if (diffDays < 0) {
      buckets.notDue = round2(buckets.notDue + amt);
      if (diffDays >= -7) buckets.dueNext7Days = round2(buckets.dueNext7Days + amt);
    } else if (diffDays === 0) {
      buckets.dueToday = round2(buckets.dueToday + amt);
    } else {
      buckets.totalOverdue = round2(buckets.totalOverdue + amt);
      if (diffDays <= 7) buckets.days1to7 = round2(buckets.days1to7 + amt);
      else if (diffDays <= 15) buckets.days8to15 = round2(buckets.days8to15 + amt);
      else if (diffDays <= 30) buckets.days16to30 = round2(buckets.days16to30 + amt);
      else if (diffDays <= 60) buckets.days31to60 = round2(buckets.days31to60 + amt);
      else if (diffDays <= 90) buckets.days61to90 = round2(buckets.days61to90 + amt);
      else buckets.above90 = round2(buckets.above90 + amt);
    }
  }
  return buckets;
}

export function evaluateReminderEligibility(params: {
  invoice: Invoice;
  rule: ReminderRule;
  customerOptedOut?: boolean;
  isDisputed?: boolean;
  hasFeatureAccess?: boolean;
  asOfDate?: string;
}): { eligible: boolean; skipReason?: string; dueOffsetDays: number } {
  const { invoice, rule, customerOptedOut, isDisputed, hasFeatureAccess = true } = params;
  const asOf = params.asOfDate ?? getBusinessDate();
  const dueOffsetDays = Math.floor(
    (new Date(`${asOf}T00:00:00`).getTime() - new Date(`${invoice.due_date.slice(0, 10)}T00:00:00`).getTime()) /
      86400000
  );

  if (!hasFeatureAccess) return { eligible: false, skipReason: 'Subscription entitlement inactive', dueOffsetDays };
  if (!rule.is_active) return { eligible: false, skipReason: 'Rule paused', dueOffsetDays };
  if (invoice.status === 'reversed' || invoice.status === 'draft') {
    return { eligible: false, skipReason: `Invoice is ${invoice.status}`, dueOffsetDays };
  }
  if (invoice.outstanding_amount <= 0) return { eligible: false, skipReason: 'Fully paid / settled', dueOffsetDays };
  if (invoice.outstanding_amount < rule.min_outstanding_amount) {
    return { eligible: false, skipReason: 'Below minimum outstanding threshold', dueOffsetDays };
  }
  if (customerOptedOut) return { eligible: false, skipReason: 'Customer opted out', dueOffsetDays };
  if (isDisputed) return { eligible: false, skipReason: 'Invoice disputed (reminders paused)', dueOffsetDays };
  if (dueOffsetDays < rule.days_offset) {
    return { eligible: false, skipReason: `Not yet due for rule (offset ${dueOffsetDays} vs ${rule.days_offset})`, dueOffsetDays };
  }
  return { eligible: true, dueOffsetDays };
}

export function reconcilePaymentPromises(
  promises: PaymentPromise[],
  payments: Payment[],
  asOfDate: string = getBusinessDate()
): PaymentPromise[] {
  return promises.map((p) => {
    if (p.status === 'cancelled' || p.status === 'fulfilled') return p;
    const eligiblePayments = payments.filter(
      (pay) =>
        pay.status === 'posted' &&
        pay.customer_id === p.customer_id &&
        pay.payment_date >= p.created_at.slice(0, 10)
    );
    const totalReceived = round2(
      eligiblePayments.reduce((sum, pay) => {
        if (p.invoice_id) {
          const alloc = pay.allocations.find((a) => a.invoice_id === p.invoice_id && !a.is_reversed);
          return sum + (alloc?.allocated_amount ?? 0);
        }
        return sum + pay.amount;
      }, 0)
    );
    const fulfilled = Math.min(p.promised_amount, totalReceived);
    let status: PaymentPromise['status'] = p.status;
    if (fulfilled >= p.promised_amount - 0.01) status = 'fulfilled';
    else if (fulfilled > 0) status = 'partially_fulfilled';
    else if (p.promised_date < asOfDate) status = 'broken';
    return { ...p, fulfilled_amount: round2(fulfilled), status };
  });
}

// ============================================================================
// 4. CUSTOMER-WISE ACTUAL PROFITABILITY ENGINE
// ============================================================================

export interface CustomerProfitRow {
  customer_id: string;
  customer_name: string;
  invoice_count: number;
  delivery_count: number;
  net_sales: number;
  cogs: number;
  gross_profit: number;
  gross_margin_pct: number;
  direct_expenses: number;
  contribution_profit: number;
  contribution_margin_pct: number;
  missing_cost_lines: number;
  cost_coverage_pct: number;
  is_estimated: boolean;
}

export function calculateCustomerProfitability(params: {
  customers: SupplierCustomer[];
  invoices: Invoice[];
  deliveries: Delivery[];
  inventoryItems: InventoryItem[];
  creditNotes: CreditNote[];
  debitNotes: DebitNote[];
  expenses: CustomerExpense[];
}): {
  rows: CustomerProfitRow[];
  totals: {
    netSales: number;
    cogs: number;
    grossProfit: number;
    grossMarginPct: number;
    directExpenses: number;
    contributionProfit: number;
    contributionMarginPct: number;
    profitableCustomers: number;
    lossMakingCustomers: number;
    missingCostRecords: number;
  };
} {
  const { customers, invoices, deliveries, inventoryItems, creditNotes, debitNotes, expenses } = params;

  const costByProduct = new Map<string, number>();
  for (const inv of inventoryItems) {
    if (inv.avg_cost > 0) costByProduct.set(inv.product_id, inv.avg_cost);
  }

  const activeInvoices = invoices.filter((i) => i.status !== 'reversed' && i.status !== 'draft');
  const salesByCustomer = new Map<string, number>();
  const delCountByCustomer = new Map<string, number>();

  for (const inv of activeInvoices) {
    salesByCustomer.set(inv.customer_id, round2((salesByCustomer.get(inv.customer_id) ?? 0) + inv.taxable_amount));
  }
  for (const del of deliveries) {
    delCountByCustomer.set(del.customer_id, (delCountByCustomer.get(del.customer_id) ?? 0) + 1);
  }

  const totalSalesAll = Array.from(salesByCustomer.values()).reduce((s, v) => s + v, 0);
  const totalDelAll = Array.from(delCountByCustomer.values()).reduce((s, v) => s + v, 0);
  const activeCustIds = customers.map((c) => c.id);

  // Allocate expenses without over-allocating
  const expenseByCustomer = new Map<string, number>();
  for (const exp of expenses) {
    if (exp.allocation_method === 'direct_customer' || exp.allocation_method === 'direct_site') {
      if (exp.customer_id) {
        expenseByCustomer.set(exp.customer_id, round2((expenseByCustomer.get(exp.customer_id) ?? 0) + exp.amount));
      }
    } else if (exp.allocation_method === 'manual' && exp.allocations?.length) {
      let running = 0;
      for (const a of exp.allocations) {
        const clamped = Math.min(a.amount, Math.max(0, exp.amount - running));
        running = round2(running + clamped);
        expenseByCustomer.set(a.customer_id, round2((expenseByCustomer.get(a.customer_id) ?? 0) + clamped));
      }
    } else if (exp.allocation_method === 'equal' && activeCustIds.length > 0) {
      const share = round2(exp.amount / activeCustIds.length);
      activeCustIds.forEach((cid) => {
        expenseByCustomer.set(cid, round2((expenseByCustomer.get(cid) ?? 0) + share));
      });
    } else if (exp.allocation_method === 'sales_value' && totalSalesAll > 0) {
      for (const [cid, s] of salesByCustomer.entries()) {
        const share = round2(exp.amount * (s / totalSalesAll));
        expenseByCustomer.set(cid, round2((expenseByCustomer.get(cid) ?? 0) + share));
      }
    } else if (exp.allocation_method === 'delivery_count' && totalDelAll > 0) {
      for (const [cid, cnt] of delCountByCustomer.entries()) {
        const share = round2(exp.amount * (cnt / totalDelAll));
        expenseByCustomer.set(cid, round2((expenseByCustomer.get(cid) ?? 0) + share));
      }
    }
  }

  const rows: CustomerProfitRow[] = customers.map((cust) => {
    const custInvs = activeInvoices.filter((i) => i.customer_id === cust.id);
    const grossSalesExclGst = round2(custInvs.reduce((s, i) => s + i.taxable_amount, 0));
    const cnTotal = round2(
      creditNotes.filter((c) => c.customer_id === cust.id && c.status === 'posted').reduce((s, c) => s + c.subtotal_amount, 0)
    );
    const dnTotal = round2(
      debitNotes.filter((d) => d.customer_id === cust.id && d.status === 'posted').reduce((s, d) => s + d.subtotal_amount, 0)
    );
    const netSales = round2(grossSalesExclGst - cnTotal + dnTotal);

    let cogs = 0;
    let totalLines = 0;
    let missingCostLines = 0;
    for (const inv of custInvs) {
      for (const line of inv.items) {
        totalLines += 1;
        const unitCost = line.product_id ? costByProduct.get(line.product_id) : undefined;
        if (unitCost && unitCost > 0) {
          cogs = round2(cogs + unitCost * line.quantity);
        } else {
          missingCostLines += 1;
        }
      }
    }

    const grossProfit = round2(netSales - cogs);
    const grossMarginPct = netSales > 0 ? round2((grossProfit / netSales) * 100) : 0;
    const directExpenses = round2(expenseByCustomer.get(cust.id) ?? 0);
    const contributionProfit = round2(grossProfit - directExpenses);
    const contributionMarginPct = netSales > 0 ? round2((contributionProfit / netSales) * 100) : 0;
    const costCoveragePct = totalLines > 0 ? round2(((totalLines - missingCostLines) / totalLines) * 100) : 100;

    return {
      customer_id: cust.id,
      customer_name: cust.business_name,
      invoice_count: custInvs.length,
      delivery_count: delCountByCustomer.get(cust.id) ?? 0,
      net_sales: netSales,
      cogs,
      gross_profit: grossProfit,
      gross_margin_pct: grossMarginPct,
      direct_expenses: directExpenses,
      contribution_profit: contributionProfit,
      contribution_margin_pct: contributionMarginPct,
      missing_cost_lines: missingCostLines,
      cost_coverage_pct: costCoveragePct,
      is_estimated: missingCostLines > 0,
    };
  });

  const netSales = round2(rows.reduce((s, r) => s + r.net_sales, 0));
  const cogs = round2(rows.reduce((s, r) => s + r.cogs, 0));
  const grossProfit = round2(netSales - cogs);
  const directExpenses = round2(rows.reduce((s, r) => s + r.direct_expenses, 0));
  const contributionProfit = round2(grossProfit - directExpenses);

  return {
    rows: rows.sort((a, b) => b.contribution_profit - a.contribution_profit),
    totals: {
      netSales,
      cogs,
      grossProfit,
      grossMarginPct: netSales > 0 ? round2((grossProfit / netSales) * 100) : 0,
      directExpenses,
      contributionProfit,
      contributionMarginPct: netSales > 0 ? round2((contributionProfit / netSales) * 100) : 0,
      profitableCustomers: rows.filter((r) => r.contribution_profit > 0).length,
      lossMakingCustomers: rows.filter((r) => r.contribution_profit < 0).length,
      missingCostRecords: rows.reduce((s, r) => s + r.missing_cost_lines, 0),
    },
  };
}

// ============================================================================
// 5. E-WAY BILL VALIDATION & NIC BULK JSON BUILDER
// ============================================================================

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
export const VEHICLE_REGEX = /^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$/;

export function getEWayBillThreshold(stateCode: string, isInterState: boolean): number {
  if (isInterState) return 50000;
  // Common state intra-state thresholds (versioned/configurable)
  const higherThresholdStates = new Set(['07', '27', '10']); // Delhi, Maharashtra, Bihar
  return higherThresholdStates.has(stateCode) ? 100000 : 50000;
}

export function validateEWayBill(ewb: Partial<EWayBill>): string[] {
  const errors: string[] = [];
  if (!ewb.doc_number?.trim()) errors.push('Document number is required.');
  if (!ewb.doc_date) errors.push('Document date is required.');
  if (ewb.supplier_gstin && !GSTIN_REGEX.test(ewb.supplier_gstin.toUpperCase())) {
    errors.push('Supplier GSTIN format is invalid.');
  }
  if (ewb.recipient_gstin && ewb.recipient_gstin !== 'URP' && !GSTIN_REGEX.test(ewb.recipient_gstin.toUpperCase())) {
    errors.push('Recipient GSTIN format is invalid (use URP for unregistered).');
  }
  if (!/^[0-9]{6}$/.test(ewb.from_pincode ?? '')) errors.push('From PIN code must be 6 digits.');
  if (!/^[0-9]{6}$/.test(ewb.to_pincode ?? '')) errors.push('To PIN code must be 6 digits.');
  if ((ewb.distance_km ?? 0) < 0 || (ewb.distance_km ?? 0) > 4000) {
    errors.push('Distance must be between 0 and 4000 km.');
  }
  if (ewb.transport_mode === '1' && !ewb.vehicle_number && !ewb.transporter_id) {
    errors.push('Road transport requires Vehicle Number or Transporter ID.');
  }
  if (ewb.vehicle_number) {
    const clean = ewb.vehicle_number.replace(/\s+/g, '').toUpperCase();
    if (!VEHICLE_REGEX.test(clean) && !clean.startsWith('TM')) {
      errors.push('Vehicle number format is invalid (e.g., DL01AB1234).');
    }
  }
  if (ewb.doc_date) {
    const diff = Math.floor((Date.now() - new Date(`${ewb.doc_date}T00:00:00`).getTime()) / 86400000);
    if (diff > 180) errors.push('Document date cannot be older than 180 days per NIC rules.');
  }
  return errors;
}

export function buildEWayBillBulkJSON(
  bills: EWayBill[],
  tenant: Tenant,
  customers: SupplierCustomer[],
  invoices: Invoice[]
) {
  return {
    version: '1.0.0621',
    billLists: bills.map((b) => {
      const cust = customers.find((c) => c.id === b.customer_id);
      const inv = invoices.find((i) => i.id === b.source_id);
      return {
        supplyType: b.supply_type,
        subSupplyType: b.sub_supply_type,
        docType: b.doc_type,
        docNo: b.doc_number,
        docDate: formatDMYSlash(b.doc_date),
        fromGstin: (b.supplier_gstin || tenant.gstin || '').toUpperCase(),
        fromTrdName: tenant.name,
        fromAddr1: tenant.address,
        fromPlace: tenant.city,
        fromPincode: Number(b.from_pincode),
        fromStateCode: Number(tenant.state_code),
        toGstin: (b.recipient_gstin || 'URP').toUpperCase(),
        toTrdName: cust?.business_name ?? 'Customer',
        toAddr1: cust?.billing_address ?? '',
        toPlace: cust?.city ?? '',
        toPincode: Number(b.to_pincode),
        toStateCode: Number(cust?.state_code ?? tenant.state_code),
        totalValue: round2(inv?.taxable_amount ?? b.total_value),
        cgstValue: round2(inv?.cgst_amount ?? 0),
        sgstValue: round2(inv?.sgst_amount ?? 0),
        igstValue: round2(inv?.igst_amount ?? 0),
        cessValue: round2(inv?.cess_amount ?? 0),
        totInvValue: round2(inv?.grand_total ?? b.total_value),
        transMode: b.transport_mode,
        transDistance: String(b.distance_km),
        transporterName: b.transporter_name ?? '',
        transporterId: b.transporter_id ?? '',
        transDocNo: b.trans_doc_no ?? '',
        transDocDate: b.trans_doc_date ? formatDMYSlash(b.trans_doc_date) : '',
        vehicleNo: (b.vehicle_number ?? '').replace(/\s+/g, '').toUpperCase(),
        vehicleType: b.vehicle_type,
        itemList: (inv?.items ?? []).map((it, idx) => ({
          itemNo: idx + 1,
          productName: it.product_name,
          productDesc: it.product_name,
          hsnCode: Number(it.hsn_sac_code || 0),
          quantity: it.quantity,
          qtyUnit: it.unit_code,
          taxableAmount: round2(it.taxable_amount),
          sgstRate: inv?.is_inter_state ? 0 : round2(it.gst_rate_pct / 2),
          cgstRate: inv?.is_inter_state ? 0 : round2(it.gst_rate_pct / 2),
          igstRate: inv?.is_inter_state ? round2(it.gst_rate_pct) : 0,
        })),
      };
    }),
  };
}

// ============================================================================
// 6. GSTR-1 CLASSIFICATION, VALIDATION & JSON BUILDER
// ============================================================================

export interface GSTR1ValidationError {
  severity: 'error' | 'warning';
  invoice_id?: string;
  invoice_number: string;
  customer_name: string;
  field: string;
  current_value: string;
  description: string;
  suggestion: string;
}

export interface GSTR1HSNRow {
  num: number;
  hsn_sc: string;
  desc: string;
  uqc: string;
  qty: number;
  val: number;
  txval: number;
  iamt: number;
  camt: number;
  samt: number;
  csamt: number;
  rt: number;
}

export interface GSTR1Report {
  taxPeriod: string; // YYYY-MM
  fp: string; // MMYYYY
  b2b: Invoice[];
  b2cl: Invoice[];
  b2cs: Invoice[];
  nilExemptNonGst: Invoice[];
  cdnr: CreditNote[];
  cdnur: CreditNote[];
  debitNotesReg: DebitNote[];
  hsnB2B: GSTR1HSNRow[];
  hsnB2C: GSTR1HSNRow[];
  docsIssued: { from: string; to: string; total: number; cancelled: number };
  validationErrors: GSTR1ValidationError[];
  totals: {
    totalOutwardSupplies: number;
    taxableTurnover: number;
    b2bSales: number;
    b2clSales: number;
    b2csSales: number;
    exemptNilSales: number;
    creditNotes: number;
    debitNotes: number;
    cgst: number;
    sgst: number;
    igst: number;
    cess: number;
    totalTax: number;
    invalidRecords: number;
    missingHsnCount: number;
  };
  gstJson: Record<string, unknown>;
}

export function buildGSTR1Report(params: {
  tenant: Tenant;
  customers: SupplierCustomer[];
  invoices: Invoice[];
  creditNotes: CreditNote[];
  debitNotes: DebitNote[];
  taxPeriod: string; // YYYY-MM
  b2clThreshold?: number;
  requiredHsnDigits?: 4 | 6;
}): GSTR1Report {
  const {
    tenant,
    customers,
    invoices,
    creditNotes,
    debitNotes,
    taxPeriod,
    b2clThreshold = 250000,
    requiredHsnDigits = 4,
  } = params;

  const [yyyy, mm] = taxPeriod.split('-');
  const fp = `${mm ?? '01'}${yyyy ?? '2026'}`;

  const periodInvoices = invoices.filter(
    (i) => i.invoice_date.startsWith(taxPeriod) && i.status !== 'draft'
  );
  const activeInvoices = periodInvoices.filter((i) => i.status !== 'reversed');
  const cancelledInvoices = periodInvoices.filter((i) => i.status === 'reversed');

  const b2b: Invoice[] = [];
  const b2cl: Invoice[] = [];
  const b2cs: Invoice[] = [];
  const nilExemptNonGst: Invoice[] = [];
  const validationErrors: GSTR1ValidationError[] = [];
  const seenNumbers = new Set<string>();
  let missingHsnCount = 0;

  if (!tenant.gstin || !GSTIN_REGEX.test(tenant.gstin.toUpperCase())) {
    validationErrors.push({
      severity: 'error',
      invoice_number: 'SUPPLIER',
      customer_name: tenant.name,
      field: 'Supplier GSTIN',
      current_value: tenant.gstin || '(empty)',
      description: 'Supplier GSTIN is missing or invalid format.',
      suggestion: 'Update valid 15-character GSTIN in Business Settings.',
    });
  }

  for (const inv of activeInvoices) {
    const cust = customers.find((c) => c.id === inv.customer_id);
    const custName = cust?.business_name ?? 'Customer';
    const hasValidGstin = Boolean(cust?.gstin && GSTIN_REGEX.test(cust.gstin.toUpperCase()));

    if (seenNumbers.has(inv.invoice_number)) {
      validationErrors.push({
        severity: 'error',
        invoice_id: inv.id,
        invoice_number: inv.invoice_number,
        customer_name: custName,
        field: 'Invoice Number',
        current_value: inv.invoice_number,
        description: 'Duplicate invoice number detected in tax period.',
        suggestion: 'Ensure every invoice has a unique sequential number.',
      });
    }
    seenNumbers.add(inv.invoice_number);

    if (cust?.gstin && !hasValidGstin) {
      validationErrors.push({
        severity: 'error',
        invoice_id: inv.id,
        invoice_number: inv.invoice_number,
        customer_name: custName,
        field: 'Customer GSTIN',
        current_value: cust.gstin,
        description: 'Customer GSTIN format is invalid.',
        suggestion: 'Correct the 15-char GSTIN on the customer master.',
      });
    }

    // Check tax consistency
    if (inv.is_inter_state && (inv.cgst_amount > 0 || inv.sgst_amount > 0)) {
      validationErrors.push({
        severity: 'error',
        invoice_id: inv.id,
        invoice_number: inv.invoice_number,
        customer_name: custName,
        field: 'Tax Type',
        current_value: `CGST ${inv.cgst_amount} / SGST ${inv.sgst_amount}`,
        description: 'Inter-state supply must charge IGST, not CGST/SGST.',
        suggestion: 'Verify Place of Supply state code.',
      });
    }

    // Check HSN codes
    for (const it of inv.items) {
      const hsn = (it.hsn_sac_code ?? '').trim();
      if (!hsn || hsn.length < requiredHsnDigits) {
        missingHsnCount += 1;
        validationErrors.push({
          severity: 'warning',
          invoice_id: inv.id,
          invoice_number: inv.invoice_number,
          customer_name: custName,
          field: 'HSN/SAC',
          current_value: hsn || '(missing)',
          description: `${it.product_name} requires at least ${requiredHsnDigits}-digit HSN/SAC.`,
          suggestion: 'Add valid HSN/SAC code in Product Master.',
        });
      }
    }

    const isNilExempt =
      inv.supply_category === 'exempt' ||
      inv.supply_category === 'nil_rated' ||
      inv.supply_category === 'non_gst' ||
      (inv.cgst_amount === 0 && inv.sgst_amount === 0 && inv.igst_amount === 0);

    if (isNilExempt && !hasValidGstin) {
      nilExemptNonGst.push(inv);
    } else if (hasValidGstin) {
      b2b.push(inv);
    } else if (inv.is_inter_state && inv.grand_total > b2clThreshold) {
      b2cl.push(inv);
    } else {
      b2cs.push(inv);
    }
  }

  // Table 12A (B2B HSN) & 12B (B2C HSN)
  const buildHsn = (sourceInvs: Invoice[]): GSTR1HSNRow[] => {
    const map = new Map<string, GSTR1HSNRow>();
    for (const inv of sourceInvs) {
      for (const it of inv.items) {
        const hsn = (it.hsn_sac_code || '0000').trim();
        const key = `${hsn}|${it.unit_code}|${it.gst_rate_pct}`;
        const cur = map.get(key) ?? {
          num: 0,
          hsn_sc: hsn,
          desc: it.product_name.slice(0, 30),
          uqc: it.unit_code,
          qty: 0,
          val: 0,
          txval: 0,
          iamt: 0,
          camt: 0,
          samt: 0,
          csamt: 0,
          rt: it.gst_rate_pct,
        };
        cur.qty = round4(cur.qty + it.quantity);
        cur.val = round2(cur.val + it.line_total);
        cur.txval = round2(cur.txval + it.taxable_amount);
        cur.iamt = round2(cur.iamt + it.igst_amount);
        cur.camt = round2(cur.camt + it.cgst_amount);
        cur.samt = round2(cur.samt + it.sgst_amount);
        map.set(key, cur);
      }
    }
    return Array.from(map.values()).map((r, i) => ({ ...r, num: i + 1 }));
  };

  const hsnB2B = buildHsn(b2b);
  const hsnB2C = buildHsn([...b2cl, ...b2cs, ...nilExemptNonGst]);

  const periodCN = creditNotes.filter((c) => c.note_date.startsWith(taxPeriod) && c.status === 'posted');
  const periodDN = debitNotes.filter((d) => d.note_date.startsWith(taxPeriod) && d.status === 'posted');
  const cdnr = periodCN.filter((c) => {
    const cust = customers.find((x) => x.id === c.customer_id);
    return Boolean(cust?.gstin && GSTIN_REGEX.test(cust.gstin.toUpperCase()));
  });
  const cdnur = periodCN.filter((c) => !cdnr.includes(c));
  const debitNotesReg = periodDN.filter((d) => {
    const cust = customers.find((x) => x.id === d.customer_id);
    return Boolean(cust?.gstin && GSTIN_REGEX.test(cust.gstin.toUpperCase()));
  });

  const sortedNumbers = periodInvoices.map((i) => i.invoice_number).sort();
  const docsIssued = {
    from: sortedNumbers[0] ?? '—',
    to: sortedNumbers[sortedNumbers.length - 1] ?? '—',
    total: periodInvoices.length,
    cancelled: cancelledInvoices.length,
  };

  const sumTaxable = (arr: Invoice[]) => round2(arr.reduce((s, i) => s + i.taxable_amount, 0));
  const cgst = round2(activeInvoices.reduce((s, i) => s + i.cgst_amount, 0));
  const sgst = round2(activeInvoices.reduce((s, i) => s + i.sgst_amount, 0));
  const igst = round2(activeInvoices.reduce((s, i) => s + i.igst_amount, 0));
  const cess = round2(activeInvoices.reduce((s, i) => s + (i.cess_amount ?? 0), 0));

  const totals = {
    totalOutwardSupplies: round2(activeInvoices.reduce((s, i) => s + i.grand_total, 0)),
    taxableTurnover: sumTaxable(activeInvoices),
    b2bSales: sumTaxable(b2b),
    b2clSales: sumTaxable(b2cl),
    b2csSales: sumTaxable(b2cs),
    exemptNilSales: sumTaxable(nilExemptNonGst),
    creditNotes: round2(periodCN.reduce((s, c) => s + c.total_amount, 0)),
    debitNotes: round2(periodDN.reduce((s, d) => s + d.total_amount, 0)),
    cgst,
    sgst,
    igst,
    cess,
    totalTax: round2(cgst + sgst + igst + cess),
    invalidRecords: new Set(validationErrors.filter((e) => e.severity === 'error').map((e) => e.invoice_number)).size,
    missingHsnCount,
  };

  // Official-style GSTR-1 JSON payload (Table 4 B2B, Table 5 B2CL, Table 7 B2CS, Table 12A/12B HSN, Table 13 Docs)
  const gstJson = {
    gstin: (tenant.gstin || '').toUpperCase(),
    fp,
    version: 'GST3.1.6',
    hash: 'hash',
    b2b: b2b.map((inv) => {
      const cust = customers.find((c) => c.id === inv.customer_id);
      return {
        ctin: (cust?.gstin ?? '').toUpperCase(),
        inv: [
          {
            inum: inv.invoice_number,
            idt: formatDMYSlash(inv.invoice_date).replace(/\//g, '-'),
            val: round2(inv.grand_total),
            pos: inv.place_of_supply_code,
            rchrg: inv.reverse_charge ? 'Y' : 'N',
            inv_typ: 'R',
            itms: inv.items.map((it, idx) => ({
              num: (idx + 1) * 100 + Math.round(it.gst_rate_pct),
              itm_det: {
                txval: round2(it.taxable_amount),
                rt: it.gst_rate_pct,
                iamt: round2(it.igst_amount),
                camt: round2(it.cgst_amount),
                samt: round2(it.sgst_amount),
                csamt: 0,
              },
            })),
          },
        ],
      };
    }),
    b2cl: b2cl.map((inv) => ({
      pos: inv.place_of_supply_code,
      inv: [
        {
          inum: inv.invoice_number,
          idt: formatDMYSlash(inv.invoice_date).replace(/\//g, '-'),
          val: round2(inv.grand_total),
          itms: inv.items.map((it, idx) => ({
            num: (idx + 1) * 100 + Math.round(it.gst_rate_pct),
            itm_det: {
              txval: round2(it.taxable_amount),
              rt: it.gst_rate_pct,
              iamt: round2(it.igst_amount),
              csamt: 0,
            },
          })),
        },
      ],
    })),
    b2cs: b2cs.map((inv) => ({
      sply_ty: inv.is_inter_state ? 'INTER' : 'INTRA',
      pos: inv.place_of_supply_code,
      typ: 'OE',
      txval: round2(inv.taxable_amount),
      iamt: round2(inv.igst_amount),
      camt: round2(inv.cgst_amount),
      samt: round2(inv.sgst_amount),
      csamt: 0,
    })),
    hsn: {
      hsn_b2b: hsnB2B,
      hsn_b2c: hsnB2C,
    },
    doc_issue: {
      doc_det: [
        {
          doc_num: 1,
          docs: [
            {
              num: 1,
              from: docsIssued.from,
              to: docsIssued.to,
              totnum: docsIssued.total,
              cancel: docsIssued.cancelled,
              net_issue: docsIssued.total - docsIssued.cancelled,
            },
          ],
        },
      ],
    },
  };

  return {
    taxPeriod,
    fp,
    b2b,
    b2cl,
    b2cs,
    nilExemptNonGst,
    cdnr,
    cdnur,
    debitNotesReg,
    hsnB2B,
    hsnB2C,
    docsIssued,
    validationErrors,
    totals,
    gstJson,
  };
}
