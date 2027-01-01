export type RecoveryRiskBand = 'critical' | 'high' | 'medium' | 'low';
export type RecoveryLanguage = 'hinglish' | 'english' | 'hindi';
export type RecoveryChannel = 'whatsapp_manual' | 'whatsapp_api' | 'sms' | 'email' | 'call';
export type CommitmentStatus =
  | 'upcoming'
  | 'due_today'
  | 'partially_kept'
  | 'kept'
  | 'broken'
  | 'rescheduled'
  | 'cancelled';
export type DisputeStatus = 'open' | 'under_review' | 'resolved' | 'rejected';

export interface RecoveryPriorityConfig {
  weights: {
    overdueDays: number;
    outstandingAmount: number;
    brokenPromises: number;
    creditUtilization: number;
    followUpInactivity: number;
  };
  thresholds: {
    critical: number;
    high: number;
    medium: number;
  };
  highAmountCap: number;
  inactivityDaysCap: number;
  maxOverdueDaysCap: number;
}

export interface RecoverySettingsRecord {
  tenant_id: string;
  timezone: string;
  automation_enabled: boolean;
  provider_mode: string;
  quiet_hours_start: string;
  quiet_hours_end: string;
  working_days: number[];
  daily_message_limit: number;
  priority_config: RecoveryPriorityConfig;
  ageing_buckets: Array<{
    key: string;
    label: string;
    minDays: number | null;
    maxDays: number | null;
  }>;
  auto_pause_enabled: boolean;
  auto_pause_overdue_days: number;
  auto_pause_min_amount: number;
  auto_resume_on_payment: boolean;
  updated_at?: string;
}

export interface CustomerRecoveryProfile {
  tenant_id: string;
  customer_id: string;
  collection_contact_person?: string | null;
  collection_mobile?: string | null;
  collection_email?: string | null;
  preferred_language: RecoveryLanguage;
  preferred_channel: RecoveryChannel;
  assigned_executive_id?: string | null;
  reminder_consent: boolean;
  reminder_paused: boolean;
  reminder_pause_until?: string | null;
  reminder_pause_reason?: string | null;
  custom_reminder_rules?: string | null;
  updated_at?: string;
}

export interface RecoveryFollowup {
  id: string;
  tenant_id: string;
  customer_id: string;
  followup_date: string;
  followup_time: string;
  contact_method: string;
  contact_person: string;
  customer_response: string;
  outstanding_amount: number;
  remarks: string;
  expected_payment_amount?: number | null;
  expected_payment_date?: string | null;
  next_followup_date?: string | null;
  assigned_staff_id?: string | null;
  assigned_staff_name?: string | null;
  linked_invoice_ids: string[];
  status: string;
  history: unknown[];
  created_by?: string | null;
  created_at: string;
}

export interface PaymentCommitment {
  id: string;
  tenant_id: string;
  customer_id: string;
  commitment_date: string;
  promised_date: string;
  promised_amount: number;
  received_amount: number;
  remaining_amount: number;
  linked_invoice_ids: string[];
  assigned_executive_id?: string | null;
  assigned_executive_name?: string | null;
  remarks: string;
  status: CommitmentStatus;
  original_promised_date?: string | null;
  reschedule_count: number;
  reschedule_history: Array<{
    from_date: string;
    to_date: string;
    reason: string;
    changed_at: string;
  }>;
  created_at: string;
}

export interface InvoiceDispute {
  id: string;
  tenant_id: string;
  customer_id: string;
  invoice_id: string;
  reason: string;
  disputed_amount: number;
  status: DisputeStatus;
  opened_by?: string | null;
  opened_at: string;
  resolved_at?: string | null;
  resolution_notes?: string | null;
}

export interface ReminderTemplate {
  id: string;
  tenant_id: string;
  template_key: string;
  name: string;
  language: RecoveryLanguage;
  body: string;
  is_default: boolean;
  updated_at?: string;
}

