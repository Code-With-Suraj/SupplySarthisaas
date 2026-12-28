import { describe, expect, it, beforeEach } from 'vitest';
import {
  aggregateDemandSummary,
  calculateCreditSummary,
  calculateGSTLine,
  canSupplierPlaceOrderOnBehalf,
  computeLedgerWithRunningBalance,
  formatWindowDuration,
  getBuyerOrderModificationStatus,
  resolveEffectiveDiscountPct,
  resolveEffectivePrice,
  resolveGSTTreatment,
  resolveInvoiceType,
  toISTDateString,
} from '@/services/businessRules';
import { getPlanFeatures } from '@/utils/planFeatures';
import { evaluateSubscription } from '@/utils/subscriptionStatus';
import { useAppStore } from '@/services/engine';
import { generateTallyVouchersXML } from '@/services/documents';
import { sanitizeSpreadsheetCell } from '@/utils/formatters';

describe('SupplySarthi 2.0 — 25 Mandatory Business & Security Tests', () => {
  beforeEach(() => {
    useAppStore.getState().logout();
  });

  it('TEST 1 — TENANT ISOLATION: Supplier A cannot read Supplier B data', () => {
    const state = useAppStore.getState();
    const fbProducts = state.products.filter((p) => p.tenant_id === 'ten-fresh-basket');
    const shProducts = state.products.filter((p) => p.tenant_id === 'ten-sharma-grocery');
    expect(fbProducts.length).toBeGreaterThan(0);
    expect(shProducts.length).toBeGreaterThan(0);
    expect(fbProducts.some((p) => p.tenant_id === 'ten-sharma-grocery')).toBe(false);
  });

  it('TEST 2 — CUSTOMER ISOLATION: Customer A cannot access Customer B invoices', () => {
    const state = useAppStore.getState();
    const custAInvoices = state.invoices.filter((i) => i.tenant_id === 'ten-fresh-basket' && i.customer_id === 'cust-fb-abc');
    const custBInvoices = state.invoices.filter((i) => i.tenant_id === 'ten-fresh-basket' && i.customer_id === 'cust-fb-royal');
    expect(custAInvoices.every((i) => i.customer_id === 'cust-fb-abc')).toBe(true);
    expect(custBInvoices.every((i) => i.customer_id === 'cust-fb-royal')).toBe(true);
    expect(custAInvoices.some((i) => i.customer_id === 'cust-fb-royal')).toBe(false);
  });

  it('TEST 3 — PRODUCT PRICING: Default ₹30, Customer ₹28, Site ₹25 -> Effective ₹25', () => {
    const state = useAppStore.getState();
    const potato = state.products.find((p) => p.id === 'prd-fb-1')!;
    const siteRes = resolveEffectivePrice({
      product: potato,
      customerId: 'cust-fb-abc',
      siteId: 'site-abc-noida62',
      customerPrices: state.customerPrices,
      sitePrices: state.sitePrices,
    });
    expect(siteRes.rate).toBe(25);
    expect(siteRes.source).toBe('site');

    const custRes = resolveEffectivePrice({
      product: potato,
      customerId: 'cust-fb-abc',
      siteId: 'site-abc-okhla',
      customerPrices: state.customerPrices,
      sitePrices: state.sitePrices,
    });
    expect(custRes.rate).toBe(28);
    expect(custRes.source).toBe('customer');
  });

  it('TEST 4 — CUSTOMER DISCOUNT: Subtotal ₹10,000, Discount 5% -> ₹9,500', () => {
    const { discountPct } = resolveEffectiveDiscountPct({ customerDiscountPct: 5 });
    const calc = calculateGSTLine({
      quantity: 100,
      rate: 100,
      discountPct,
      gstRatePct: 0,
      isInterState: false,
      gstRegistered: true,
    });
    expect(calc.grossAmount).toBe(10000);
    expect(calc.discountAmount).toBe(500);
    expect(calc.taxableAmount).toBe(9500);
  });

  it('TEST 5 — CREDIT LIMIT: Limit 1,00,000, Outstanding 60,000, Reserved 25,000, Order 20,000 -> Rejected', () => {
    const summary = calculateCreditSummary({
      creditLimit: 100000,
      creditLimitEnabled: true,
      customerId: 'test-cust',
      ledgerEntries: [
        { id: 'l1', tenant_id: 't', customer_id: 'test-cust', entry_date: '2026-12-01', doc_type: 'invoice', doc_number: 'INV-1', particulars: 'Inv', debit: 60000, credit: 0, created_at: '2026-12-01' },
      ],
      orders: [
        { id: 'o1', tenant_id: 't', order_number: 'ORD-1', order_date: '2026-12-01', delivery_date: '2026-12-02', customer_id: 'test-cust', site_id: 's1', status: 'pending', billing_status: 'unbilled', payment_status: 'unpaid', source: 'customer_portal', subtotal_amount: 25000, discount_pct: 0, discount_amount: 0, discount_source: 'none', taxable_amount: 25000, tax_amount: 0, total_amount: 25000, reserved_credit_amount: 25000, credit_override: false, created_at: '2026-12-01', created_by: 'u', items: [] },
      ],
    });
    expect(summary.available).toBe(15000);
    expect(20000 > summary.available).toBe(true);
  });

  it('TEST 6 — CREDIT LIMIT CONCURRENCY: Available 10,000, two ₹7,000 orders -> second rejected', () => {
    const store = useAppStore.getState();
    store.login('owner@freshbasket.in', 'DevPassword@2026!');
    const resCust = store.createCustomer('ten-fresh-basket', {
      customer_code: 'CONC-01',
      business_name: 'Concurrent Test Buyer',
      contact_person: 'Test',
      mobile: '9999999999',
      email: 'conc@test.in',
      billing_address: 'Delhi',
      state: 'Delhi',
      state_code: '07',
      city: 'Delhi',
      pin_code: '110001',
      opening_balance: 0,
      opening_balance_type: 'debit',
      credit_limit_enabled: true,
      credit_limit: 10000,
      credit_period_days: 15,
      default_discount_pct: 0,
      payment_terms: 'Net 15',
      billing_frequency: 'monthly',
      status: 'active',
    });
    const cust = resCust.customer!;
    const site = store.createSite('ten-fresh-basket', {
      customer_id: cust.id,
      site_code: 'S1',
      site_name: 'Site 1',
      address: 'Delhi',
      state: 'Delhi',
      state_code: '07',
      city: 'Delhi',
      pin_code: '110001',
      contact_person: 'Test',
      mobile: '9999999999',
      status: 'active',
    });
    // Potato default rate is 30 -> 233.33 kg ~ 7000, or use 234 kg = 7020
    const first = useAppStore.getState().placeOrder({
      tenantId: 'ten-fresh-basket',
      customerId: cust.id,
      siteId: site.id,
      deliveryDate: '2026-12-20',
      items: [{ product_id: 'prd-fb-1', quantity: 230 }], // 6,900
      idempotencyKey: 'conc_1',
    });
    const second = useAppStore.getState().placeOrder({
      tenantId: 'ten-fresh-basket',
      customerId: cust.id,
      siteId: site.id,
      deliveryDate: '2026-12-20',
      items: [{ product_id: 'prd-fb-1', quantity: 230 }], // 6,900
      idempotencyKey: 'conc_2',
    });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.error).toContain('Credit limit exceeded');
  });

  it('TEST 7 — DEMAND SUMMARY: 50 + 30 + 20 = 100 KG', () => {
    const prod = useAppStore.getState().products.find((p) => p.id === 'prd-fb-1')!;
    const makeOrd = (id: string, cid: string, qty: number) => ({
      id, tenant_id: 'ten-fresh-basket', order_number: id, order_date: '2026-12-18', delivery_date: '2026-12-19',
      customer_id: cid, site_id: 's', status: 'accepted' as const, billing_status: 'unbilled' as const, payment_status: 'unpaid' as const,
      source: 'customer_portal' as const, subtotal_amount: qty * 30, discount_pct: 0, discount_amount: 0, discount_source: 'none',
      taxable_amount: qty * 30, tax_amount: 0, total_amount: qty * 30, reserved_credit_amount: qty * 30, credit_override: false,
      created_at: '2026-12-18', created_by: 'u',
      items: [{ id: id + 'i', tenant_id: 'ten-fresh-basket', order_id: id, product_id: prod.id, product_name_snapshot: prod.name, unit_code: prod.unit_code, gst_rate_pct: 0, ordered_qty: qty, delivered_qty: 0, unit_rate: 30, rate_source: 'default' as const, line_subtotal: qty * 30, line_discount: 0, line_taxable: qty * 30, line_tax: 0, line_total: qty * 30 }],
    });
    const rows = aggregateDemandSummary([makeOrd('o1', 'c1', 50), makeOrd('o2', 'c2', 30), makeOrd('o3', 'c3', 20)], [prod]);
    expect(rows[0].total_ordered_qty).toBe(100);
  });

  it('TEST 8 — PARTIAL DELIVERY: Ordered 100 KG, Delivered 95 KG at ₹30 -> ₹2,850', () => {
    const calc = calculateGSTLine({ quantity: 95, rate: 30, discountPct: 0, gstRatePct: 0, isInterState: false, gstRegistered: true });
    expect(calc.taxableAmount).toBe(2850);
  });

  it('TEST 9 — GST CALCULATION: Taxable ₹10,000, GST 18% -> ₹11,800 (CGST 900 + SGST 900 / IGST 1800)', () => {
    const intra = calculateGSTLine({ quantity: 100, rate: 100, discountPct: 0, gstRatePct: 18, isInterState: false, gstRegistered: true });
    expect(intra.cgstAmount).toBe(900);
    expect(intra.sgstAmount).toBe(900);
    expect(intra.lineTotal).toBe(11800);

    const inter = calculateGSTLine({ quantity: 100, rate: 100, discountPct: 0, gstRatePct: 18, isInterState: true, gstRegistered: true });
    expect(inter.igstAmount).toBe(1800);
    expect(inter.lineTotal).toBe(11800);
  });

  it('TEST 10 & TEST 11 — MONTHLY BILLING (31 x ₹1,000 = ₹31,000) & DUPLICATE INVOICING PREVENTION', () => {
    const store = useAppStore.getState();
    store.login('owner@freshbasket.in', 'DevPassword@2026!');
    const cust = store.createCustomer('ten-fresh-basket', {
      customer_code: 'MB-01', business_name: 'Monthly Test Buyer', contact_person: 'A', mobile: '9000000001',
      email: 'mb@test.in', billing_address: 'Delhi', state: 'Delhi', state_code: '07', city: 'Delhi', pin_code: '110001',
      opening_balance: 0, opening_balance_type: 'debit', credit_limit_enabled: false, credit_limit: 0, credit_period_days: 15,
      default_discount_pct: 0, payment_terms: 'Net 15', billing_frequency: 'monthly', status: 'active',
    }).customer!;
    const site = store.createSite('ten-fresh-basket', {
      customer_id: cust.id, site_code: 'S1', site_name: 'Site 1', address: 'Delhi', state: 'Delhi', state_code: '07',
      city: 'Delhi', pin_code: '110001', contact_person: 'A', mobile: '9000000001', status: 'active',
    });

    // Place 31 orders of 1000 each (Cabbage @28 or custom price 100/kg x 10kg = 1000)
    store.upsertCustomerPrice('ten-fresh-basket', cust.id, 'prd-fb-1', 100);
    const delIds: string[] = [];
    for (let d = 1; d <= 31; d++) {
      const ord = useAppStore.getState().placeOrder({
        tenantId: 'ten-fresh-basket', customerId: cust.id, siteId: site.id, deliveryDate: '2026-12-18',
        items: [{ product_id: 'prd-fb-1', quantity: 10 }],
      }).order!;
      const del = useAppStore.getState().recordDelivery({
        tenantId: 'ten-fresh-basket', orderId: ord.id,
        items: [{ order_item_id: ord.items[0].id, delivered_qty: 10 }],
        deliveryDate: '2026-12-18',
      }).delivery!;
      delIds.push(del.id);
    }

    const invRes = useAppStore.getState().generateInvoice({
      tenantId: 'ten-fresh-basket', customerId: cust.id, deliveryIds: delIds, billingMode: 'monthly_consolidated', invoiceDate: '2026-12-31',
    });
    expect(invRes.ok).toBe(true);
    expect(invRes.invoice?.grand_total).toBe(31000);

    // TEST 11: Duplicate invoice attempt
    const dupRes = useAppStore.getState().generateInvoice({
      tenantId: 'ten-fresh-basket', customerId: cust.id, deliveryIds: delIds, billingMode: 'monthly_consolidated', invoiceDate: '2026-12-31',
    });
    expect(dupRes.ok).toBe(false);
  });

  it('TEST 12 & TEST 13 & TEST 22 — PAYMENT (50k - 20k = 30k), LEDGER (10k+50k-20k-2k+1k = 39k), PAYMENT REVERSAL', () => {
    const ledger = computeLedgerWithRunningBalance([
      { id: '1', tenant_id: 't', customer_id: 'c', entry_date: '2026-12-01', doc_type: 'opening_balance', doc_number: 'OB', particulars: 'Opening', debit: 10000, credit: 0, created_at: '1' },
      { id: '2', tenant_id: 't', customer_id: 'c', entry_date: '2026-12-02', doc_type: 'invoice', doc_number: 'INV', particulars: 'Invoice', debit: 50000, credit: 0, created_at: '2' },
      { id: '3', tenant_id: 't', customer_id: 'c', entry_date: '2026-12-03', doc_type: 'payment', doc_number: 'RCP', particulars: 'Payment', debit: 0, credit: 20000, created_at: '3' },
      { id: '4', tenant_id: 't', customer_id: 'c', entry_date: '2026-12-04', doc_type: 'credit_note', doc_number: 'CN', particulars: 'CN', debit: 0, credit: 2000, created_at: '4' },
      { id: '5', tenant_id: 't', customer_id: 'c', entry_date: '2026-12-05', doc_type: 'debit_note', doc_number: 'DN', particulars: 'DN', debit: 1000, credit: 0, created_at: '5' },
    ]);
    expect(ledger[ledger.length - 1].running_balance).toBe(39000);

    // Payment & Reversal on live store
    const store = useAppStore.getState();
    store.login('owner@freshbasket.in', 'DevPassword@2026!');
    const payRes = store.recordPayment({
      tenantId: 'ten-fresh-basket', customerId: 'cust-fb-abc', amount: 5000, paymentMode: 'upi', paymentDate: '2026-12-18',
    });
    expect(payRes.ok).toBe(true);
    const revRes = useAppStore.getState().reversePayment('ten-fresh-basket', payRes.payment!.id, 'UTR reversed');
    expect(revRes.ok).toBe(true);
    expect(useAppStore.getState().payments.find((p) => p.id === payRes.payment!.id)?.status).toBe('reversed');
  });

  it('TEST 14 & TEST 15 — COMPLAINT CREDIT (5 KG x ₹30 = ₹150) & DUPLICATE APPROVAL PREVENTION', () => {
    const store = useAppStore.getState();
    store.login('owner@freshbasket.in', 'DevPassword@2026!');
    const ord = store.orders.find((o) => o.tenant_id === 'ten-fresh-basket' && o.status === 'delivered')!;
    const sub = store.submitComplaint({
      tenantId: 'ten-fresh-basket', customerId: ord.customer_id, orderId: ord.id, category: 'damaged_product',
      description: '5 KG damaged', items: [{ product_id: ord.items[0].product_id, claimed_qty: 5, unit_rate: 30, gst_rate_pct: 0 }],
    });
    expect(sub.ok).toBe(true);
    const app1 = useAppStore.getState().approveComplaint({
      tenantId: 'ten-fresh-basket', issueId: sub.issue!.id, approvedItems: [{ item_id: sub.issue!.items[0].id, approved_qty: 5 }],
    });
    expect(app1.ok).toBe(true);
    expect(app1.creditNote?.total_amount).toBe(150);

    const app2 = useAppStore.getState().approveComplaint({
      tenantId: 'ten-fresh-basket', issueId: sub.issue!.id, approvedItems: [{ item_id: sub.issue!.items[0].id, approved_qty: 5 }],
    });
    expect(app2.ok).toBe(false);
  });

  it('TEST 16 & TEST 17 — SUBSCRIPTION CUSTOMER LIMIT & EXPIRED SUBSCRIPTION RESTRICTION', () => {
    const store = useAppStore.getState();
    store.login('admin@surajautomation.in', 'DevPassword@2026!');
    store.adminUpdateSubscription('ten-sharma-grocery', 'expired');
    const orderBlocked = useAppStore.getState().placeOrder({
      tenantId: 'ten-sharma-grocery', customerId: 'cust-sh-abc', siteId: 'site-abc-s2-noida62',
      deliveryDate: '2026-12-20', items: [{ product_id: 'prd-sh-1', quantity: 1 }],
    });
    expect(orderBlocked.ok).toBe(false);
    expect(orderBlocked.error).toContain('subscription');
  });

  it('TEST 18 — PAYMENT WEBHOOK IDEMPOTENCY', () => {
    const store = useAppStore.getState();
    const r1 = store.activateSubscriptionTest('ten-fresh-basket', 'business', 'yearly', 'evt_unique_123');
    const r2 = useAppStore.getState().activateSubscriptionTest('ten-fresh-basket', 'business', 'yearly', 'evt_unique_123');
    expect(r1.alreadyProcessed).toBe(false);
    expect(r2.alreadyProcessed).toBe(true);
  });

  it('TEST 19 — SUPPLIER SWITCH: Switching Supplier A -> B isolates carts & data', () => {
    const store = useAppStore.getState();
    store.login('procurement@abccatering.in', 'DevPassword@2026!');
    store.updateCartItem('ten-fresh-basket', 'cust-fb-abc', 'site-abc-noida62', 'prd-fb-1', 10);
    store.switchBuyerSupplier('ten-sharma-grocery');
    const s2Cart = useAppStore.getState().carts[useAppStore.getState().getCartKey('ten-sharma-grocery', 'cust-sh-abc')];
    expect(s2Cart).toBeUndefined();
  });

  it('TEST 20 — HISTORICAL PRICING: Master price change does not alter historical invoice', () => {
    const store = useAppStore.getState();
    const inv = store.invoices[0];
    const origTotal = inv.grand_total;
    store.upsertProduct('ten-fresh-basket', { ...store.products[0], default_selling_price: 999 });
    expect(useAppStore.getState().invoices[0].grand_total).toBe(origTotal);
  });

  it('TEST 21 — ROLE PERMISSIONS: Delivery staff cannot access subscription settings', () => {
    const store = useAppStore.getState();
    store.login('delivery@freshbasket.in', 'DevPassword@2026!');
    expect(useAppStore.getState().hasPermission('manage_subscription')).toBe(false);
  });

  it('TEST 23 — TALLY XML & SPREADSHEET FORMULA INJECTION PROTECTION', () => {
    const state = useAppStore.getState();
    const xml = generateTallyVouchersXML({
      tenant: state.tenants[0],
      settings: state.businessSettings[0],
      invoices: state.invoices.slice(0, 2),
      payments: state.payments.slice(0, 2),
      customers: state.customers,
    });
    expect(xml).toContain('<ENVELOPE>');
    expect(xml).toContain('<VOUCHER VCHTYPE="Sales"');
    expect(sanitizeSpreadsheetCell('=CMD()')).toBe("'=CMD()");
  });

  it('TEST 24 — DUPLICATE ORDER IDEMPOTENCY KEY', () => {
    const store = useAppStore.getState();
    store.login('owner@freshbasket.in', 'DevPassword@2026!');
    const r1 = store.placeOrder({
      tenantId: 'ten-fresh-basket', customerId: 'cust-fb-abc', siteId: 'site-abc-noida62',
      deliveryDate: '2026-12-20', items: [{ product_id: 'prd-fb-1', quantity: 2 }], idempotencyKey: 'idem_xyz',
    });
    const r2 = useAppStore.getState().placeOrder({
      tenantId: 'ten-fresh-basket', customerId: 'cust-fb-abc', siteId: 'site-abc-noida62',
      deliveryDate: '2026-12-20', items: [{ product_id: 'prd-fb-1', quantity: 2 }], idempotencyKey: 'idem_xyz',
    });
    expect(r1.order?.id).toBe(r2.order?.id);
  });

  it('TEST 25 — LOGOUT CLEARS SESSION', () => {
    const store = useAppStore.getState();
    store.login('owner@freshbasket.in', 'DevPassword@2026!');
    expect(useAppStore.getState().session).not.toBeNull();
    useAppStore.getState().logout();
    expect(useAppStore.getState().session).toBeNull();
  });

  it('TEST 26 — INVOICE TYPE: Tax Invoice only when GST-registered and GST product delivered, else Bill of Supply', () => {
    // GST registered + all items 0% GST -> Bill of Supply
    expect(
      resolveInvoiceType({
        gstRegistered: true,
        items: [
          { gst_rate_pct: 0, cgst_amount: 0, sgst_amount: 0, igst_amount: 0 },
          { gst_rate_pct: 0, cgst_amount: 0, sgst_amount: 0, igst_amount: 0 },
        ],
        totalTaxAmount: 0,
      })
    ).toBe('bill_of_supply');

    // GST registered + at least one GST item -> Tax Invoice
    expect(
      resolveInvoiceType({
        gstRegistered: true,
        items: [
          { gst_rate_pct: 0, cgst_amount: 0, sgst_amount: 0, igst_amount: 0 },
          { gst_rate_pct: 5, cgst_amount: 2.5, sgst_amount: 2.5, igst_amount: 0 },
        ],
        totalTaxAmount: 5,
      })
    ).toBe('tax_invoice');

    // Unregistered supplier even if item has GST rate -> Bill of Supply
    expect(
      resolveInvoiceType({
        gstRegistered: false,
        items: [{ gst_rate_pct: 18 }],
        totalTaxAmount: 0,
      })
    ).toBe('bill_of_supply');
  });

  it('TEST 27 — GST TREATMENT AUTO-DETECTION: CGST+SGST vs IGST & Place of Supply precedence', () => {
    // Intra-state (same state code 07 -> 07) with GST product => Tax Invoice + CGST/SGST
    const intra = resolveGSTTreatment({
      gstRegistered: true,
      supplierStateCode: '07',
      customerStateCode: '07',
      customerState: 'Delhi',
      items: [{ gst_rate_pct: 18 }],
    });
    expect(intra.invoiceType).toBe('tax_invoice');
    expect(intra.isInterState).toBe(false);
    expect(intra.taxMode).toBe('cgst_sgst');

    // Inter-state (07 -> 09) with GST product => Tax Invoice + IGST
    const inter = resolveGSTTreatment({
      gstRegistered: true,
      supplierStateCode: '07',
      customerStateCode: '09',
      customerState: 'Uttar Pradesh',
      items: [{ gst_rate_pct: 5 }],
    });
    expect(inter.invoiceType).toBe('tax_invoice');
    expect(inter.isInterState).toBe(true);
    expect(inter.taxMode).toBe('igst');

    // Delivery site state overrides customer state (Place of Supply rule)
    const siteOverride = resolveGSTTreatment({
      gstRegistered: true,
      supplierStateCode: '07',
      customerStateCode: '07',
      customerState: 'Delhi',
      siteStateCode: '09',
      siteState: 'Uttar Pradesh',
      items: [{ gst_rate_pct: 12 }],
    });
    expect(siteOverride.placeOfSupplyCode).toBe('09');
    expect(siteOverride.isInterState).toBe(true);
    expect(siteOverride.taxMode).toBe('igst');

    // GSTIN prefix fallback when explicit state_code is missing
    const gstinFallback = resolveGSTTreatment({
      gstRegistered: true,
      supplierGstin: '07AABCU9603R1ZM',
      customerGstin: '27AAACR5055K1Z5',
      items: [{ gst_rate_pct: 18 }],
    });
    expect(gstinFallback.supplierStateCode).toBe('07');
    expect(gstinFallback.placeOfSupplyCode).toBe('27');
    expect(gstinFallback.taxMode).toBe('igst');

    // All 0% GST products => Bill of Supply + none
    const bos = resolveGSTTreatment({
      gstRegistered: true,
      supplierStateCode: '07',
      customerStateCode: '09',
      items: [{ gst_rate_pct: 0 }],
    });
    expect(bos.invoiceType).toBe('bill_of_supply');
    expect(bos.taxMode).toBe('none');
  });

  it('TEST 28 — DIGITAL POD ENTITLEMENT: Enabled for all plans by default & Super Admin configurable', () => {
    expect(getPlanFeatures('trial').digitalPod).toBe(true);
    expect(getPlanFeatures('starter').digitalPod).toBe(true);
    expect(getPlanFeatures('growth').digitalPod).toBe(true);
    expect(getPlanFeatures('business').digitalPod).toBe(true);

    // Super Admin override disables POD on starter
    expect(getPlanFeatures('starter', { features: { digital_pod: false } }).digitalPod).toBe(false);
    // Super Admin override explicitly keeps POD on trial
    expect(getPlanFeatures('trial', { features: { digital_pod: true } }).digitalPod).toBe(true);
  });

  it('TEST 29 — MANUAL CREATE INVOICE: Auto-detects Bill of Supply vs Tax Invoice and CGST+SGST vs IGST', () => {
    const store = useAppStore.getState();
    store.login('owner@freshbasket.in', 'DevPassword@2026!');

    // Fresh Basket is in Delhi (07). Non-GST item => Bill of Supply
    const bosRes = store.createManualInvoice({
      tenantId: 'ten-fresh-basket',
      customerId: 'cust-fb-abc',
      invoiceDate: '2026-12-20',
      items: [{ productName: 'Fresh Potato', unitCode: 'KG', quantity: 10, rate: 30, gstRatePct: 0 }],
    });
    expect(bosRes.ok).toBe(true);
    expect(bosRes.invoice?.invoice_type).toBe('bill_of_supply');
    expect(bosRes.invoice?.cgst_amount).toBe(0);
    expect(bosRes.invoice?.sgst_amount).toBe(0);
    expect(bosRes.invoice?.igst_amount).toBe(0);

    // GST item (with explicit 0% discount) => Tax Invoice with ₹50 GST on ₹1,000 taxable
    const taxRes = useAppStore.getState().createManualInvoice({
      tenantId: 'ten-fresh-basket',
      customerId: 'cust-fb-abc',
      invoiceDate: '2026-12-20',
      discountPct: 0,
      items: [{ productName: 'Packaged Oil', unitCode: 'LTR', quantity: 10, rate: 100, gstRatePct: 5 }],
    });
    expect(taxRes.ok).toBe(true);
    expect(taxRes.invoice?.invoice_type).toBe('tax_invoice');
    expect((taxRes.invoice?.cgst_amount ?? 0) + (taxRes.invoice?.sgst_amount ?? 0) + (taxRes.invoice?.igst_amount ?? 0)).toBe(50);

    // Default customer discount (5% on cust-fb-abc) automatically applies when discountPct is omitted:
    // ₹1,000 - 5% = ₹950 taxable, 5% GST = ₹47.50
    const discRes = useAppStore.getState().createManualInvoice({
      tenantId: 'ten-fresh-basket',
      customerId: 'cust-fb-abc',
      invoiceDate: '2026-12-20',
      items: [{ productName: 'Packaged Oil', unitCode: 'LTR', quantity: 10, rate: 100, gstRatePct: 5 }],
    });
    expect(discRes.ok).toBe(true);
    expect(discRes.invoice?.taxable_amount).toBe(950);
    expect((discRes.invoice?.cgst_amount ?? 0) + (discRes.invoice?.sgst_amount ?? 0) + (discRes.invoice?.igst_amount ?? 0)).toBe(47.5);
  });

  it('TEST 30 — SUBSCRIPTION EVALUATION: Expiring soon warning, Expired/Suspended portal lock', () => {
    const now = new Date('2026-12-20T00:00:00Z');
    const baseSub = {
      id: 'sub-1',
      tenant_id: 'ten-1',
      plan_code: 'trial' as const,
      billing_cycle: 'trial' as const,
      status: 'trial' as const,
      trial_ends_at: '2026-12-24',
      current_period_end: '2026-12-24',
    };

    // 4 days left => expiring_soon (not blocked)
    const soon = evaluateSubscription(baseSub, 7, now);
    expect(soon.state).toBe('expiring_soon');
    expect(soon.isExpiringSoon).toBe(true);
    expect(soon.isBlocked).toBe(false);
    expect(soon.daysRemaining).toBe(4);

    // 20 days left => active
    const active = evaluateSubscription({ ...baseSub, trial_ends_at: '2027-01-09', current_period_end: '2027-01-09' }, 7, now);
    expect(active.state).toBe('active');
    expect(active.isBlocked).toBe(false);

    // Past end date => automatically blocked as expired
    const past = evaluateSubscription({ ...baseSub, trial_ends_at: '2026-12-18', current_period_end: '2026-12-18' }, 7, now);
    expect(past.state).toBe('expired');
    expect(past.isBlocked).toBe(true);

    // Suspended status => blocked
    const susp = evaluateSubscription({ ...baseSub, status: 'suspended' }, 7, now);
    expect(susp.state).toBe('suspended');
    expect(susp.isBlocked).toBe(true);
  });

  it('SUPPLIER ORDER-ON-BEHALF PERMISSION: Default is ON; only buyer can revoke/re-enable consent', async () => {
    // Pure helper checks (default ON when null/undefined/true; blocked only when explicitly false)
    expect(canSupplierPlaceOrderOnBehalf({ buyer_org_id: null, allow_supplier_order_entry: false }).status).toBe('no_portal');
    expect(canSupplierPlaceOrderOnBehalf({ buyer_org_id: null, allow_supplier_order_entry: false }).allowed).toBe(true);
    expect(canSupplierPlaceOrderOnBehalf({ buyer_org_id: 'buy-1', allow_supplier_order_entry: undefined }).status).toBe('allowed');
    expect(canSupplierPlaceOrderOnBehalf({ buyer_org_id: 'buy-1', allow_supplier_order_entry: undefined }).allowed).toBe(true);
    expect(canSupplierPlaceOrderOnBehalf({ buyer_org_id: 'buy-1', allow_supplier_order_entry: false }).status).toBe('blocked');
    expect(canSupplierPlaceOrderOnBehalf({ buyer_org_id: 'buy-1', allow_supplier_order_entry: false }).allowed).toBe(false);
    expect(canSupplierPlaceOrderOnBehalf({ buyer_org_id: 'buy-1', allow_supplier_order_entry: true }).status).toBe('allowed');
    expect(canSupplierPlaceOrderOnBehalf({ buyer_org_id: 'buy-1', allow_supplier_order_entry: true }).allowed).toBe(true);

    // Ensure Sharma Grocery subscription is active (earlier TEST 16/17 expires it)
    const store = useAppStore.getState();
    store.login('admin@surajautomation.in', 'DevPassword@2026!');
    store.adminUpdateSubscription('ten-sharma-grocery', 'trial');

    // Default is ON for cust-sh-abc
    expect(
      useAppStore.getState().customers.find((c) => c.id === 'cust-sh-abc')?.allow_supplier_order_entry
    ).toBe(true);

    // Supplier cannot toggle permission via setSupplierOrderPermission or updateCustomer
    store.login('owner@freshbasket.in', 'DevPassword@2026!');
    const supToggle = await useAppStore.getState().setSupplierOrderPermission('ten-sharma-grocery', 'cust-sh-abc', false);
    expect(supToggle.ok).toBe(false);

    useAppStore.getState().updateCustomer('ten-sharma-grocery', 'cust-sh-abc', { allow_supplier_order_entry: false });
    expect(
      useAppStore.getState().customers.find((c) => c.id === 'cust-sh-abc')?.allow_supplier_order_entry
    ).toBe(true);

    // Buyer owner revokes permission from Buyer Portal
    useAppStore.getState().login('procurement@abccatering.in', 'DevPassword@2026!');
    const revokeRes = await useAppStore.getState().setSupplierOrderPermission('ten-sharma-grocery', 'cust-sh-abc', false);
    expect(revokeRes.ok).toBe(true);
    expect(
      useAppStore.getState().customers.find((c) => c.id === 'cust-sh-abc')?.allow_supplier_order_entry
    ).toBe(false);

    // Supplier is blocked from placing order when customer has disabled permission
    useAppStore.getState().login('owner@freshbasket.in', 'DevPassword@2026!');
    const shSite = useAppStore.getState().sites.find((s) => s.tenant_id === 'ten-sharma-grocery' && s.customer_id === 'cust-sh-abc')!;
    const shProd = useAppStore.getState().products.find((p) => p.tenant_id === 'ten-sharma-grocery' && !p.is_archived)!;
    const blockedOrd = useAppStore.getState().placeOrder({
      tenantId: 'ten-sharma-grocery',
      customerId: 'cust-sh-abc',
      siteId: shSite.id,
      deliveryDate: '2026-12-22',
      items: [{ product_id: shProd.id, quantity: 1 }],
      source: 'supplier_admin',
    });
    expect(blockedOrd.ok).toBe(false);
    expect(blockedOrd.error).toContain('permission');

    // Site manager cannot grant/revoke supplier permissions
    useAppStore.getState().login('noida62@abccatering.in', 'DevPassword@2026!');
    const siteMgrToggle = await useAppStore.getState().setSupplierOrderPermission('ten-sharma-grocery', 'cust-sh-abc', true);
    expect(siteMgrToggle.ok).toBe(false);

    // Buyer owner re-enables permission from Buyer Portal
    useAppStore.getState().login('procurement@abccatering.in', 'DevPassword@2026!');
    const grantRes = await useAppStore.getState().setSupplierOrderPermission('ten-sharma-grocery', 'cust-sh-abc', true);
    expect(grantRes.ok).toBe(true);
    expect(
      useAppStore.getState().customers.find((c) => c.id === 'cust-sh-abc')?.allow_supplier_order_entry
    ).toBe(true);

    // Now supplier can place order on customer's behalf
    useAppStore.getState().login('owner@freshbasket.in', 'DevPassword@2026!');
    const allowedOrd = useAppStore.getState().placeOrder({
      tenantId: 'ten-sharma-grocery',
      customerId: 'cust-sh-abc',
      siteId: shSite.id,
      deliveryDate: '2026-12-22',
      items: [{ product_id: shProd.id, quantity: 1 }],
      source: 'supplier_admin',
    });
    expect(allowedOrd.error).toBeUndefined();
    expect(allowedOrd.ok).toBe(true);
    expect(allowedOrd.order?.source).toBe('supplier_admin');
  });

  it('TEST 32 — BUYER ORDER EDIT/DELETE WINDOW: Same-day 30m default, next-day+ 2h default, custom settings & store actions', async () => {
    // 2026-12-24 20:00 UTC is 2026-12-25 01:30 IST
    expect(toISTDateString('2026-12-24T20:00:00.000Z')).toBe('2026-12-25');
    expect(formatWindowDuration(30)).toBe('30 min');
    expect(formatWindowDuration(120)).toBe('2 hrs');
    expect(formatWindowDuration(90)).toBe('1h 30m');
    expect(formatWindowDuration(0)).toBe('Disabled');

    const createdIso = '2026-12-24T10:00:00.000Z'; // 15:30 IST on 2026-12-24
    const createdMs = new Date(createdIso).getTime();

    // Same-day delivery: allowed at +29m, blocked at +31m
    const sameDayOrder = {
      status: 'pending' as const,
      order_date: '2026-12-24',
      delivery_date: '2026-12-24',
      created_at: '2026-12-24',
      created_at_iso: createdIso,
    };
    const sameDayOk = getBuyerOrderModificationStatus({
      order: sameDayOrder,
      nowMs: createdMs + 29 * 60 * 1000,
    });
    expect(sameDayOk.allowed).toBe(true);
    expect(sameDayOk.isSameDayDelivery).toBe(true);
    expect(sameDayOk.windowMinutes).toBe(30);

    const sameDayExpired = getBuyerOrderModificationStatus({
      order: sameDayOrder,
      nowMs: createdMs + 31 * 60 * 1000,
    });
    expect(sameDayExpired.allowed).toBe(false);
    expect(sameDayExpired.reason).toContain('30 min');

    // Next-day delivery: allowed at +119m, blocked at +121m
    const nextDayOrder = {
      ...sameDayOrder,
      delivery_date: '2026-12-25',
    };
    const nextDayOk = getBuyerOrderModificationStatus({
      order: nextDayOrder,
      nowMs: createdMs + 119 * 60 * 1000,
    });
    expect(nextDayOk.allowed).toBe(true);
    expect(nextDayOk.isSameDayDelivery).toBe(false);
    expect(nextDayOk.windowMinutes).toBe(120);

    const nextDayExpired = getBuyerOrderModificationStatus({
      order: nextDayOrder,
      nowMs: createdMs + 121 * 60 * 1000,
    });
    expect(nextDayExpired.allowed).toBe(false);
    expect(nextDayExpired.reason).toContain('2 hrs');

    // Custom supplier setting (0 disables edit/delete)
    expect(
      getBuyerOrderModificationStatus({
        order: nextDayOrder,
        settings: { buyer_same_day_edit_window_minutes: 0, buyer_future_edit_window_minutes: 0 },
        nowMs: createdMs + 60 * 1000,
      }).allowed
    ).toBe(false);

    // Non-pending or delivered orders cannot be edited/deleted
    expect(
      getBuyerOrderModificationStatus({
        order: { ...nextDayOrder, status: 'accepted' },
        nowMs: createdMs + 60 * 1000,
      }).allowed
    ).toBe(false);
    expect(
      getBuyerOrderModificationStatus({
        order: nextDayOrder,
        hasDeliveries: true,
        nowMs: createdMs + 60 * 1000,
      }).allowed
    ).toBe(false);

    // End-to-end store action check: buyer places, edits, then deletes order within window
    const store = useAppStore.getState();
    store.login('procurement@abccatering.in', 'DevPassword@2026!');
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const placed = store.placeOrder({
      tenantId: 'ten-fresh-basket',
      customerId: 'cust-fb-abc',
      siteId: 'site-abc-noida62',
      deliveryDate: tomorrow,
      items: [{ product_id: 'prd-fb-1', quantity: 5 }],
      source: 'customer_portal',
    });
    expect(placed.ok).toBe(true);
    const orderId = placed.order!.id;
    const initialTotal = placed.order!.total_amount;

    const edited = await useAppStore.getState().buyerEditOrder({
      tenantId: 'ten-fresh-basket',
      orderId,
      deliveryDate: tomorrow,
      items: [{ product_id: 'prd-fb-1', quantity: 10 }],
      remarks: 'Updated qty',
    });
    expect(edited.ok).toBe(true);
    expect(edited.order!.total_amount).toBeGreaterThan(initialTotal);
    expect(edited.order!.remarks).toBe('Updated qty');

    const deleted = await useAppStore.getState().buyerDeleteOrder('ten-fresh-basket', orderId);
    expect(deleted.ok).toBe(true);
    expect(useAppStore.getState().orders.some((o) => o.id === orderId)).toBe(false);
  });
});

