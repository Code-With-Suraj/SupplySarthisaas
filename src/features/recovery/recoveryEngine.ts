import {
  CreditNote,
  DebitNote,
  Invoice,
  LedgerEntry,
  Payment,
  SupplierCustomer,
} from '@/types/database';
import {
  AgeingBucketConfig,
  AutomationRule,
  CommitmentAllocation,
  CustomerRecoveryProfile,
  InvoiceDispute,
  PaymentCommitment,
  PriorityConfig,
  RecoveryFollowUp,
  RecoverySettings,
} from '@/types/recovery';
import { round2 } from '@/utils/formatters';

export const DEFAULT_PRIORITY_CONFIG: PriorityConfig = {
  weights: {
    overdueDays: 30,
    outstandingAmount: 25,
    brokenPromises: 20,
    creditUtilization: 15,
    followUpInactivity: 10,
  },
  thresholds: {
    critical: 80,
    high: 60,
    medium: 40,
  },
  maxOverdueDaysCap: 90,
  highAmountCap: 200000,
  inactivityDaysCap: 15,
};

export const DEFAULT_AGEING_BUCKETS: AgeingBucketConfig[] = [
  { key: 'not_due', label: 'Not Yet Due', minDays: null, maxDays: -1 },
  { key: 'due_today', label: 'Due Today', minDays: 0, maxDays: 0 },
  { key: 'd_1_7', label: '1–7 Days', minDays: 1, maxDays: 7 },
  { key: 'd_8_15', label: '8–15 Days', minDays: 8, maxDays: 15 },
  { key: 'd_16_30', label: '16–30 Days', minDays: 16, maxDays: 30 },
  { key: 'd_31_60', label: '31–60 Days', minDays: 31, maxDays: 60 },
  { key: 'd_61_90', label: '61–90 Days', minDays: 61, maxDays: 90 },
  { key: 'd_90_plus', label: 'Above 90 Days', minDays: 91, maxDays: null },
];

export function createDefaultRecoverySettings(tenantId: string): RecoverySettings {
  return {
    tenant_id: tenantId,
    timezone: 'Asia/Kolkata',
    automation_enabled: false,
    provider_mode: 'mock',
    provider_connected: false,
    quiet_hours_start: '20:00',
    quiet_hours_end: '09:00',
    working_days: [1, 2, 3, 4, 5, 6],
    daily_message_limit: 200,
    priority_config: DEFAULT_PRIORITY_CONFIG,
    ageing_buckets: DEFAULT_AGEING_BUCKETS,
    updated_at: new Date().toISOString(),
  };
}

