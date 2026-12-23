import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PlanFeatureKey } from '@/types/database';
import {
  AutomationRule,
  CommitmentAllocation,
  CustomerRecoveryProfile,
  FeatureChangeAudit,
  FeatureOverrideMode,
  InvoiceDispute,
  PaymentCommitment,
  RecoveryFollowUp,
  RecoverySettings,
  ReminderLog,
  ReminderStatus,
  ReminderTemplate,
  SavedRecoveryView,
  TenantFeatureOverride,
} from '@/types/recovery';
import {
  createDefaultAutomationRules,
  createDefaultRecoverySettings,
  getTodayIST,
} from '@/features/recovery/recoveryEngine';
import { createDefaultReminderTemplates } from '@/features/recovery/reminderTemplates';
import { round2 } from '@/utils/formatters';

interface RecoveryState {
  // Platform-level controls & overrides
  tenantOverrides: TenantFeatureOverride[];
  globalDisabledFeatures: PlanFeatureKey[];
  featureAudits: FeatureChangeAudit[];

  // Tenant-scoped recovery data
  settingsByTenant: Record<string, RecoverySettings>;
  customerProfiles: CustomerRecoveryProfile[];
  followUps: RecoveryFollowUp[];
  commitments: PaymentCommitment[];
  commitmentAllocations: CommitmentAllocation[];
  disputes: InvoiceDispute[];
  templatesByTenant: Record<string, ReminderTemplate[]>;
  automationRulesByTenant: Record<string, AutomationRule[]>;
  reminderLogs: ReminderLog[];
  savedViews: SavedRecoveryView[];

  // Settings & Templates
  getTenantSettings: (tenantId: string) => RecoverySettings;
  updateTenantSettings: (tenantId: string, patch: Partial<RecoverySettings>) => void;
  getTenantTemplates: (tenantId: string) => ReminderTemplate[];
  updateTemplate: (tenantId: string, templateId: string, body: string) => void;
  getTenantAutomationRules: (tenantId: string) => AutomationRule[];
  updateAutomationRule: (tenantId: string, ruleId: string, patch: Partial<AutomationRule>) => void;

  // Platform Feature Overrides & Audit
  setTenantFeatureOverride: (params: {
    tenantId: string;
    featureKey: PlanFeatureKey;
    mode: FeatureOverrideMode;
    isTemporary: boolean;
    startsAt?: string | null;
    expiresAt?: string | null;
    reason: string;
    internalRemarks?: string;
    actorName: string;
  }) => void;
  removeTenantFeatureOverride: (tenantId: string, featureKey: PlanFeatureKey, actorName: string) => void;
  toggleGlobalFeatureDisable: (featureKey: PlanFeatureKey, disabled: boolean, actorName: string, reason?: string) => void;
  logFeatureAudit: (entry: Omit<FeatureChangeAudit, 'id' | 'created_at'>) => void;

  // Customer Recovery Profiles
  upsertCustomerProfile: (profile: Omit<CustomerRecoveryProfile, 'updated_at'>) => void;
  bulkAssignCustomers: (tenantId: string, customerIds: string[], staffId: string) => void;

  // Follow-ups
  addFollowUp: (input: Omit<RecoveryFollowUp, 'id' | 'created_at' | 'updated_at' | 'history'>) => RecoveryFollowUp;
  updateFollowUp: (tenantId: string, followUpId: string, patch: Partial<RecoveryFollowUp>, actorName: string, note?: string) => void;

  // Payment Commitments (Promise-to-Pay)
  addCommitment: (
    input: Omit<PaymentCommitment, 'id' | 'received_amount' | 'remaining_amount' | 'reschedule_count' | 'reschedule_history' | 'created_at' | 'updated_at'>
  ) => PaymentCommitment;
  allocatePaymentToCommitment: (params: {
    tenantId: string;
    commitmentId: string;
    paymentId: string;
    receiptNumber: string;
    amount: number;
    allocatedDate: string;
  }) => { ok: boolean; error?: string };
  reverseCommitmentAllocation: (tenantId: string, paymentId: string) => void;
  rescheduleCommitment: (params: {
    tenantId: string;
    commitmentId: string;
    newDate: string;
    newAmount?: number;
    reason: string;
    actorName: string;
  }) => void;
  cancelCommitment: (tenantId: string, commitmentId: string, actorName: string, reason: string) => void;

