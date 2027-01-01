import { supabase } from '@/lib/supabase';
import {
  CustomerRecoveryProfile,
  DEFAULT_PRIORITY_CONFIG,
  DEFAULT_REMINDER_TEMPLATES,
  DisputeStatus,
  InvoiceDispute,
  PaymentCommitment,
  RecoveryFollowup,
  RecoveryLanguage,
  RecoverySettingsRecord,
  ReminderDeliveryLog,
  ReminderSchedule,
  ReminderTemplate,
} from '@/features/recovery/services/recoveryEngine';

export interface RecoveryBundle {
  settings: RecoverySettingsRecord | null;
  profiles: CustomerRecoveryProfile[];
  followups: RecoveryFollowup[];
  commitments: PaymentCommitment[];
  disputes: InvoiceDispute[];
  templates: ReminderTemplate[];
  schedules: ReminderSchedule[];
  deliveryLogs: ReminderDeliveryLog[];
}

export async function fetchRecoveryBundle(tenantId: string): Promise<RecoveryBundle> {
  if (!supabase || !tenantId) {
    return {
      settings: null,
      profiles: [],
      followups: [],
      commitments: [],
      disputes: [],
      templates: [],
      schedules: [],
      deliveryLogs: [],
    };
  }

  const [sRes, pRes, fRes, cRes, dRes, tRes, scRes, lRes] = await Promise.all([
    supabase.from('recovery_settings').select('*').eq('tenant_id', tenantId).maybeSingle(),
    supabase.from('customer_recovery_profiles').select('*').eq('tenant_id', tenantId),
    supabase.from('recovery_followups').select('*').eq('tenant_id', tenantId).order('followup_date', { ascending: false }),
    supabase.from('payment_commitments').select('*').eq('tenant_id', tenantId).order('promised_date', { ascending: true }),
    supabase.from('invoice_disputes').select('*').eq('tenant_id', tenantId).order('opened_at', { ascending: false }),
    supabase.from('reminder_templates').select('*').eq('tenant_id', tenantId).order('template_key'),
    supabase.from('reminder_schedules').select('*').eq('tenant_id', tenantId).order('days_offset'),
    supabase.from('reminder_delivery_logs').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(200),
  ]);

  return {
    settings: (sRes.data as RecoverySettingsRecord | null) ?? null,
    profiles: (pRes.data as CustomerRecoveryProfile[]) ?? [],
    followups: (fRes.data as RecoveryFollowup[]) ?? [],
    commitments: (cRes.data as PaymentCommitment[]) ?? [],
    disputes: (dRes.data as InvoiceDispute[]) ?? [],
    templates: (tRes.data as ReminderTemplate[]) ?? [],
    schedules: (scRes.data as ReminderSchedule[]) ?? [],
    deliveryLogs: (lRes.data as ReminderDeliveryLog[]) ?? [],
  };
}

export async function ensureDefaultRecoveryConfig(tenantId: string): Promise<void> {
  if (!supabase || !tenantId) return;

  const { data: existingSettings } = await supabase
    .from('recovery_settings')
    .select('tenant_id')
    .eq('tenant_id', tenantId)
    .maybeSingle();

  if (!existingSettings) {
    await supabase.from('recovery_settings').insert({
      tenant_id: tenantId,
      timezone: 'Asia/Kolkata',
      automation_enabled: false,
      provider_mode: 'whatsapp_manual',
      quiet_hours_start: '20:00',
      quiet_hours_end: '09:00',
      working_days: [1, 2, 3, 4, 5, 6],
      daily_message_limit: 200,
      priority_config: DEFAULT_PRIORITY_CONFIG,
      auto_pause_enabled: false,
      auto_pause_overdue_days: 30,
      auto_pause_min_amount: 0,
      auto_resume_on_payment: true,
    });
  }

  const { data: existingTemplates } = await supabase
    .from('reminder_templates')
    .select('id')
    .eq('tenant_id', tenantId)
    .limit(1);

  if (!existingTemplates || existingTemplates.length === 0) {
    await supabase.from('reminder_templates').insert(
      DEFAULT_REMINDER_TEMPLATES.map((tpl) => ({
        tenant_id: tenantId,
        ...tpl,
      }))
    );
  }
}