export function createDefaultAutomationRules(tenantId: string): AutomationRule[] {
  return [
    {
      id: `rule-${tenantId}-before3`,
      tenant_id: tenantId,
      trigger: 'before_due_3d',
      label: '3 Days Before Due Date',
      days_offset: -3,
      enabled: false,
      channel: 'whatsapp_api',
      template_key: 'friendly_reminder',
      language: 'hinglish',
      send_time: '10:00',
      min_overdue_amount: 0,
      max_reminders: 1,
      excluded_customer_ids: [],
    },
    {
      id: `rule-${tenantId}-due`,
      tenant_id: tenantId,
      trigger: 'on_due_date',
      label: 'On Due Date',
      days_offset: 0,
      enabled: false,
      channel: 'whatsapp_api',
      template_key: 'friendly_reminder',
      language: 'hinglish',
      send_time: '10:00',
      min_overdue_amount: 0,
      max_reminders: 1,
      excluded_customer_ids: [],
    },
    {
      id: `rule-${tenantId}-over3`,
      tenant_id: tenantId,
      trigger: 'overdue_3d',
      label: '3 Days Overdue',
      days_offset: 3,
      enabled: false,
      channel: 'whatsapp_api',
      template_key: 'overdue_payment',
      language: 'hinglish',
      send_time: '10:30',
      min_overdue_amount: 500,
      max_reminders: 2,
      excluded_customer_ids: [],
    },
    {
      id: `rule-${tenantId}-over7`,
      tenant_id: tenantId,
      trigger: 'overdue_7d',
      label: '7 Days Overdue',
      days_offset: 7,
      enabled: false,
      channel: 'whatsapp_api',
      template_key: 'overdue_payment',
      language: 'hinglish',
      send_time: '11:00',
      min_overdue_amount: 500,
      max_reminders: 2,
      excluded_customer_ids: [],
    },
    {
      id: `rule-${tenantId}-over15`,
      tenant_id: tenantId,
      trigger: 'overdue_15d',
      label: '15 Days Overdue',
      days_offset: 15,
      enabled: false,
      channel: 'email',
      template_key: 'statement_sharing',
      language: 'en',
      send_time: '11:00',
      min_overdue_amount: 1000,
      max_reminders: 2,
      excluded_customer_ids: [],
    },
    {
      id: `rule-${tenantId}-over30`,
      tenant_id: tenantId,
      trigger: 'overdue_30d',
      label: '30 Days Overdue',
      days_offset: 30,
      enabled: false,
      channel: 'email',
      template_key: 'statement_sharing',
      language: 'en',
      send_time: '11:30',
      min_overdue_amount: 1000,
      max_reminders: 2,
      excluded_customer_ids: [],
    },
    {
      id: `rule-${tenantId}-promise-due`,
      tenant_id: tenantId,
      trigger: 'promise_due_today',
      label: 'Payment Promise Due Today',
      days_offset: 0,
      enabled: false,
      channel: 'whatsapp_api',
      template_key: 'payment_promise',
      language: 'hinglish',
      send_time: '09:30',
      min_overdue_amount: 0,
      max_reminders: 1,
      excluded_customer_ids: [],
    },
    {
      id: `rule-${tenantId}-promise-missed`,
      tenant_id: tenantId,
      trigger: 'promise_missed',
      label: 'Missed Payment Commitment',
      days_offset: 1,
      enabled: false,
      channel: 'internal',
      template_key: 'payment_promise',
      language: 'hinglish',
      send_time: '09:30',
      min_overdue_amount: 0,
      max_reminders: 1,
      excluded_customer_ids: [],
    },
  ];
}

export function getTodayIST(): string {
  // Format reliably as YYYY-MM-DD in Asia/Kolkata
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function diffDaysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${dateB.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.floor((a - b) / (1000 * 60 * 60 * 24));
}

export function addDaysISO(dateStr: string, days: number): string {
  const dt = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/**
 * Resolves an invoice's effective due date.
 * Priority: explicit invoice due_date -> invoice_date + creditPeriodDays.
 */
export function resolveInvoiceDueDate(
  invoice: Pick<Invoice, 'invoice_date' | 'due_date'>,
  customerCreditPeriodDays: number
): { dueDate: string; missingExplicitDueDate: boolean } {
  const rawDue = (invoice.due_date ?? '').trim().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDue)) {
    return { dueDate: rawDue, missingExplicitDueDate: false };
  }
  const safeDays = Math.max(0, Number(customerCreditPeriodDays || 0));
  return {
    dueDate: addDaysISO(invoice.invoice_date, safeDays),
    missingExplicitDueDate: true,
  };
}

export interface InvoiceOutstandingRow {
  invoice: Invoice;
  dueDate: string;
  missingExplicitDueDate: boolean;
  daysOverdue: number; // negative = not yet due, 0 = due today, >0 = overdue
  effectiveOutstanding: number;
  bucketKey: string;
  isDisputed: boolean;
  disputedAmount: number;
}

export function assignAgeingBucketKey(
  daysOverdue: number,
  buckets: AgeingBucketConfig[] = DEFAULT_AGEING_BUCKETS
): string {
  for (const b of buckets) {
    const minOk = b.minDays === null || daysOverdue >= b.minDays;
    const maxOk = b.maxDays === null || daysOverdue <= b.maxDays;
    if (minOk && maxOk) return b.key;
  }
  return buckets[buckets.length - 1]?.key ?? 'd_90_plus';
}

/**
 * Computes invoice balance as of a specific date (supports historical as-of-date ageing).
 * Only counts posted payments allocated to this invoice and posted credit/debit notes linked to this invoice.
 * Does NOT double count allocations and does NOT apply unallocated advances automatically.
 */
