import { describe, expect, it } from 'vitest';
import {
  assignAgeingBucketKey,
  calculatePriorityScore,
  calculateSingleInvoiceOutstanding,
  computeCustomerOutstandingSummary,
  computeInvoiceBalanceAsOf,
  DEFAULT_AGEING_BUCKETS,
  reconcileCommitmentTotals,
  resolveInvoiceDueDate,
} from '@/features/recovery/recoveryEngine';
import {
  buildWhatsAppClickUrl,
  renderReminderTemplate,
  BUILTIN_TEMPLATES,
} from '@/features/recovery/reminderTemplates';
import { evaluateEffectiveFeatureAccess } from '@/utils/recoveryAccess';
import { getPlanFeatures } from '@/utils/planFeatures';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import { Invoice, Payment, SupplierCustomer, Subscription } from '@/types/database';
import { CommitmentAllocation, PaymentCommitment, TenantFeatureOverride } from '@/types/recovery';

const baseCustomer: SupplierCustomer = {
  id: 'cust-1',
  tenant_id: 'ten-a',
  customer_code: 'C001',
  business_name: 'ABC Catering',
  contact_person: 'Ramesh',
  mobile: '9876543210',
  email: 'abc@example.com',
  billing_address: 'MG Road',
  state: 'Maharashtra',
  state_code: '27',
  city: 'Pune',
  pin_code: '411001',
  opening_balance: 0,
  opening_balance_type: 'debit',
  credit_limit_enabled: true,
  credit_limit: 100000,
  credit_period_days: 15,
  default_discount_pct: 0,
  payment_terms: 'Net 15',
  billing_frequency: 'monthly',
  status: 'active',
  created_at: '2026-01-01T00:00:00Z',
};

function makeInvoice(overrides: Partial<Invoice>): Invoice {
  return {
    id: 'inv-1',
    tenant_id: 'ten-a',
    invoice_number: 'INV-001',
    invoice_type: 'tax_invoice',
    billing_mode: 'daily',
    invoice_date: '2026-11-01',
    due_date: '2026-11-16',
    customer_id: 'cust-1',
    place_of_supply_state: 'Maharashtra',
    place_of_supply_code: '27',
    is_inter_state: false,
    status: 'posted',
    subtotal_amount: 10000,
    discount_amount: 0,
    taxable_amount: 10000,
    cgst_amount: 0,
    sgst_amount: 0,
    igst_amount: 0,
    round_off: 0,
    grand_total: 10000,
    paid_amount: 0,
    outstanding_amount: 10000,
    delivery_ids: [],
    created_at: '2026-11-01T00:00:00Z',
    items: [],
    ...overrides,
  };
}

function makePayment(overrides: Partial<Payment>): Payment {
  return {
    id: 'pay-1',
    tenant_id: 'ten-a',
    receipt_number: 'RCP-001',
    customer_id: 'cust-1',
    payment_date: '2026-11-10',
    payment_mode: 'upi',
    amount: 4000,
    allocated_amount: 4000,
    unallocated_amount: 0,
    status: 'posted',
    allocations: [{ invoice_id: 'inv-1', invoice_number: 'INV-001', allocated_amount: 4000, is_reversed: false }],
    created_at: '2026-11-10T00:00:00Z',
    ...overrides,
  };
}