export interface ReminderSchedule {
  id: string;
  tenant_id: string;
  trigger_type: 'before_due' | 'on_due' | 'after_due' | 'broken_promise';
  label: string;
  days_offset: number;
  enabled: boolean;
  channel: RecoveryChannel;
  template_key: string;
  language: RecoveryLanguage;
  send_time: string;
  min_overdue_amount: number;
  max_reminders: number;
  selected_customer_ids: string[];
  excluded_customer_ids: string[];
}

export interface ReminderDeliveryLog {
  id: string;
  tenant_id: string;
  customer_id: string;
  reminder_date: string;
  channel: string;
  template_key?: string | null;
  language: string;
  message_preview: string;
  outstanding_amount: number;
  linked_invoice_ids: string[];
  linked_invoice_numbers: string[];
  status: string;
  sent_by: string;
  idempotency_key: string;
  provider_name: string;
  failure_reason?: string | null;
  retry_count: number;
  created_at: string;
}

export const DEFAULT_PRIORITY_CONFIG: RecoveryPriorityConfig = {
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
  highAmountCap: 200000,
  inactivityDaysCap: 15,
  maxOverdueDaysCap: 90,
};

export const DEFAULT_REMINDER_TEMPLATES: Array<{
  template_key: string;
  name: string;
  language: RecoveryLanguage;
  body: string;
  is_default: boolean;
}> = [
  {
    template_key: 'before_due',
    name: 'Courtesy Reminder (Before Due)',
    language: 'hinglish',
    body: 'Namaste {{customer_name}} ji, {{supplier_name}} se gentle reminder. Aapke invoice {{invoice_numbers}} ka amount {{amount}} upcoming due date {{due_date}} ko due hai. Kripya samay par payment arrange karein. Dhanyawad!',
    is_default: true,
  },
  {
    template_key: 'on_due',
    name: 'Payment Due Today',
    language: 'hinglish',
    body: 'Namaste {{customer_name}} ji, aapka balance {{amount}} ({{invoice_numbers}}) aaj due hai. Kripya aaj payment clear karke UTR/screenshot share karein. — {{supplier_name}}',
    is_default: true,
  },
  {
    template_key: 'overdue_friendly',
    name: 'Overdue Follow-Up (Friendly)',
    language: 'hinglish',
    body: 'Namaste {{customer_name}} ji, {{supplier_name}} ka {{amount}} overdue hai ({{overdue_days}} din se). Invoice: {{invoice_numbers}}. Kripya payment date confirm karein taaki supply smooth chalti rahe.',
    is_default: true,
  },
  {
    template_key: 'broken_promise',
    name: 'Broken Commitment (Firm)',
    language: 'english',
    body: 'Dear {{customer_name}}, your committed payment of {{amount}} against {{invoice_numbers}} has not been received yet. To avoid temporary order pause, please clear the dues today and share confirmation. — {{supplier_name}}',
    is_default: true,
  },
];

export interface Ageing8Buckets {
  notDue: number;
  dueToday: number;
  d1to7: number;
  d8to15: number;
  d16to30: number;
  d31to60: number;
  d61to90: number;
  d90Plus: number;
  totalOutstanding: number;
  totalOverdue: number;
  maxOverdueDays: number;
  unpaidInvoices: Array<{
    id: string;
    invoice_number: string;
    due_date: string;
    balance: number;
    daysOverdue: number;
  }>;
}

export interface CustomerRecoverySummary {
  customerId: string;
  businessName: string;
  contactPerson: string;
  mobile: string;
  email: string;
  ordersPaused: boolean;
  ordersPausedReason: string | null;
  autoPauseExempt: boolean;
  ageing: Ageing8Buckets;
  disputedAmount: number;
  netRecoverable: number;
  openDisputesCount: number;
  activeCommitmentsCount: number;
  brokenPromisesCount: number;
  keptPromisesCount: number;
  reliabilityPct: number;
  creditUtilizationPct: number;
  daysSinceLastFollowup: number | null;
  lastFollowupDate: string | null;
  priorityScore: number;
  riskBand: RecoveryRiskBand;
  escalationStage: 1 | 2 | 3 | 4 | 5;
  recommendedAction: string;
  shouldRecommendPause: boolean;
  remindersPaused: boolean;
  reminderPauseReason: string | null;
  preferredLanguage: RecoveryLanguage;
}