export function computeInvoiceBalanceAsOf(params: {
  invoice: Invoice;
  payments: Payment[];
  creditNotes: CreditNote[];
  debitNotes: DebitNote[];
  asOfDate: string;
}): number {
  const { invoice, payments, creditNotes, debitNotes, asOfDate } = params;
  if (invoice.status === 'draft' || invoice.status === 'reversed') return 0;
  if (invoice.invoice_date.slice(0, 10) > asOfDate) return 0;

  let allocatedPaid = 0;
  for (const p of payments) {
    if (p.status !== 'posted') continue;
    if (p.payment_date.slice(0, 10) > asOfDate) continue;
    for (const alloc of p.allocations) {
      if (!alloc.is_reversed && alloc.invoice_id === invoice.id) {
        allocatedPaid = round2(allocatedPaid + alloc.allocated_amount);
      }
    }
  }

  let appliedCredits = 0;
  for (const cn of creditNotes) {
    if (cn.status !== 'posted') continue;
    if (cn.note_date.slice(0, 10) > asOfDate) continue;
    if (cn.invoice_id === invoice.id) {
      appliedCredits = round2(appliedCredits + cn.total_amount);
    }
  }

  let appliedDebits = 0;
  for (const dn of debitNotes) {
    if (dn.status !== 'posted') continue;
    if (dn.note_date.slice(0, 10) > asOfDate) continue;
    if (dn.invoice_id === invoice.id) {
      appliedDebits = round2(appliedDebits + dn.total_amount);
    }
  }

  // Fallback check: if payments array has no allocations recorded for an invoice
  // that already reflects a paid_amount in the invoice record, respect live outstanding_amount for today.
  const computed = round2(invoice.grand_total + appliedDebits - allocatedPaid - appliedCredits);
  return Math.max(0, computed);
}

/**
 * Simple helper for exact single-invoice net balance calculation (used in Financial Tests 1 & 2).
 */
export function calculateSingleInvoiceOutstanding(params: {
  invoiceTotal: number;
  allocatedPayment: number;
  creditNoteAmount?: number;
  debitNoteAmount?: number;
}): { invoiceOutstanding: number; unallocatedCredit: number } {
  const gross = round2(params.invoiceTotal + (params.debitNoteAmount ?? 0));
  const reductions = round2(params.allocatedPayment + (params.creditNoteAmount ?? 0));
  const net = round2(gross - reductions);
  if (net < 0) {
    return { invoiceOutstanding: 0, unallocatedCredit: round2(Math.abs(net)) };
  }
  return { invoiceOutstanding: net, unallocatedCredit: 0 };
}

export interface CustomerOutstandingSummary {
  customer: SupplierCustomer;
  unpaidInvoiceBalance: number;
  unallocatedReceipts: number;
  customerAdvances: number;
  openingBalanceNet: number;
  netOutstanding: number;
  overdueOutstanding: number;
  dueTodayOutstanding: number;
  dueWithin7DaysOutstanding: number;
  notYetDueOutstanding: number;
  disputedOutstanding: number;
  unpaidInvoiceCount: number;
  overdueInvoiceCount: number;
  oldestDueDays: number;
  missingDueDateCount: number;
  creditUtilizationPct: number;
  bucketTotals: Record<string, number>;
  invoiceRows: InvoiceOutstandingRow[];
  ledgerClosingBalance: number;
  reconciliationDiff: number;
}

