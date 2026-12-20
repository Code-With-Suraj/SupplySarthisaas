import { describe, expect, it } from 'vitest';
import {
  buildGSTR1Report,
  calculateCustomerProfitability,
  calculateProcurementLine,
  computeDetailedAgeing,
  evaluateReminderEligibility,
  getEWayBillThreshold,
  reconcilePaymentPromises,
  validateEWayBill,
  validatePODQuantities,
} from '@/services/advancedRules';
import { buildWhatsAppProcurementSegments } from '@/services/advancedDocuments';
import { getPlanFeatures, hasFeatureAccess } from '@/utils/planFeatures';
import { Invoice, Payment, PaymentPromise, ProcurementPlanItem, ReminderRule, SupplierCustomer, Tenant } from '@/types/database';

const TENANT: Tenant = {
  id: 'ten-1',
  name: 'Suraj Fresh Supplies',
  slug: 'suraj-fresh',
  business_type: 'Vegetable Supplier',
  owner_name: 'Suraj',
  owner_user_id: 'u-1',
  gst_registered: true,
  gstin: '07AABCU9603R1ZM',
  address: 'Azadpur Mandi',
  state: 'Delhi',
  state_code: '07',
  city: 'New Delhi',
  pin_code: '110033',
  email: 'info@suraj.in',
  mobile: '9876543210',
  status: 'active',
  created_at: '2026-01-01',
};

const CUSTOMER: SupplierCustomer = {
  id: 'cust-1',
  tenant_id: 'ten-1',
  customer_code: 'C001',
  business_name: 'Hotel Grand',
  contact_person: 'Amit',
  mobile: '9876500000',
  email: 'amit@grand.in',
  gstin: '07AABCU9603R1ZM',
  billing_address: 'Connaught Place',
  state: 'Delhi',
  state_code: '07',
  city: 'New Delhi',
  pin_code: '110001',
  opening_balance: 0,
  opening_balance_type: 'debit',
  credit_limit_enabled: false,
  credit_limit: 0,
  credit_period_days: 15,
  default_discount_pct: 0,
  payment_terms: 'Net 15',
  billing_frequency: 'monthly',
  status: 'active',
  created_at: '2026-01-01',
};

describe('Test Case 1: Smart Procurement Planning', () => {
  it('computes net purchase requirement accurately without double-counting stock', () => {
    const res = calculateProcurementLine({
      confirmedDemand: 500,
      alreadyDelivered: 100,
      physicalStock: 120,
      incomingQty: 50,
      safetyStock: 20,
      wastageAllowance: 0,
      packSize: 1,
      rate: 30,
    });
    expect(res.remainingDemand).toBe(400);
    expect(res.usableStock).toBe(120);
    expect(res.netRequiredQty).toBe(250);
    expect(res.suggestedQty).toBe(250);
    expect(res.estimatedAmount).toBe(7500);
  });

  it('rounds suggested purchase quantity up to configured bag size', () => {
    const res = calculateProcurementLine({
      confirmedDemand: 103,
      alreadyDelivered: 0,
      physicalStock: 0,
      packSize: 25,
      rate: 40,
    });
    expect(res.netRequiredQty).toBe(103);
    expect(res.suggestedQty).toBe(125);
    expect(res.estimatedAmount).toBe(5000);
  });

  it('splits 100+ items into numbered WhatsApp segments without truncating at 15', () => {
    const items: ProcurementPlanItem[] = Array.from({ length: 120 }, (_, i) => ({
      id: `p-${i}`,
      product_id: `p-${i}`,
      product_code: `P${i}`,
      product_name: `Product Item Number ${i + 1}`,
      unit_code: 'KG',
      confirmed_demand: 10,
      already_delivered: 0,
      remaining_demand: 10,
      pending_order_qty: 0,
      physical_stock: 0,
      reserved_stock: 0,
      damaged_stock: 0,
      expired_stock: 0,
      usable_stock: 0,
      incoming_qty: 0,
      safety_stock: 0,
      wastage_allowance: 0,
      net_required_qty: 10,
      pack_size: 1,
      suggested_qty: 10,
      final_qty: 10,
      estimated_rate: 20,
      estimated_amount: 200,
      is_excluded: false,
    }));
    const segments = buildWhatsAppProcurementSegments({
      title: 'Daily Procurement Plan',
      deliveryDate: '2026-12-21',
      items,
      maxCharsPerSegment: 1000,
    });
    expect(segments.length).toBeGreaterThan(1);
    const joined = segments.join('\n');
    expect(joined).toContain('Product Item Number 120');
  });
});

describe('Test Case 2: Digital Proof of Delivery (POD)', () => {
  it('validates Dispatched = Accepted + Rejected + Short and returns Accepted as billable', () => {
    const res = validatePODQuantities({
      dispatchedQty: 100,
      acceptedQty: 90,
      rejectedQty: 5,
      shortQty: 5,
    });
    expect(res.ok).toBe(true);
    expect(res.receivedQty).toBe(95);
    expect(res.billableQty).toBe(90);
  });

  it('rejects mismatched or negative quantities', () => {
    expect(validatePODQuantities({ dispatchedQty: 100, acceptedQty: 80, rejectedQty: 5, shortQty: 5 }).ok).toBe(false);
    expect(validatePODQuantities({ dispatchedQty: 100, acceptedQty: -1, rejectedQty: 101, shortQty: 0 }).ok).toBe(false);
  });
});

