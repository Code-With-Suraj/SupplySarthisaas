import { PlanFeatureKey } from '@/types/database';

export type RecoveryPermission =
  | 'view_recovery_dashboard'
  | 'view_outstanding_details'
  | 'create_followup'
  | 'update_followup'
  | 'assign_followup'
  | 'record_payment_commitment'
  | 'view_payment_commitment'
  | 'send_manual_reminder'
  | 'configure_automated_reminders'
  | 'view_reminder_history'
  | 'export_recovery_reports'
  | 'manage_recovery_settings';

export const RECOVERY_PERMISSIONS_META: Array<{
  key: RecoveryPermission;
  label: string;
  description: string;
}> = [
  { key: 'view_recovery_dashboard', label: 'View Recovery Dashboard', description: 'Access recovery KPIs, charts, and action queues' },
  { key: 'view_outstanding_details', label: 'View Outstanding Details', description: 'View customer net/overdue/disputed balances and ageing' },
  { key: 'create_followup', label: 'Create Follow-up', description: 'Log new customer follow-up calls, visits, or messages' },
  { key: 'update_followup', label: 'Update Follow-up', description: 'Edit follow-up remarks, status, and next follow-up date' },
  { key: 'assign_followup', label: 'Assign Follow-up', description: 'Assign or bulk-assign customers and follow-ups to staff' },
  { key: 'record_payment_commitment', label: 'Record Payment Commitment', description: 'Create, reschedule, or cancel promise-to-pay records' },
  { key: 'view_payment_commitment', label: 'View Payment Commitment', description: 'View customer payment commitments and fulfillment' },
  { key: 'send_manual_reminder', label: 'Send Manual Reminder', description: 'Open WhatsApp or prepare manual payment reminders' },
  { key: 'configure_automated_reminders', label: 'Configure Automated Reminders', description: 'Configure reminder rules, schedule, and provider settings' },
  { key: 'view_reminder_history', label: 'View Reminder History', description: 'View reminder queue, delivery status, and failure logs' },
  { key: 'export_recovery_reports', label: 'Export Recovery Reports', description: 'Export recovery reports to PDF, Excel, or Print' },
  { key: 'manage_recovery_settings', label: 'Manage Recovery Settings', description: 'Configure priority weights, ageing buckets, and templates' },
];

export type FeatureOverrideMode = 'inherit' | 'force_enable' | 'force_disable';