  // Invoice Disputes
  openDispute: (input: Omit<InvoiceDispute, 'id' | 'opened_at' | 'status'>) => InvoiceDispute;
  resolveDispute: (tenantId: string, disputeId: string, resolutionNotes: string) => void;

  // Reminder Logs & Queue
  addReminderLog: (input: Omit<ReminderLog, 'id' | 'created_at' | 'updated_at' | 'retry_count'>) => { ok: boolean; log?: ReminderLog; duplicate?: boolean };
  updateReminderStatus: (tenantId: string, logId: string, status: ReminderStatus, meta?: { providerReference?: string; failureReason?: string; nextRetryAt?: string }) => void;
  cancelRemindersForPaidInvoices: (tenantId: string, paidInvoiceIds: string[]) => number;

  // Saved Views
  saveView: (view: Omit<SavedRecoveryView, 'id' | 'created_at'>) => void;
  deleteView: (tenantId: string, viewId: string) => void;
}

export const useRecoveryStore = create<RecoveryState>()(
  persist(
    (set, get) => ({
      tenantOverrides: [],
      globalDisabledFeatures: [],
      featureAudits: [],

      settingsByTenant: {},
      customerProfiles: [],
      followUps: [],
      commitments: [],
      commitmentAllocations: [],
      disputes: [],
      templatesByTenant: {},
      automationRulesByTenant: {},
      reminderLogs: [],
      savedViews: [],

      getTenantSettings: (tenantId) => {
        return get().settingsByTenant[tenantId] ?? createDefaultRecoverySettings(tenantId);
      },

      updateTenantSettings: (tenantId, patch) => {
        const current = get().getTenantSettings(tenantId);
        set((s) => ({
          settingsByTenant: {
            ...s.settingsByTenant,
            [tenantId]: {
              ...current,
              ...patch,
              tenant_id: tenantId,
              updated_at: new Date().toISOString(),
            },
          },
        }));
      },

      getTenantTemplates: (tenantId) => {
        return get().templatesByTenant[tenantId] ?? createDefaultReminderTemplates(tenantId);
      },

      updateTemplate: (tenantId, templateId, body) => {
        const existing = get().getTenantTemplates(tenantId);
        set((s) => ({
          templatesByTenant: {
            ...s.templatesByTenant,
            [tenantId]: existing.map((t) =>
              t.id === templateId ? { ...t, body, is_default: false, updated_at: new Date().toISOString() } : t
            ),
          },
        }));
      },

      getTenantAutomationRules: (tenantId) => {
        return get().automationRulesByTenant[tenantId] ?? createDefaultAutomationRules(tenantId);
      },

      updateAutomationRule: (tenantId, ruleId, patch) => {
        const existing = get().getTenantAutomationRules(tenantId);
        set((s) => ({
          automationRulesByTenant: {
            ...s.automationRulesByTenant,
            [tenantId]: existing.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
          },
        }));
      },

      setTenantFeatureOverride: ({
        tenantId,
        featureKey,
        mode,
        isTemporary,
        startsAt,
        expiresAt,
        reason,
        internalRemarks,
        actorName,
      }) => {
        const now = new Date().toISOString();
        const prev = get().tenantOverrides.find(
          (o) => o.tenant_id === tenantId && o.feature_key === featureKey
        );
        const next: TenantFeatureOverride = {
          id: prev?.id ?? `ov-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: tenantId,
          feature_key: featureKey,
          mode,
          is_temporary: isTemporary,
          starts_at: isTemporary ? startsAt ?? now : null,
          expires_at: isTemporary ? expiresAt ?? null : null,
          reason,
          internal_remarks: internalRemarks,
          created_by: actorName,
          created_at: prev?.created_at ?? now,
          updated_at: now,
        };
        set((s) => ({
          tenantOverrides: [
            ...s.tenantOverrides.filter(
              (o) => !(o.tenant_id === tenantId && o.feature_key === featureKey)
            ),
            next,
          ],
          featureAudits: [
            {
              id: `fa-${crypto.randomUUID().slice(0, 8)}`,
              scope: 'tenant_override',
              target_id: tenantId,
              feature_key: featureKey,
              previous_value: prev?.mode ?? 'inherit',
              new_value: mode,
              reason: reason || (isTemporary && expiresAt ? `Temporary until ${expiresAt}` : undefined),
              actor_name: actorName,
              created_at: now,
            },
            ...s.featureAudits,
          ],
        }));
      },

      removeTenantFeatureOverride: (tenantId, featureKey, actorName) => {
        const prev = get().tenantOverrides.find(
          (o) => o.tenant_id === tenantId && o.feature_key === featureKey
        );
        if (!prev) return;
        set((s) => ({
          tenantOverrides: s.tenantOverrides.filter(
            (o) => !(o.tenant_id === tenantId && o.feature_key === featureKey)
          ),
          featureAudits: [
            {
              id: `fa-${crypto.randomUUID().slice(0, 8)}`,
              scope: 'tenant_override',
              target_id: tenantId,
              feature_key: featureKey,
              previous_value: prev.mode,
              new_value: 'inherit',
              reason: 'Override removed — restored plan default',
              actor_name: actorName,
              created_at: new Date().toISOString(),
            },
            ...s.featureAudits,
          ],
        }));
      },

      toggleGlobalFeatureDisable: (featureKey, disabled, actorName, reason) => {
        set((s) => ({
          globalDisabledFeatures: disabled
            ? Array.from(new Set([...s.globalDisabledFeatures, featureKey]))
            : s.globalDisabledFeatures.filter((k) => k !== featureKey),
          featureAudits: [
            {
              id: `fa-${crypto.randomUUID().slice(0, 8)}`,
              scope: 'plan',
              target_id: 'PLATFORM_GLOBAL',
              feature_key: featureKey,
              previous_value: disabled ? 'enabled' : 'disabled',
              new_value: disabled ? 'globally_disabled' : 'enabled',
              reason,
              actor_name: actorName,
              created_at: new Date().toISOString(),
            },
            ...s.featureAudits,
          ],
        }));
      },

      logFeatureAudit: (entry) => {
        set((s) => ({
          featureAudits: [
            {
              ...entry,
              id: `fa-${crypto.randomUUID().slice(0, 8)}`,
              created_at: new Date().toISOString(),
            },
            ...s.featureAudits,
          ],
        }));
      },

      upsertCustomerProfile: (profile) => {
        const now = new Date().toISOString();
        set((s) => ({
          customerProfiles: [
            ...s.customerProfiles.filter(
              (p) => !(p.tenant_id === profile.tenant_id && p.customer_id === profile.customer_id)
            ),
            { ...profile, updated_at: now },
          ],
        }));
      },

      bulkAssignCustomers: (tenantId, customerIds, staffId) => {
        const now = new Date().toISOString();
        set((s) => {
          const next = [...s.customerProfiles];
          for (const cid of customerIds) {
            const idx = next.findIndex((p) => p.tenant_id === tenantId && p.customer_id === cid);
            if (idx >= 0) {
              next[idx] = { ...next[idx], assigned_executive_id: staffId, updated_at: now };
            } else {
              next.push({
                tenant_id: tenantId,
                customer_id: cid,
                preferred_language: 'hinglish',
                preferred_channel: 'whatsapp_manual',
                assigned_executive_id: staffId,
                reminder_consent: true,
                reminder_paused: false,
                updated_at: now,
              });
            }
          }
          return { customerProfiles: next };
        });
      },

      addFollowUp: (input) => {
        const now = new Date().toISOString();
        const record: RecoveryFollowUp = {
          ...input,
          id: `fu-${crypto.randomUUID().slice(0, 8)}`,
          created_at: now,
          updated_at: now,
          history: [{ at: now, actor: input.created_by, note: `Created follow-up (${input.contact_method})` }],
        };
        set((s) => ({ followUps: [record, ...s.followUps] }));
        return record;
      },

      updateFollowUp: (tenantId, followUpId, patch, actorName, note) => {
        const now = new Date().toISOString();
        set((s) => ({
          followUps: s.followUps.map((f) => {
            if (f.tenant_id !== tenantId || f.id !== followUpId) return f;
            return {
              ...f,
              ...patch,
              updated_at: now,
              history: [
                { at: now, actor: actorName, note: note ?? 'Updated follow-up details' },
                ...f.history,
              ],
            };
          }),
        }));
      },

      addCommitment: (input) => {
        const now = new Date().toISOString();
        const today = getTodayIST();
        const status =
          input.promised_date < today
            ? 'broken'
            : input.promised_date === today
            ? 'due_today'
            : 'upcoming';
        const record: PaymentCommitment = {
          ...input,
          id: `pc-${crypto.randomUUID().slice(0, 8)}`,
          received_amount: 0,
          remaining_amount: round2(input.promised_amount),
          status: input.status ?? status,
          original_promised_date: input.promised_date,
          reschedule_count: 0,
          reschedule_history: [],
          created_at: now,
          updated_at: now,
        };
        set((s) => ({ commitments: [record, ...s.commitments] }));
        return record;
      },

      allocatePaymentToCommitment: ({
        tenantId,
        commitmentId,
        paymentId,
        receiptNumber,
        amount,
        allocatedDate,
      }) => {
        const state = get();
        const exists = state.commitmentAllocations.some(
          (a) =>
            a.tenant_id === tenantId &&
            a.commitment_id === commitmentId &&
            a.payment_id === paymentId &&
            !a.is_reversed
        );
        if (exists) {
          return { ok: false, error: 'This receipt is already allocated to the commitment.' };
        }
        const commitment = state.commitments.find(
          (c) => c.tenant_id === tenantId && c.id === commitmentId
        );
        if (!commitment) return { ok: false, error: 'Commitment not found.' };

        const alloc: CommitmentAllocation = {
          id: `ca-${crypto.randomUUID().slice(0, 8)}`,
          tenant_id: tenantId,
          commitment_id: commitmentId,
          payment_id: paymentId,
          receipt_number: receiptNumber,
          allocated_amount: round2(amount),
          allocated_date: allocatedDate,
          is_reversed: false,
        };

        const newReceived = round2(commitment.received_amount + alloc.allocated_amount);
        const newRemaining = round2(Math.max(0, commitment.promised_amount - newReceived));
        const newStatus: PaymentCommitment['status'] =
          newReceived >= commitment.promised_amount
            ? 'fulfilled'
            : newReceived > 0
            ? 'partially_fulfilled'
            : commitment.status;

        set((s) => ({
          commitmentAllocations: [alloc, ...s.commitmentAllocations],
          commitments: s.commitments.map((c) =>
            c.id === commitmentId
              ? {
                  ...c,
                  received_amount: newReceived,
                  remaining_amount: newRemaining,
                  status: newStatus,
                  updated_at: new Date().toISOString(),
                }
              : c
          ),
        }));
        return { ok: true };
      },

      reverseCommitmentAllocation: (tenantId, paymentId) => {
        const affected = get().commitmentAllocations.filter(
          (a) => a.tenant_id === tenantId && a.payment_id === paymentId && !a.is_reversed
        );
        if (!affected.length) return;
        const affectedIds = new Set(affected.map((a) => a.id));

        set((s) => {
          const nextAllocs = s.commitmentAllocations.map((a) =>
            affectedIds.has(a.id) ? { ...a, is_reversed: true } : a
          );
          const nextCommitments = s.commitments.map((c) => {
            if (c.tenant_id !== tenantId) return c;
            const cAllocs = nextAllocs.filter((a) => a.commitment_id === c.id && !a.is_reversed);
            const rec = cAllocs.reduce((sum, a) => round2(sum + a.allocated_amount), 0);
            const rem = round2(Math.max(0, c.promised_amount - rec));
            const today = getTodayIST();
            const st: PaymentCommitment['status'] =
              rec >= c.promised_amount
                ? 'fulfilled'
                : rec > 0
                ? 'partially_fulfilled'
                : c.promised_date < today
                ? 'broken'
                : c.promised_date === today
                ? 'due_today'
                : 'upcoming';
            return { ...c, received_amount: rec, remaining_amount: rem, status: st, updated_at: new Date().toISOString() };
          });
          return { commitmentAllocations: nextAllocs, commitments: nextCommitments };
        });
      },

      rescheduleCommitment: ({ tenantId, commitmentId, newDate, newAmount, reason, actorName }) => {
        const now = new Date().toISOString();
        set((s) => ({
          commitments: s.commitments.map((c) => {
            if (c.tenant_id !== tenantId || c.id !== commitmentId) return c;
            const targetAmt = newAmount !== undefined ? round2(newAmount) : c.promised_amount;
            const remaining = round2(Math.max(0, targetAmt - c.received_amount));
            return {
              ...c,
              promised_date: newDate,
              promised_amount: targetAmt,
              remaining_amount: remaining,
              status: 'rescheduled',
              reschedule_count: c.reschedule_count + 1,
              reschedule_history: [
                {
                  previous_date: c.promised_date,
                  new_date: newDate,
                  previous_amount: c.promised_amount,
                  new_amount: targetAmt,
                  reason,
                  changed_by: actorName,
                  changed_at: now,
                },
                ...c.reschedule_history,
              ],
              updated_at: now,
            };
          }),
        }));
      },

      cancelCommitment: (tenantId, commitmentId, actorName, reason) => {
        const now = new Date().toISOString();
        set((s) => ({
          commitments: s.commitments.map((c) =>
            c.tenant_id === tenantId && c.id === commitmentId
              ? {
                  ...c,
                  status: 'cancelled',
                  remarks: `${c.remarks ? `${c.remarks}\n` : ''}[Cancelled by ${actorName}: ${reason}]`,
                  updated_at: now,
                }
              : c
          ),
        }));
      },

      openDispute: (input) => {
        const dispute: InvoiceDispute = {
          ...input,
          id: `dsp-${crypto.randomUUID().slice(0, 8)}`,
          status: 'open',
          opened_at: new Date().toISOString(),
        };
        set((s) => ({ disputes: [dispute, ...s.disputes] }));
        return dispute;
      },

      resolveDispute: (tenantId, disputeId, resolutionNotes) => {
        set((s) => ({
          disputes: s.disputes.map((d) =>
            d.tenant_id === tenantId && d.id === disputeId
              ? {
                  ...d,
                  status: 'resolved',
                  resolution_notes: resolutionNotes,
                  resolved_at: new Date().toISOString(),
                }
              : d
          ),
        }));
      },

      addReminderLog: (input) => {
        const exists = get().reminderLogs.some(
          (r) =>
            r.tenant_id === input.tenant_id &&
            r.idempotency_key === input.idempotency_key &&
            r.status !== 'cancelled' &&
            r.status !== 'failed'
        );
        if (exists) {
          return { ok: false, duplicate: true };
        }
        const now = new Date().toISOString();
        const log: ReminderLog = {
          ...input,
          id: `rem-${crypto.randomUUID().slice(0, 8)}`,
          retry_count: 0,
          created_at: now,
          updated_at: now,
        };
        set((s) => ({ reminderLogs: [log, ...s.reminderLogs] }));
        return { ok: true, log };
      },

      updateReminderStatus: (tenantId, logId, status, meta) => {
        set((s) => ({
          reminderLogs: s.reminderLogs.map((r) =>
            r.tenant_id === tenantId && r.id === logId
              ? {
                  ...r,
                  status,
                  provider_reference: meta?.providerReference ?? r.provider_reference,
                  failure_reason: meta?.failureReason ?? r.failure_reason,
                  next_retry_at: meta?.nextRetryAt ?? r.next_retry_at,
                  retry_count: status === 'failed' ? r.retry_count + 1 : r.retry_count,
                  updated_at: new Date().toISOString(),
                }
              : r
          ),
        }));
      },

      cancelRemindersForPaidInvoices: (tenantId, paidInvoiceIds) => {
        const paidSet = new Set(paidInvoiceIds);
        let cancelled = 0;
        set((s) => ({
          reminderLogs: s.reminderLogs.map((r) => {
            if (
              r.tenant_id === tenantId &&
              r.status === 'queued' &&
              r.linked_invoice_ids.length > 0 &&
              r.linked_invoice_ids.every((id) => paidSet.has(id))
            ) {
              cancelled += 1;
              return {
                ...r,
                status: 'cancelled',
                failure_reason: 'Automatically cancelled — linked invoice(s) fully paid.',
                updated_at: new Date().toISOString(),
              };
            }
            return r;
          }),
        }));
        return cancelled;
      },

      saveView: (view) => {
        set((s) => ({
          savedViews: [
            {
              ...view,
              id: `sv-${crypto.randomUUID().slice(0, 8)}`,
              created_at: new Date().toISOString(),
            },
            ...s.savedViews,
          ],
        }));
      },

      deleteView: (tenantId, viewId) => {
        set((s) => ({
          savedViews: s.savedViews.filter((v) => !(v.tenant_id === tenantId && v.id === viewId)),
        }));
      },
    }),
    {
      name: 'supplysarthi-smart-recovery-v1',
    }
  )
);