describe('Test Case 3: Automatic Payment Recovery', () => {
  const baseInv: Invoice = {
    id: 'inv-1',
    tenant_id: 'ten-1',
    invoice_number: 'INV-001',
    invoice_type: 'tax_invoice',
    billing_mode: 'manual',
    invoice_date: '2026-12-01',
    due_date: '2026-12-10',
    customer_id: 'cust-1',
    place_of_supply_state: 'Delhi',
    place_of_supply_code: '07',
    is_inter_state: false,
    status: 'partially_paid',
    subtotal_amount: 50000,
    discount_amount: 0,
    taxable_amount: 50000,
    cgst_amount: 0,
    sgst_amount: 0,
    igst_amount: 0,
    round_off: 0,
    grand_total: 50000,
    paid_amount: 20000,
    outstanding_amount: 30000,
    delivery_ids: [],
    created_at: '2026-12-01',
    items: [],
  };

  const rule: ReminderRule = {
    id: 'r-1',
    tenant_id: 'ten-1',
    name: '3 days overdue',
    days_offset: 3,
    channel: 'whatsapp',
    language: 'en',
    template_text: 'Reminder',
    min_outstanding_amount: 100,
    max_reminders: 2,
    is_active: true,
    auto_hold_orders: false,
  };

  it('calculates 8-bucket ageing and skips settled/opted-out/downgraded reminders', () => {
    const ageing = computeDetailedAgeing([baseInv], '2026-12-15');
    expect(ageing.totalOutstanding).toBe(30000);
    expect(ageing.days1to7).toBe(30000);

    expect(evaluateReminderEligibility({ invoice: baseInv, rule, asOfDate: '2026-12-15' }).eligible).toBe(true);
    expect(evaluateReminderEligibility({ invoice: { ...baseInv, outstanding_amount: 0 }, rule, asOfDate: '2026-12-15' }).eligible).toBe(false);
    expect(evaluateReminderEligibility({ invoice: baseInv, rule, customerOptedOut: true, asOfDate: '2026-12-15' }).eligible).toBe(false);
    expect(evaluateReminderEligibility({ invoice: baseInv, rule, hasFeatureAccess: false, asOfDate: '2026-12-15' }).eligible).toBe(false);
  });

  it('reconciles payment promises against recorded payments', () => {
    const promises: PaymentPromise[] = [
      {
        id: 'pr-1',
        tenant_id: 'ten-1',
        customer_id: 'cust-1',
        promised_amount: 30000,
        fulfilled_amount: 0,
        promised_date: '2026-12-18',
        status: 'pending',
        created_at: '2026-12-10',
      },
    ];
    const payments: Payment[] = [
      {
        id: 'pay-1',
        tenant_id: 'ten-1',
        receipt_number: 'RCP-1',
        customer_id: 'cust-1',
        payment_date: '2026-12-12',
        payment_mode: 'upi',
        amount: 30000,
        allocated_amount: 30000,
        unallocated_amount: 0,
        status: 'posted',
        allocations: [],
        created_at: '2026-12-12',
      },
    ];
    const reconciled = reconcilePaymentPromises(promises, payments, '2026-12-20');
    expect(reconciled[0].status).toBe('fulfilled');
    expect(reconciled[0].fulfilled_amount).toBe(30000);
  });
});