describe('Smart Payment Recovery — Financial Calculations', () => {
  it('Financial Test 1: Invoice ₹10,000 - Payment ₹4,000 - Credit Note ₹1,000 = ₹5,000', () => {
    const res = calculateSingleInvoiceOutstanding({
      invoiceTotal: 10000,
      allocatedPayment: 4000,
      creditNoteAmount: 1000,
    });
    expect(res.invoiceOutstanding).toBe(5000);
    expect(res.unallocatedCredit).toBe(0);
  });

  it('Financial Test 2: Invoice ₹10,000 - Payment ₹12,000 = ₹0 outstanding, ₹2,000 unallocated credit', () => {
    const res = calculateSingleInvoiceOutstanding({
      invoiceTotal: 10000,
      allocatedPayment: 12000,
    });
    expect(res.invoiceOutstanding).toBe(0);
    expect(res.unallocatedCredit).toBe(2000);
  });

  it('Financial Test 3: Promised ₹20,000 - Received ₹12,000 = ₹8,000 remaining (prevents duplicate receipt)', () => {
    const commitment: PaymentCommitment = {
      id: 'pc-1',
      tenant_id: 'ten-a',
      customer_id: 'cust-1',
      commitment_date: '2026-12-01',
      promised_date: '2026-12-30',
      promised_amount: 20000,
      received_amount: 0,
      remaining_amount: 20000,
      linked_invoice_ids: [],
      remarks: '',
      status: 'upcoming',
      reschedule_count: 0,
      reschedule_history: [],
      created_by: 'Owner',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    };
    const allocations: CommitmentAllocation[] = [
      { id: 'ca-1', tenant_id: 'ten-a', commitment_id: 'pc-1', payment_id: 'pay-1', receipt_number: 'RCP-1', allocated_amount: 12000, allocated_date: '2026-12-10', is_reversed: false },
      // Duplicate allocation of same receipt should be ignored
      { id: 'ca-2', tenant_id: 'ten-a', commitment_id: 'pc-1', payment_id: 'pay-1', receipt_number: 'RCP-1', allocated_amount: 12000, allocated_date: '2026-12-10', is_reversed: false },
    ];
    const payments = [makePayment({ id: 'pay-1', amount: 12000 })];

    const res = reconcileCommitmentTotals({
      commitment,
      allocations,
      payments,
      asOfDate: '2026-12-15',
    });
    expect(res.receivedAmount).toBe(12000);
    expect(res.remainingAmount).toBe(8000);
    expect(res.status).toBe('partially_fulfilled');
  });

  it('ignores reversed receipts during commitment reconciliation', () => {
    const commitment: PaymentCommitment = {
      id: 'pc-1',
      tenant_id: 'ten-a',
      customer_id: 'cust-1',
      commitment_date: '2026-12-01',
      promised_date: '2026-12-20',
      promised_amount: 20000,
      received_amount: 12000,
      remaining_amount: 8000,
      linked_invoice_ids: [],
      remarks: '',
      status: 'partially_fulfilled',
      reschedule_count: 0,
      reschedule_history: [],
      created_by: 'Owner',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    };
    const allocations: CommitmentAllocation[] = [
      { id: 'ca-1', tenant_id: 'ten-a', commitment_id: 'pc-1', payment_id: 'pay-rev', receipt_number: 'RCP-REV', allocated_amount: 12000, allocated_date: '2026-12-10', is_reversed: false },
    ];
    const res = reconcileCommitmentTotals({
      commitment,
      allocations,
      payments: [makePayment({ id: 'pay-rev', amount: 12000, status: 'reversed' })],
      asOfDate: '2026-12-25',
    });
    expect(res.receivedAmount).toBe(0);
    expect(res.remainingAmount).toBe(20000);
    expect(res.status).toBe('broken');
  });

  it('excludes reversed/draft invoices and computes historical as-of-date balance', () => {
    const inv = makeInvoice({ id: 'inv-h', invoice_date: '2026-11-01', grand_total: 10000 });
    const draft = makeInvoice({ id: 'inv-d', status: 'draft', grand_total: 5000 });
    const rev = makeInvoice({ id: 'inv-r', status: 'reversed', grand_total: 8000 });
    const pay = makePayment({
      id: 'pay-h',
      payment_date: '2026-11-20',
      amount: 4000,
      allocations: [{ invoice_id: 'inv-h', invoice_number: 'INV-001', allocated_amount: 4000, is_reversed: false }],
    });

    expect(computeInvoiceBalanceAsOf({ invoice: inv, payments: [pay], creditNotes: [], debitNotes: [], asOfDate: '2026-11-15' })).toBe(10000);
    expect(computeInvoiceBalanceAsOf({ invoice: inv, payments: [pay], creditNotes: [], debitNotes: [], asOfDate: '2026-11-25' })).toBe(6000);
    expect(computeInvoiceBalanceAsOf({ invoice: draft, payments: [], creditNotes: [], debitNotes: [], asOfDate: '2026-11-25' })).toBe(0);
    expect(computeInvoiceBalanceAsOf({ invoice: rev, payments: [], creditNotes: [], debitNotes: [], asOfDate: '2026-11-25' })).toBe(0);
  });

  it('resolves due dates cleanly and assigns every invoice to exactly one ageing bucket', () => {
    expect(resolveInvoiceDueDate({ invoice_date: '2026-11-01', due_date: '2026-11-25' }, 15)).toEqual({
      dueDate: '2026-11-25',
      missingExplicitDueDate: false,
    });
    expect(resolveInvoiceDueDate({ invoice_date: '2026-11-01', due_date: '' }, 15)).toEqual({
      dueDate: '2026-11-16',
      missingExplicitDueDate: true,
    });

    expect(assignAgeingBucketKey(-5, DEFAULT_AGEING_BUCKETS)).toBe('not_due');
    expect(assignAgeingBucketKey(0, DEFAULT_AGEING_BUCKETS)).toBe('due_today');
    expect(assignAgeingBucketKey(5, DEFAULT_AGEING_BUCKETS)).toBe('d_1_7');
    expect(assignAgeingBucketKey(12, DEFAULT_AGEING_BUCKETS)).toBe('d_8_15');
    expect(assignAgeingBucketKey(25, DEFAULT_AGEING_BUCKETS)).toBe('d_16_30');
    expect(assignAgeingBucketKey(45, DEFAULT_AGEING_BUCKETS)).toBe('d_31_60');
    expect(assignAgeingBucketKey(75, DEFAULT_AGEING_BUCKETS)).toBe('d_61_90');
    expect(assignAgeingBucketKey(120, DEFAULT_AGEING_BUCKETS)).toBe('d_90_plus');
  });

  it('calculates transparent priority score and excludes settled balances', () => {
    const overdueSummary = computeCustomerOutstandingSummary({
      customer: { ...baseCustomer, credit_limit: 100000 },
      invoices: [makeInvoice({ grand_total: 125000, outstanding_amount: 125000, due_date: '2026-11-01' })],
      payments: [],
      creditNotes: [],
      debitNotes: [],
      ledgerEntries: [],
      disputes: [],
      asOfDate: '2026-12-16',
    });
    const high = calculatePriorityScore({
      summary: overdueSummary,
      brokenPromiseCount: 3,
      asOfDate: '2026-12-16',
    });
    expect(high.score).toBeGreaterThanOrEqual(70);
    expect(['high', 'critical']).toContain(high.level);
    expect(high.reasons.length).toBeGreaterThan(0);

    const settledSummary = computeCustomerOutstandingSummary({
      customer: baseCustomer,
      invoices: [],
      payments: [],
      creditNotes: [],
      debitNotes: [],
      ledgerEntries: [],
      disputes: [],
      asOfDate: '2026-12-16',
    });
    expect(calculatePriorityScore({ summary: settledSummary, brokenPromiseCount: 0 }).level).toBe('settled');
  });
});