export function computeCustomerOutstandingSummary(params: {
  customer: SupplierCustomer;
  invoices: Invoice[];
  payments: Payment[];
  creditNotes: CreditNote[];
  debitNotes: DebitNote[];
  ledgerEntries: LedgerEntry[];
  disputes: InvoiceDispute[];
  asOfDate?: string;
  buckets?: AgeingBucketConfig[];
}): CustomerOutstandingSummary {
  const {
    customer,
    invoices,
    payments,
    creditNotes,
    debitNotes,
    ledgerEntries,
    disputes,
    asOfDate = getTodayIST(),
    buckets = DEFAULT_AGEING_BUCKETS,
  } = params;

  const custInvoices = invoices.filter(
    (i) => i.customer_id === customer.id && i.status !== 'draft' && i.status !== 'reversed'
  );
  const custPayments = payments.filter((p) => p.customer_id === customer.id && p.status === 'posted');
  const custCreditNotes = creditNotes.filter((c) => c.customer_id === customer.id && c.status === 'posted');
  const custDebitNotes = debitNotes.filter((d) => d.customer_id === customer.id && d.status === 'posted');
  const activeDisputes = disputes.filter(
    (d) => d.customer_id === customer.id && d.status !== 'resolved'
  );

  const bucketTotals: Record<string, number> = {};
  for (const b of buckets) {
    bucketTotals[b.key] = 0;
  }

  let unpaidInvoiceBalance = 0;
  let overdueOutstanding = 0;
  let dueTodayOutstanding = 0;
  let dueWithin7DaysOutstanding = 0;
  let notYetDueOutstanding = 0;
  let disputedOutstanding = 0;
  let unpaidInvoiceCount = 0;
  let overdueInvoiceCount = 0;
  let oldestDueDays = 0;
  let missingDueDateCount = 0;

  const invoiceRows: InvoiceOutstandingRow[] = [];

  for (const inv of custInvoices) {
    if (inv.invoice_date.slice(0, 10) > asOfDate) continue;

    // Use exact historical calculation when asOfDate is older than today or allocations exist;
    // always reconcile cleanly without double counting.
    const effectiveBal = computeInvoiceBalanceAsOf({
      invoice: inv,
      payments: custPayments,
      creditNotes: custCreditNotes,
      debitNotes: custDebitNotes,
      asOfDate,
    });

    if (effectiveBal <= 0) continue;

    const { dueDate, missingExplicitDueDate } = resolveInvoiceDueDate(
      inv,
      customer.credit_period_days
    );
    if (missingExplicitDueDate) missingDueDateCount += 1;

    const daysOverdue = diffDaysBetween(asOfDate, dueDate);
    const bucketKey = assignAgeingBucketKey(daysOverdue, buckets);
    bucketTotals[bucketKey] = round2((bucketTotals[bucketKey] ?? 0) + effectiveBal);

    const dispute = activeDisputes.find((d) => d.invoice_id === inv.id);
    const disputedAmt = dispute ? round2(Math.min(effectiveBal, dispute.disputed_amount || effectiveBal)) : 0;

    unpaidInvoiceBalance = round2(unpaidInvoiceBalance + effectiveBal);
    unpaidInvoiceCount += 1;

    if (dispute) {
      disputedOutstanding = round2(disputedOutstanding + disputedAmt);
    }

    if (daysOverdue > 0) {
      overdueOutstanding = round2(overdueOutstanding + effectiveBal);
      overdueInvoiceCount += 1;
      if (daysOverdue > oldestDueDays) oldestDueDays = daysOverdue;
    } else if (daysOverdue === 0) {
      dueTodayOutstanding = round2(dueTodayOutstanding + effectiveBal);
    } else {
      notYetDueOutstanding = round2(notYetDueOutstanding + effectiveBal);
      if (daysOverdue >= -7) {
        dueWithin7DaysOutstanding = round2(dueWithin7DaysOutstanding + effectiveBal);
      }
    }

    invoiceRows.push({
      invoice: inv,
      dueDate,
      missingExplicitDueDate,
      daysOverdue,
      effectiveOutstanding: effectiveBal,
      bucketKey,
      isDisputed: Boolean(dispute),
      disputedAmount: disputedAmt,
    });
  }

  // Unallocated receipts & advances (from posted payments only, never double counted)
  let unallocatedReceipts = 0;
  for (const p of custPayments) {
    if (p.payment_date.slice(0, 10) > asOfDate) continue;
    const activeAllocated = p.allocations
      .filter((a) => !a.is_reversed)
      .reduce((sum, a) => round2(sum + a.allocated_amount), 0);
    const unalloc = round2(Math.max(0, p.amount - activeAllocated));
    unallocatedReceipts = round2(unallocatedReceipts + unalloc);
  }

  // Unlinked credit notes act as customer credit advances
  const unlinkedCredits = custCreditNotes
    .filter((cn) => cn.note_date.slice(0, 10) <= asOfDate && !cn.invoice_id)
    .reduce((sum, cn) => round2(sum + cn.total_amount), 0);

  // Unlinked debit notes increase receivables
  const unlinkedDebits = custDebitNotes
    .filter((dn) => dn.note_date.slice(0, 10) <= asOfDate && !dn.invoice_id)
    .reduce((sum, dn) => round2(sum + dn.total_amount), 0);

  const openingBalanceNet =
    customer.opening_balance > 0
      ? customer.opening_balance_type === 'debit'
        ? round2(customer.opening_balance)
        : round2(-customer.opening_balance)
      : 0;

  const customerAdvances = round2(unallocatedReceipts + unlinkedCredits);
  const netOutstanding = round2(
    unpaidInvoiceBalance + unlinkedDebits + openingBalanceNet - customerAdvances
  );

  const ledgerClosingBalance = round2(
    ledgerEntries
      .filter((e) => e.customer_id === customer.id && e.entry_date.slice(0, 10) <= asOfDate)
      .reduce((sum, e) => round2(sum + e.debit - e.credit), 0)
  );

  const creditUtilizationPct =
    customer.credit_limit_enabled && customer.credit_limit > 0
      ? round2((Math.max(0, netOutstanding) / customer.credit_limit) * 100)
      : 0;

  return {
    customer,
    unpaidInvoiceBalance,
    unallocatedReceipts,
    customerAdvances,
    openingBalanceNet,
    netOutstanding,
    overdueOutstanding,
    dueTodayOutstanding,
    dueWithin7DaysOutstanding,
    notYetDueOutstanding,
    disputedOutstanding,
    unpaidInvoiceCount,
    overdueInvoiceCount,
    oldestDueDays,
    missingDueDateCount,
    creditUtilizationPct,
    bucketTotals,
    invoiceRows,
    ledgerClosingBalance,
    reconciliationDiff: round2(netOutstanding - ledgerClosingBalance),
  };
}

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'normal' | 'settled';