describe('Test Case 4: Customer-wise Actual Profitability', () => {
  it('computes gross profit, contribution profit, and contribution margin accurately', () => {
    const inv: Invoice = {
      id: 'inv-p',
      tenant_id: 'ten-1',
      invoice_number: 'INV-P1',
      invoice_type: 'tax_invoice',
      billing_mode: 'manual',
      invoice_date: '2026-12-05',
      due_date: '2026-12-20',
      customer_id: 'cust-1',
      place_of_supply_state: 'Delhi',
      place_of_supply_code: '07',
      is_inter_state: false,
      status: 'posted',
      subtotal_amount: 100000,
      discount_amount: 0,
      taxable_amount: 100000,
      cgst_amount: 0,
      sgst_amount: 0,
      igst_amount: 0,
      round_off: 0,
      grand_total: 100000,
      paid_amount: 0,
      outstanding_amount: 100000,
      delivery_ids: [],
      created_at: '2026-12-05',
      items: [
        {
          id: 'ii-1',
          product_id: 'prod-1',
          product_name: 'Tomato',
          unit_code: 'KG',
          quantity: 1000,
          rate: 100,
          gross_amount: 100000,
          discount_amount: 0,
          taxable_amount: 100000,
          gst_rate_pct: 0,
          cgst_amount: 0,
          sgst_amount: 0,
          igst_amount: 0,
          line_total: 100000,
        },
      ],
    };

    const res = calculateCustomerProfitability({
      customers: [CUSTOMER],
      invoices: [inv],
      deliveries: [],
      inventoryItems: [
        {
          id: 'iv-1',
          tenant_id: 'ten-1',
          product_id: 'prod-1',
          stock_qty: 500,
          reorder_level: 10,
          target_level: 100,
          avg_cost: 75,
          warehouse_location: 'Main',
          updated_at: '2026-12-01',
        },
      ],
      creditNotes: [],
      debitNotes: [],
      expenses: [
        {
          id: 'e-1',
          tenant_id: 'ten-1',
          expense_date: '2026-12-05',
          category: 'delivery_charge',
          description: 'Delivery',
          amount: 5000,
          allocation_method: 'direct_customer',
          customer_id: 'cust-1',
          created_at: '2026-12-05',
        },
        {
          id: 'e-2',
          tenant_id: 'ten-1',
          expense_date: '2026-12-05',
          category: 'packing',
          description: 'Packing',
          amount: 2000,
          allocation_method: 'direct_customer',
          customer_id: 'cust-1',
          created_at: '2026-12-05',
        },
      ],
    });

    expect(res.totals.netSales).toBe(100000);
    expect(res.totals.cogs).toBe(75000);
    expect(res.totals.grossProfit).toBe(25000);
    expect(res.totals.directExpenses).toBe(7000);
    expect(res.totals.contributionProfit).toBe(18000);
    expect(res.totals.contributionMarginPct).toBe(18);
  });
});

describe('Test Case 7 & 8: E-Way Bill and GSTR-1', () => {
  it('applies inter-state and state-wise E-Way Bill thresholds and validates payloads', () => {
    expect(getEWayBillThreshold('07', true)).toBe(50000);
    expect(getEWayBillThreshold('07', false)).toBe(100000);
    const bad = validateEWayBill({ doc_number: 'INV-1', doc_date: '2026-12-10', from_pincode: '1100', to_pincode: '110001', transport_mode: '1', distance_km: 10 });
    expect(bad.length).toBeGreaterThan(0);
  });

  it('classifies B2B invoices and builds Table 12A HSN summary', () => {
    const inv: Invoice = {
      id: 'inv-g1',
      tenant_id: 'ten-1',
      invoice_number: 'INV-G1',
      invoice_type: 'tax_invoice',
      billing_mode: 'manual',
      invoice_date: '2026-12-10',
      due_date: '2026-12-25',
      customer_id: 'cust-1',
      place_of_supply_state: 'Delhi',
      place_of_supply_code: '07',
      is_inter_state: false,
      status: 'posted',
      subtotal_amount: 10000,
      discount_amount: 0,
      taxable_amount: 10000,
      cgst_amount: 900,
      sgst_amount: 900,
      igst_amount: 0,
      round_off: 0,
      grand_total: 11800,
      paid_amount: 0,
      outstanding_amount: 11800,
      delivery_ids: [],
      created_at: '2026-12-10',
      items: [
        {
          id: 'ig-1',
          product_name: 'Oil Tin',
          hsn_sac_code: '1512',
          unit_code: 'LTR',
          quantity: 100,
          rate: 100,
          gross_amount: 10000,
          discount_amount: 0,
          taxable_amount: 10000,
          gst_rate_pct: 18,
          cgst_amount: 900,
          sgst_amount: 900,
          igst_amount: 0,
          line_total: 11800,
        },
      ],
    };
    const report = buildGSTR1Report({
      tenant: TENANT,
      customers: [CUSTOMER],
      invoices: [inv],
      creditNotes: [],
      debitNotes: [],
      taxPeriod: '2026-12',
    });
    expect(report.b2b).toHaveLength(1);
    expect(report.hsnB2B).toHaveLength(1);
    expect(report.totals.totalTax).toBe(1800);
    expect(report.validationErrors.filter((e) => e.severity === 'error')).toHaveLength(0);
  });
});

describe('Test Case 9: Subscription Entitlement Enforcement', () => {
  it('enables all-plan features on Starter & Trial and gates Growth/Business features', () => {
    const starter = getPlanFeatures('starter');
    expect(starter.digitalPod).toBe(true);
    expect(starter.deliveryRateOverride).toBe(true);
    expect(starter.manualInvoice).toBe(true);
    expect(starter.smartProcurement).toBe(false);
    expect(starter.procurementPdf).toBe(false);
    expect(starter.automaticPaymentRecovery).toBe(false);
    expect(starter.customerProfitability).toBe(false);
    expect(starter.ewayBill).toBe(false);
    expect(starter.gstr1Export).toBe(false);

    const growth = getPlanFeatures('growth');
    expect(growth.smartProcurement).toBe(true);
    expect(growth.gstr1Export).toBe(true);
    expect(growth.ewayBill).toBe(true);

    // Super Admin dynamic override works immediately
    expect(hasFeatureAccess('starter', 'smart_procurement', { features: { smart_procurement: true } })).toBe(true);
    expect(hasFeatureAccess('growth', 'eway_bill', null, 'expired')).toBe(false);
  });
});