describe('Smart Payment Recovery — Feature Entitlements & Overrides', () => {
  const activeStarterSub: Subscription = {
    id: 'sub-1',
    tenant_id: 'ten-a',
    plan_code: 'starter',
    billing_cycle: 'monthly',
    status: 'active',
    trial_ends_at: '2027-01-01T00:00:00Z',
    current_period_end: '2027-01-01T00:00:00Z',
  };

  it('enforces default plan entitlements (Trial/Starter OFF, Growth/Business ON)', () => {
    expect(getPlanFeatures('trial').smartPaymentRecovery).toBe(false);
    expect(getPlanFeatures('starter').smartPaymentRecovery).toBe(false);
    expect(getPlanFeatures('starter').automatedPaymentReminders).toBe(false);
    expect(getPlanFeatures('starter').recoveryReportExports).toBe(false);

    expect(getPlanFeatures('growth').smartPaymentRecovery).toBe(true);
    expect(getPlanFeatures('growth').automatedPaymentReminders).toBe(true);
    expect(getPlanFeatures('growth').recoveryReportExports).toBe(true);

    expect(getPlanFeatures('business').smartPaymentRecovery).toBe(true);
  });

  it('enforces parent feature dependency', () => {
    const planFlags = { smart_payment_recovery: false, automated_payment_reminders: true, recovery_report_exports: true };
    const f = getPlanFeatures('growth', { features: planFlags });
    expect(f.smartPaymentRecovery).toBe(false);
    expect(f.automatedPaymentReminders).toBe(false);
    expect(f.recoveryReportExports).toBe(false);
  });

  it('applies individual supplier override and auto-reverts after expiry', () => {
    const activeOv: TenantFeatureOverride = {
      id: 'ov-1',
      tenant_id: 'ten-a',
      feature_key: 'smart_payment_recovery',
      mode: 'force_enable',
      is_temporary: true,
      starts_at: '2026-12-01T00:00:00Z',
      expires_at: '2026-12-31T23:59:59Z',
      reason: 'Pilot',
      created_by: 'Super Admin',
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    };

    const during = evaluateEffectiveFeatureAccess({
      featureKey: 'smart_payment_recovery',
      tenant: { id: 'ten-a', status: 'active' },
      subscription: activeStarterSub,
      overrides: [activeOv],
      nowIso: '2026-12-15T00:00:00Z',
    });
    expect(during.allowed).toBe(true);
    expect(during.source).toBe('supplier_force_enable');

    const after = evaluateEffectiveFeatureAccess({
      featureKey: 'smart_payment_recovery',
      tenant: { id: 'ten-a', status: 'active' },
      subscription: activeStarterSub,
      overrides: [activeOv],
      nowIso: '2027-01-05T00:00:00Z',
    });
    expect(after.allowed).toBe(false);
    expect(after.expiredOverrideIgnored).toBe(true);
  });

  it('denies access when subscription is expired or globally disabled', () => {
    const expiredSub: Subscription = { ...activeStarterSub, plan_code: 'growth', status: 'expired', current_period_end: '2025-01-01T00:00:00Z' };
    expect(
      evaluateEffectiveFeatureAccess({
        featureKey: 'smart_payment_recovery',
        tenant: { id: 'ten-a', status: 'active' },
        subscription: expiredSub,
      }).allowed
    ).toBe(false);

    expect(
      evaluateEffectiveFeatureAccess({
        featureKey: 'smart_payment_recovery',
        tenant: { id: 'ten-a', status: 'active' },
        subscription: { ...activeStarterSub, plan_code: 'growth' },
        globalDisabledKeys: ['smart_payment_recovery'],
      }).allowed
    ).toBe(false);
  });
});