export async function sbSaveRecoverySettings(settings: Partial<RecoverySettingsRecord> & { tenant_id: string }) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase
    .from('recovery_settings')
    .upsert({ ...settings, updated_at: new Date().toISOString() }, { onConflict: 'tenant_id' });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbSetCustomerOrderPause(params: {
  tenantId: string;
  customerId: string;
  paused: boolean;
  reason?: string;
  autoPauseExempt?: boolean;
}) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.rpc('set_customer_order_pause_rpc', {
    p_tenant_id: params.tenantId,
    p_customer_id: params.customerId,
    p_paused: params.paused,
    p_reason: params.reason ?? null,
    p_auto_pause_exempt: params.autoPauseExempt ?? null,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbLogFollowup(payload: {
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
  assigned_staff_name?: string | null;
  linked_invoice_ids?: string[];
  status?: string;
}) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.from('recovery_followups').insert({
    ...payload,
    linked_invoice_ids: payload.linked_invoice_ids ?? [],
    status: payload.status ?? 'completed',
    history: [],
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbCreateCommitment(payload: {
  tenant_id: string;
  customer_id: string;
  promised_date: string;
  promised_amount: number;
  linked_invoice_ids?: string[];
  assigned_executive_name?: string | null;
  remarks?: string;
}) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.from('payment_commitments').insert({
    tenant_id: payload.tenant_id,
    customer_id: payload.customer_id,
    promised_date: payload.promised_date,
    original_promised_date: payload.promised_date,
    promised_amount: payload.promised_amount,
    received_amount: 0,
    remaining_amount: payload.promised_amount,
    linked_invoice_ids: payload.linked_invoice_ids ?? [],
    assigned_executive_name: payload.assigned_executive_name ?? null,
    remarks: payload.remarks ?? '',
    status: 'upcoming',
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbRescheduleCommitment(params: {
  tenantId: string;
  commitmentId: string;
  newDate: string;
  reason: string;
}) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.rpc('reschedule_payment_commitment_rpc', {
    p_tenant_id: params.tenantId,
    p_commitment_id: params.commitmentId,
    p_new_date: params.newDate,
    p_reason: params.reason,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbOpenDispute(payload: {
  tenant_id: string;
  customer_id: string;
  invoice_id: string;
  reason: string;
  disputed_amount: number;
}) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.from('invoice_disputes').insert({
    ...payload,
    status: 'open',
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbResolveDispute(params: {
  tenantId: string;
  disputeId: string;
  status: DisputeStatus;
  resolutionNotes: string;
}) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.rpc('resolve_invoice_dispute_rpc', {
    p_tenant_id: params.tenantId,
    p_dispute_id: params.disputeId,
    p_status: params.status,
    p_resolution_notes: params.resolutionNotes,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbUpsertTemplate(payload: {
  id?: string;
  tenant_id: string;
  template_key: string;
  name: string;
  language: RecoveryLanguage;
  body: string;
}) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase
    .from('reminder_templates')
    .upsert({ ...payload, updated_at: new Date().toISOString() });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbLogReminderDelivery(payload: {
  tenant_id: string;
  customer_id: string;
  channel: string;
  template_key?: string;
  language: string;
  message_preview: string;
  outstanding_amount: number;
  linked_invoice_ids?: string[];
  linked_invoice_numbers?: string[];
  sent_by: string;
  status?: string;
}) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const todayIso = new Date().toISOString().slice(0, 10);
  const { error } = await supabase.from('reminder_delivery_logs').insert({
    tenant_id: payload.tenant_id,
    customer_id: payload.customer_id,
    reminder_date: todayIso,
    channel: payload.channel,
    template_key: payload.template_key ?? null,
    language: payload.language,
    message_preview: payload.message_preview,
    outstanding_amount: payload.outstanding_amount,
    linked_invoice_ids: payload.linked_invoice_ids ?? [],
    linked_invoice_numbers: payload.linked_invoice_numbers ?? [],
    status: payload.status ?? 'sent_manual',
    sent_by: payload.sent_by,
    idempotency_key: `${payload.tenant_id}:${payload.customer_id}:${todayIso}:${Date.now()}`,
    provider_name: 'whatsapp_manual',
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