export interface PriorityScoreResult {
  score: number;
  level: PriorityLevel;
  reasons: string[];
  breakdown: {
    overdueDays: number;
    outstandingAmount: number;
    brokenPromises: number;
    creditUtilization: number;
    followUpInactivity: number;
  };
  recommendedAction: string;
}

export function calculatePriorityScore(params: {
  summary: CustomerOutstandingSummary;
  brokenPromiseCount: number;
  lastFollowUpDate?: string;
  config?: PriorityConfig;
  asOfDate?: string;
}): PriorityScoreResult {
  const {
    summary,
    brokenPromiseCount,
    lastFollowUpDate,
    config = DEFAULT_PRIORITY_CONFIG,
    asOfDate = getTodayIST(),
  } = params;

  const nonDisputedOutstanding = round2(
    Math.max(0, summary.netOutstanding - summary.disputedOutstanding)
  );

  // Exclude settled balances from the recovery queue
  if (nonDisputedOutstanding <= 0 && summary.overdueOutstanding <= 0) {
    return {
      score: 0,
      level: 'settled',
      reasons: summary.disputedOutstanding > 0
        ? ['Balance is under active dispute — handle separately']
        : ['No recoverable outstanding balance'],
      breakdown: {
        overdueDays: 0,
        outstandingAmount: 0,
        brokenPromises: 0,
        creditUtilization: 0,
        followUpInactivity: 0,
      },
      recommendedAction: summary.disputedOutstanding > 0 ? 'Resolve Invoice Dispute' : 'No Action Needed',
    };
  }

  const overdueFactor = Math.min(1, Math.max(0, summary.oldestDueDays) / Math.max(1, config.maxOverdueDaysCap));
  const overduePts = round2(overdueFactor * config.weights.overdueDays);

  const amountFactor = Math.min(1, nonDisputedOutstanding / Math.max(1, config.highAmountCap));
  const amountPts = round2(amountFactor * config.weights.outstandingAmount);

  const promiseFactor = Math.min(1, brokenPromiseCount / 3);
  const promisePts = round2(promiseFactor * config.weights.brokenPromises);

  const creditFactor =
    summary.customer.credit_limit_enabled && summary.customer.credit_limit > 0
      ? Math.min(1, summary.creditUtilizationPct / 100)
      : 0;
  const creditPts = round2(creditFactor * config.weights.creditUtilization);

  const daysSinceFollowUp = lastFollowUpDate
    ? Math.max(0, diffDaysBetween(asOfDate, lastFollowUpDate))
    : config.inactivityDaysCap;
  const inactivityFactor = Math.min(1, daysSinceFollowUp / Math.max(1, config.inactivityDaysCap));
  const inactivityPts = round2(inactivityFactor * config.weights.followUpInactivity);

  const totalScore = Math.min(
    100,
    Math.round(overduePts + amountPts + promisePts + creditPts + inactivityPts)
  );

  let level: PriorityLevel = 'normal';
  if (totalScore >= config.thresholds.critical) level = 'critical';
  else if (totalScore >= config.thresholds.high) level = 'high';
  else if (totalScore >= config.thresholds.medium) level = 'medium';

  const reasons: string[] = [];
  if (summary.oldestDueDays > 0) reasons.push(`Overdue by ${summary.oldestDueDays} days`);
  if (brokenPromiseCount > 0) reasons.push(`${brokenPromiseCount} broken payment promise(s)`);
  if (summary.creditUtilizationPct >= 80) reasons.push(`Credit utilization at ${summary.creditUtilizationPct.toFixed(0)}%`);
  if (nonDisputedOutstanding >= config.highAmountCap * 0.5) reasons.push('High-value outstanding balance');
  if (!lastFollowUpDate) reasons.push('No follow-up recorded yet');
  else if (daysSinceFollowUp >= 7) reasons.push(`Last follow-up ${daysSinceFollowUp} days ago`);
  if (summary.disputedOutstanding > 0) reasons.push('Includes disputed invoice(s)');

  let recommendedAction = 'Send Friendly Reminder';
  if (level === 'critical') {
    recommendedAction = brokenPromiseCount > 0 ? 'Escalate Call & Personal Visit' : 'Immediate Phone Call + Statement';
  } else if (level === 'high') {
    recommendedAction = 'Phone Follow-up & Request Payment Date';
  } else if (level === 'medium') {
    recommendedAction = 'Send Overdue WhatsApp Reminder';
  }

  return {
    score: totalScore,
    level,
    reasons,
    breakdown: {
      overdueDays: overduePts,
      outstandingAmount: amountPts,
      brokenPromises: promisePts,
      creditUtilization: creditPts,
      followUpInactivity: inactivityPts,
    },
    recommendedAction,
  };
}