export interface TenantFeatureOverride {
  id: string;
  tenant_id: string;
  feature_key: PlanFeatureKey;
  mode: FeatureOverrideMode;
  is_temporary: boolean;
  starts_at?: string | null;
  expires_at?: string | null;
  reason: string;
  internal_remarks?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface FeatureChangeAudit {
  id: string;
  scope: 'plan' | 'tenant_override';
  target_id: string; // plan_code or tenant_id
  feature_key: PlanFeatureKey;
  previous_value: string;
  new_value: string;
  reason?: string;
  actor_name: string;
  created_at: string;
}

export type ReminderLanguage = 'en' | 'hi' | 'hinglish';
export type ReminderChannel = 'whatsapp_manual' | 'whatsapp_api' | 'email' | 'internal';

export interface CustomerRecoveryProfile {
  customer_id: string;
  tenant_id: string;
  collection_contact_person?: string;
  collection_mobile?: string;
  collection_email?: string;
  preferred_language: ReminderLanguage;
  preferred_channel: ReminderChannel;
  assigned_executive_id?: string;
  reminder_consent: boolean;
  reminder_paused: boolean;
  reminder_pause_until?: string | null;
  reminder_pause_reason?: string;
  custom_reminder_rules?: string;
  updated_at: string;
}

export type ContactMethod = 'phone' | 'whatsapp' | 'email' | 'personal_visit' | 'other';

export type CustomerResponseType =
  | 'will_pay_today'
  | 'will_pay_tomorrow'
  | 'will_pay_later'
  | 'partial_payment_expected'
  | 'payment_already_made'
  | 'invoice_not_received'
  | 'invoice_disputed'
  | 'statement_required'
  | 'unable_to_contact'
  | 'requested_additional_time'
  | 'other';

export type FollowUpStatus = 'pending' | 'completed' | 'rescheduled' | 'escalated' | 'cancelled';

export interface RecoveryFollowUp {
  id: string;
  tenant_id: string;
  customer_id: string;
  followup_date: string;
  followup_time: string;
  contact_method: ContactMethod;
  contact_person: string;
  customer_response: CustomerResponseType;
  outstanding_amount: number;
  remarks: string;
  expected_payment_amount?: number;
  expected_payment_date?: string;
  next_followup_date?: string;
  assigned_staff_id?: string;
  assigned_staff_name?: string;
  linked_invoice_ids: string[];
  attachment_name?: string;
  attachment_url?: string;
  status: FollowUpStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  history: Array<{
    at: string;
    actor: string;
    note: string;
  }>;
}

export type CommitmentStatus =
  | 'upcoming'
  | 'due_today'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'broken'
  | 'rescheduled'
  | 'cancelled';

export interface CommitmentAllocation {
  id: string;
  tenant_id: string;
  commitment_id: string;
  payment_id: string;
  receipt_number: string;
  allocated_amount: number;
  allocated_date: string;
  is_reversed: boolean;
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
  assigned_executive_id?: string;
  assigned_executive_name?: string;
  remarks: string;
  status: CommitmentStatus;
  original_promised_date?: string;
  reschedule_count: number;
  reschedule_history: Array<{
    previous_date: string;
    new_date: string;
    previous_amount: number;
    new_amount: number;
    reason: string;
    changed_by: string;
    changed_at: string;
  }>;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceDispute {
  id: string;
  tenant_id: string;
  customer_id: string;
  invoice_id: string;
  reason: string;
  disputed_amount: number;
  status: 'open' | 'under_review' | 'resolved';
  opened_by: string;
  opened_at: string;
  resolved_at?: string;
  resolution_notes?: string;
}

export type ReminderTemplateKey =
  | 'friendly_reminder'
  | 'overdue_payment'
  | 'payment_promise'
  | 'statement_sharing';

export interface ReminderTemplate {
  id: string;
  tenant_id: string;
  key: ReminderTemplateKey;
  name: string;
  language: ReminderLanguage;
  body: string;
  is_default: boolean;
  updated_at: string;
}

export type AutomationTriggerType =
  | 'before_due_3d'
  | 'on_due_date'
  | 'overdue_3d'
  | 'overdue_7d'
  | 'overdue_15d'
  | 'overdue_30d'
  | 'promise_due_today'
  | 'promise_missed';

export interface AutomationRule {
  id: string;
  tenant_id: string;
  trigger: AutomationTriggerType;
  label: string;
  days_offset: number;
  enabled: boolean;
  channel: ReminderChannel;
  template_key: ReminderTemplateKey;
  language: ReminderLanguage;
  send_time: string; // HH:mm in Asia/Kolkata
  min_overdue_amount: number;
  max_reminders: number;
  selected_customer_ids?: string[]; // empty/undefined means all eligible
  excluded_customer_ids: string[];
}

export type ReminderStatus =
  | 'prepared'
  | 'whatsapp_opened'
  | 'manually_confirmed_sent'
  | 'queued'
  | 'processing'
  | 'sent'
  | 'delivered'
  | 'read'
  | 'failed'
  | 'cancelled';

export interface ReminderLog {
  id: string;
  tenant_id: string;
  customer_id: string;
  customer_name: string;
  reminder_date: string;
  channel: ReminderChannel;
  template_key?: ReminderTemplateKey;
  language: ReminderLanguage;
  message_preview: string;
  outstanding_amount: number;
  linked_invoice_ids: string[];
  linked_invoice_numbers: string[];
  status: ReminderStatus;
  sent_by: string;
  idempotency_key: string;
  provider_name: string;
  provider_reference?: string;
  failure_reason?: string;
  retry_count: number;
  next_retry_at?: string;
  created_at: string;
  updated_at: string;
}

export interface PriorityConfig {
  weights: {
    overdueDays: number; // default 30
    outstandingAmount: number; // default 25
    brokenPromises: number; // default 20
    creditUtilization: number; // default 15
    followUpInactivity: number; // default 10
  };
  thresholds: {
    critical: number; // default 80
    high: number; // default 60
    medium: number; // default 40
  };
  maxOverdueDaysCap: number; // default 90
  highAmountCap: number; // default 200000
  inactivityDaysCap: number; // default 15
}

export interface AgeingBucketConfig {
  key: string;
  label: string;
  minDays: number | null; // null for Not Yet Due
  maxDays: number | null; // null for Above N
}

export interface RecoverySettings {
  tenant_id: string;
  timezone: string; // 'Asia/Kolkata'
  automation_enabled: boolean;
  provider_mode: 'mock' | 'whatsapp_cloud' | 'email_smtp';
  provider_connected: boolean;
  quiet_hours_start: string; // '20:00'
  quiet_hours_end: string; // '09:00'
  working_days: number[]; // 1=Mon ... 6=Sat
  daily_message_limit: number;
  priority_config: PriorityConfig;
  ageing_buckets: AgeingBucketConfig[];
  updated_at: string;
}

export interface SavedRecoveryView {
  id: string;
  tenant_id: string;
  name: string;
  filters: {
    priority?: string;
    status?: string;
    assignedStaffId?: string;
    minOverdue?: number;
    search?: string;
  };
  created_at: string;
}