describe('Smart Payment Recovery — Templates & Queue Hygiene', () => {
  it('renders Hindi/Hinglish/English WhatsApp templates and builds wa.me URL', () => {
    const msg = renderReminderTemplate(BUILTIN_TEMPLATES.overdue_payment.hinglish.body, {
      customer_name: 'ABC Catering',
      outstanding_amount: 125000,
      overdue_amount: 125000,
      overdue_days: 45,
      supplier_name: 'Fresh Basket',
    });
    expect(msg).toContain('ABC Catering');
    expect(msg).toContain('45 din');
    expect(msg).toContain('Fresh Basket');

    const url = buildWhatsAppClickUrl('9876543210', msg);
    expect(url).toContain('https://wa.me/919876543210?text=');
  });

  it('prevents duplicate reminder queue entries and cancels queued reminders when invoices are paid', () => {
    const store = useRecoveryStore.getState();
    const first = store.addReminderLog({
      tenant_id: 'ten-test-q',
      customer_id: 'c1',
      customer_name: 'Test Customer',
      reminder_date: '2026-12-23',
      channel: 'whatsapp_api',
      language: 'hinglish',
      message_preview: 'Test',
      outstanding_amount: 5000,
      linked_invoice_ids: ['inv-paid-1'],
      linked_invoice_numbers: ['INV-P1'],
      status: 'queued',
      sent_by: 'System',
      idempotency_key: 'idem-unique-1',
      provider_name: 'mock',
    });
    expect(first.ok).toBe(true);

    const dup = store.addReminderLog({
      tenant_id: 'ten-test-q',
      customer_id: 'c1',
      customer_name: 'Test Customer',
      reminder_date: '2026-12-23',
      channel: 'whatsapp_api',
      language: 'hinglish',
      message_preview: 'Test',
      outstanding_amount: 5000,
      linked_invoice_ids: ['inv-paid-1'],
      linked_invoice_numbers: ['INV-P1'],
      status: 'queued',
      sent_by: 'System',
      idempotency_key: 'idem-unique-1',
      provider_name: 'mock',
    });
    expect(dup.ok).toBe(false);
    expect(dup.duplicate).toBe(true);

    const cancelledCount = store.cancelRemindersForPaidInvoices('ten-test-q', ['inv-paid-1']);
    expect(cancelledCount).toBe(1);
  });
});