/**
 * Reconciles a payment commitment with eligible posted payments,
 * preventing duplicate receipts and handling reversals & partial payments.
 */
export function reconcileCommitmentTotals(params: {
  commitment: PaymentCommitment;
  allocations: CommitmentAllocation[];
  payments: Payment[];
  asOfDate?: string;
}): {
  receivedAmount: number;
  remainingAmount: number;
  status: PaymentCommitment['status'];
} {
  const { commitment, allocations, payments, asOfDate = getTodayIST() } = params;
  if (commitment.status === 'cancelled') {
    return {
      receivedAmount: commitment.received_amount,
      remainingAmount: round2(Math.max(0, commitment.promised_amount - commitment.received_amount)),
      status: 'cancelled',
    };
  }

  const seenPaymentIds = new Set<string>();
  let received = 0;

  for (const alloc of allocations) {
    if (alloc.commitment_id !== commitment.id) continue;
    if (alloc.is_reversed) continue;
    if (seenPaymentIds.has(alloc.payment_id)) continue; // duplicate prevention
    const payment = payments.find((p) => p.id === alloc.payment_id);
    if (payment && payment.status === 'reversed') continue; // honor receipt reversal
    seenPaymentIds.add(alloc.payment_id);
    received = round2(received + alloc.allocated_amount);
  }

  const remaining = round2(Math.max(0, commitment.promised_amount - received));

  let status: PaymentCommitment['status'] = commitment.status;
  if (received >= commitment.promised_amount && commitment.promised_amount > 0) {
    status = 'fulfilled';
  } else if (received > 0 && remaining > 0) {
    status = commitment.promised_date < asOfDate ? 'broken' : 'partially_fulfilled';
  } else if (commitment.promised_date < asOfDate) {
    status = 'broken';
  } else if (commitment.promised_date === asOfDate) {
    status = 'due_today';
  } else {
    status = commitment.reschedule_count > 0 ? 'rescheduled' : 'upcoming';
  }

  return {
    receivedAmount: received,
    remainingAmount: remaining,
    status,
  };
}

export interface RecoveryCustomerRow {
  summary: CustomerOutstandingSummary;
  profile?: CustomerRecoveryProfile;
  priority: PriorityScoreResult;
  lastFollowUp?: RecoveryFollowUp;
  nextFollowUpDate?: string;
  activeCommitment?: PaymentCommitment;
  brokenPromiseCount: number;
  statusLabel: string;
}