function diffDaysFromToday(dateStr?: string | null, today = new Date()): number {
  if (!dateStr) return 0;
  const target = new Date(dateStr.slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return 0;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.floor((start.getTime() - target.getTime()) / 86400000);
}

export function compute8BucketAgeing(
  invoices: Array<{
    id: string;
    invoice_number: string;
    due_date?: string | null;
    invoice_date?: string | null;
    balance_due?: number;
    grand_total?: number;
    paid_amount?: number;
    status?: string;
  }>,
  today = new Date()
): Ageing8Buckets {
  const out: Ageing8Buckets = {
    notDue: 0,
    dueToday: 0,
    d1to7: 0,
    d8to15: 0,
    d16to30: 0,
    d31to60: 0,
    d61to90: 0,
    d90Plus: 0,
    totalOutstanding: 0,
    totalOverdue: 0,
    maxOverdueDays: 0,
    unpaidInvoices: [],
  };

  for (const inv of invoices) {
    if (inv.status === 'cancelled' || inv.status === 'void' || inv.status === 'draft') continue;
    const balance =
      typeof inv.balance_due === 'number'
        ? inv.balance_due
        : Math.max(0, (inv.grand_total ?? 0) - (inv.paid_amount ?? 0));
    if (balance <= 0.01) continue;

    const dueDate = inv.due_date || inv.invoice_date || '';
    const daysOverdue = diffDaysFromToday(dueDate, today);

    out.totalOutstanding += balance;
    out.unpaidInvoices.push({
      id: inv.id,
      invoice_number: inv.invoice_number,
      due_date: dueDate,
      balance,
      daysOverdue: Math.max(0, daysOverdue),
    });

    if (daysOverdue < 0) {
      out.notDue += balance;
    } else if (daysOverdue === 0) {
      out.dueToday += balance;
    } else {
      out.totalOverdue += balance;
      if (daysOverdue > out.maxOverdueDays) out.maxOverdueDays = daysOverdue;
      if (daysOverdue <= 7) out.d1to7 += balance;
      else if (daysOverdue <= 15) out.d8to15 += balance;
      else if (daysOverdue <= 30) out.d16to30 += balance;
      else if (daysOverdue <= 60) out.d31to60 += balance;
      else if (daysOverdue <= 90) out.d61to90 += balance;
      else out.d90Plus += balance;
    }
  }

  out.unpaidInvoices.sort((a, b) => b.daysOverdue - a.daysOverdue);
  return out;
}

export function evaluateCommitmentStatus(c: PaymentCommitment, today = new Date()): CommitmentStatus {
  if (c.status === 'cancelled') return 'cancelled';
  if (c.remaining_amount <= 0.01 || c.received_amount >= c.promised_amount - 0.01) return 'kept';
  const daysPast = diffDaysFromToday(c.promised_date, today);
  if (daysPast > 0) return c.received_amount > 0 ? 'partially_kept' : 'broken';
  if (daysPast === 0) return 'due_today';
  if (c.status === 'rescheduled') return 'rescheduled';
  return c.received_amount > 0 ? 'partially_kept' : 'upcoming';
}

export function buildCustomerRecoveryQueue(params: {
  customers: Array<{
    id: string;
    business_name: string;
    contact_person: string;
    mobile: string;
    email: string;
    credit_limit: number;
    orders_paused?: boolean;
    orders_paused_reason?: string | null;
    auto_pause_exempt?: boolean;
  }>;
  invoices: Array<{
    id: string;
    customer_id: string;
    invoice_number: string;
    due_date?: string | null;
    invoice_date?: string | null;
    balance_due?: number;
    grand_total?: number;
    paid_amount?: number;
    status?: string;
  }>;
  followups: RecoveryFollowup[];
  commitments: PaymentCommitment[];
  disputes: InvoiceDispute[];
  profiles: CustomerRecoveryProfile[];
  settings?: RecoverySettingsRecord | null;
  today?: Date;
}): CustomerRecoverySummary[] {
  const today = params.today ?? new Date();
  const cfg = params.settings?.priority_config ?? DEFAULT_PRIORITY_CONFIG;
  const autoPauseDays = params.settings?.auto_pause_overdue_days ?? 30;
  const autoPauseMin = params.settings?.auto_pause_min_amount ?? 0;

  const profileMap = new Map(params.profiles.map((p) => [p.customer_id, p]));
  const rows: CustomerRecoverySummary[] = [];

  for (const cust of params.customers) {
    const custInvs = params.invoices.filter((i) => i.customer_id === cust.id);
    const ageing = compute8BucketAgeing(custInvs, today);
    const custDisputes = params.disputes.filter(
      (d) => d.customer_id === cust.id && (d.status === 'open' || d.status === 'under_review')
    );
    const disputedAmount = custDisputes.reduce((sum, d) => sum + Number(d.disputed_amount || 0), 0);
    const netRecoverable = Math.max(0, ageing.totalOverdue - disputedAmount);

    const custCommitments = params.commitments.filter((c) => c.customer_id === cust.id);
    let brokenPromisesCount = 0;
    let keptPromisesCount = 0;
    let activeCommitmentsCount = 0;
    for (const cm of custCommitments) {
      const st = evaluateCommitmentStatus(cm, today);
      if (st === 'broken') brokenPromisesCount++;
      else if (st === 'kept') keptPromisesCount++;
      else if (st === 'upcoming' || st === 'due_today' || st === 'rescheduled' || st === 'partially_kept') {
        activeCommitmentsCount++;
      }
    }

    const totalClosed = keptPromisesCount + brokenPromisesCount;
    const reliabilityPct = totalClosed > 0 ? Math.round((keptPromisesCount / totalClosed) * 100) : 100;

    const custFollowups = params.followups
      .filter((f) => f.customer_id === cust.id)
      .sort((a, b) => (b.followup_date || '').localeCompare(a.followup_date || ''));
    const lastFollowupDate = custFollowups[0]?.followup_date ?? null;
    const daysSinceLastFollowup = lastFollowupDate
      ? Math.max(0, diffDaysFromToday(lastFollowupDate, today))
      : null;

    const creditUtilizationPct =
      cust.credit_limit > 0
        ? Math.min(150, Math.round((ageing.totalOutstanding / cust.credit_limit) * 100))
        : 0;

    // Weighted Priority Score (0-100)
    const overdueNorm = Math.min(1, ageing.maxOverdueDays / Math.max(1, cfg.maxOverdueDaysCap));
    const amountNorm = Math.min(1, netRecoverable / Math.max(1, cfg.highAmountCap));
    const brokenNorm = Math.min(1, brokenPromisesCount / 3);
    const creditNorm = Math.min(1, creditUtilizationPct / 100);
    const inactivityNorm =
      ageing.totalOverdue > 0
        ? Math.min(1, (daysSinceLastFollowup ?? cfg.inactivityDaysCap) / Math.max(1, cfg.inactivityDaysCap))
        : 0;

    const totalWeight =
      cfg.weights.overdueDays +
      cfg.weights.outstandingAmount +
      cfg.weights.brokenPromises +
      cfg.weights.creditUtilization +
      cfg.weights.followUpInactivity;
    const safeWeight = totalWeight > 0 ? totalWeight : 100;

    const rawScore =
      (overdueNorm * cfg.weights.overdueDays +
        amountNorm * cfg.weights.outstandingAmount +
        brokenNorm * cfg.weights.brokenPromises +
        creditNorm * cfg.weights.creditUtilization +
        inactivityNorm * cfg.weights.followUpInactivity) /
      safeWeight;
    const priorityScore = Math.round(rawScore * 100);

    const riskBand: RecoveryRiskBand =
      priorityScore >= cfg.thresholds.critical
        ? 'critical'
        : priorityScore >= cfg.thresholds.high
          ? 'high'
          : priorityScore >= cfg.thresholds.medium
            ? 'medium'
            : 'low';

    let escalationStage: 1 | 2 | 3 | 4 | 5 = 1;
    let recommendedAction = 'Courtesy Pre-Due Reminder';
    if (ageing.maxOverdueDays >= autoPauseDays || brokenPromisesCount >= 2) {
      escalationStage = 5;
      recommendedAction = cust.orders_paused ? 'Orders Paused — Collect Dues' : 'Pause Orders (Overdue Hold)';
    } else if (ageing.maxOverdueDays >= 16 || brokenPromisesCount >= 1) {
      escalationStage = 4;
      recommendedAction = 'Firm Escalation & Manager Call';
    } else if (ageing.maxOverdueDays >= 8) {
      escalationStage = 3;
      recommendedAction = 'Phone Call & Lock PTP Date';
    } else if (ageing.maxOverdueDays >= 1) {
      escalationStage = 2;
      recommendedAction = 'Friendly WhatsApp Follow-Up';
    }

    const shouldRecommendPause =
      !cust.orders_paused &&
      !cust.auto_pause_exempt &&
      netRecoverable > autoPauseMin &&
      (ageing.maxOverdueDays >= autoPauseDays || brokenPromisesCount >= 2);

    const profile = profileMap.get(cust.id);
    const todayIso = today.toISOString().slice(0, 10);
    const remindersPaused = Boolean(
      profile?.reminder_paused ||
        (profile?.reminder_pause_until && profile.reminder_pause_until >= todayIso) ||
        profile?.reminder_consent === false
    );

    if (
      ageing.totalOutstanding > 0.01 ||
      cust.orders_paused ||
      activeCommitmentsCount > 0 ||
      custDisputes.length > 0
    ) {
      rows.push({
        customerId: cust.id,
        businessName: cust.business_name,
        contactPerson: profile?.collection_contact_person || cust.contact_person,
        mobile: profile?.collection_mobile || cust.mobile,
        email: profile?.collection_email || cust.email,
        ordersPaused: Boolean(cust.orders_paused),
        ordersPausedReason: cust.orders_paused_reason ?? null,
        autoPauseExempt: Boolean(cust.auto_pause_exempt),
        ageing,
        disputedAmount,
        netRecoverable,
        openDisputesCount: custDisputes.length,
        activeCommitmentsCount,
        brokenPromisesCount,
        keptPromisesCount,
        reliabilityPct,
        creditUtilizationPct,
        daysSinceLastFollowup,
        lastFollowupDate,
        priorityScore,
        riskBand,
        escalationStage,
        recommendedAction,
        shouldRecommendPause,
        remindersPaused,
        reminderPauseReason: profile?.reminder_pause_reason ?? null,
        preferredLanguage: profile?.preferred_language ?? 'hinglish',
      });
    }
  }

  return rows.sort((a, b) => {
    if (a.ordersPaused !== b.ordersPaused) return a.ordersPaused ? -1 : 1;
    return b.priorityScore - a.priorityScore || b.netRecoverable - a.netRecoverable;
  });
}

export function renderRecoveryTemplate(
  templateBody: string,
  vars: {
    customer_name: string;
    supplier_name: string;
    amount: string;
    invoice_numbers: string;
    due_date: string;
    overdue_days: string;
  }
): string {
  return templateBody
    .replace(/\{\{customer_name\}\}/g, vars.customer_name)
    .replace(/\{\{supplier_name\}\}/g, vars.supplier_name)
    .replace(/\{\{amount\}\}/g, vars.amount)
    .replace(/\{\{invoice_numbers\}\}/g, vars.invoice_numbers || 'Open Invoices')
    .replace(/\{\{due_date\}\}/g, vars.due_date || 'Immediate')
    .replace(/\{\{overdue_days\}\}/g, vars.overdue_days || '0');
}

export function isWithinQuietHours(settings?: RecoverySettingsRecord | null, now = new Date()): boolean {
  if (!settings) return false;
  const start = settings.quiet_hours_start || '20:00';
  const end = settings.quiet_hours_end || '09:00';
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const cur = `${hh}:${mm}`;
  if (start > end) {
    return cur >= start || cur < end;
  }
  return cur >= start && cur < end;
}
