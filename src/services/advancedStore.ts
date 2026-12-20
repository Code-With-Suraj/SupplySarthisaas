import { create } from 'zustand';
import {
  CustomerExpense,
  DeliveryProof,
  DeliveryRateHistory,
  EWayBill,
  GSTR1PeriodLock,
  GSTR1Snapshot,
  PaymentPromise,
  ProcurementPlan,
  ReminderLog,
  ReminderRule,
} from '@/types/database';

interface AdvancedState {
  procurementPlans: ProcurementPlan[];
  deliveryProofs: DeliveryProof[];
  deliveryRateHistory: DeliveryRateHistory[];
  reminderRules: ReminderRule[];
  paymentPromises: PaymentPromise[];
  reminderLogs: ReminderLog[];
  customerExpenses: CustomerExpense[];
  ewayBills: EWayBill[];
  gstr1PeriodLocks: GSTR1PeriodLock[];
  gstr1Snapshots: GSTR1Snapshot[];

  saveProcurementPlan: (plan: ProcurementPlan) => void;
  updateProcurementPlanStatus: (planId: string, status: ProcurementPlan['status']) => void;

  saveDeliveryProof: (proof: DeliveryProof) => void;
  recordRateHistory: (entry: Omit<DeliveryRateHistory, 'id' | 'changed_at'>) => void;

  upsertReminderRule: (rule: ReminderRule) => void;
  deleteReminderRule: (ruleId: string) => void;
  toggleReminderRule: (ruleId: string) => void;
  addPaymentPromise: (promise: Omit<PaymentPromise, 'id' | 'created_at' | 'fulfilled_amount'>) => PaymentPromise;
  updatePromiseStatus: (promiseId: string, status: PaymentPromise['status']) => void;
  addReminderLog: (log: Omit<ReminderLog, 'id' | 'created_at'>) => void;

  addCustomerExpense: (expense: Omit<CustomerExpense, 'id' | 'created_at'>) => CustomerExpense;
  deleteCustomerExpense: (expenseId: string) => void;

  upsertEWayBill: (bill: EWayBill) => void;
  updateEWayBillStatus: (id: string, status: EWayBill['status'], extra?: Partial<EWayBill>) => void;

  toggleGSTR1PeriodLock: (tenantId: string, taxPeriod: string, lockedByName: string, lock: boolean, notes?: string) => void;
  saveGSTR1Snapshot: (snapshot: Omit<GSTR1Snapshot, 'id' | 'created_at'>) => GSTR1Snapshot;
}

const DEFAULT_RULES = (tenantId: string): ReminderRule[] => [
  {
    id: `rr-${tenantId}-pre3`,
    tenant_id: tenantId,
    name: 'Friendly Reminder (3 days before due)',
    days_offset: -3,
    channel: 'whatsapp',
    language: 'en',
    template_text: 'Namaste {{customer}}, friendly reminder that invoice {{invoice}} of {{amount}} is due on {{due_date}}. Thank you!',
    min_outstanding_amount: 100,
    max_reminders: 1,
    is_active: true,
    auto_hold_orders: false,
  },
  {
    id: `rr-${tenantId}-due0`,
    tenant_id: tenantId,
    name: 'Payment Request (On Due Date)',
    days_offset: 0,
    channel: 'whatsapp',
    language: 'hi',
    template_text: 'Namaste {{customer}}, aapka bill {{invoice}} ({{amount}}) aaj {{due_date}} ko due hai. Kripya payment kar dein.',
    min_outstanding_amount: 100,
    max_reminders: 1,
    is_active: true,
    auto_hold_orders: false,
  },
  {
    id: `rr-${tenantId}-od3`,
    tenant_id: tenantId,
    name: 'First Follow-up (3 days overdue)',
    days_offset: 3,
    channel: 'whatsapp',
    language: 'en',
    template_text: 'Hi {{customer}}, invoice {{invoice}} of {{amount}} is 3 days overdue. Kindly share payment status.',
    min_outstanding_amount: 100,
    max_reminders: 2,
    is_active: true,
    auto_hold_orders: false,
  },
  {
    id: `rr-${tenantId}-od7`,
    tenant_id: tenantId,
    name: 'Second Follow-up (7 days overdue)',
    days_offset: 7,
    channel: 'email',
    language: 'en',
    template_text: 'Urgent: Invoice {{invoice}} of {{amount}} is overdue by 7 days. Please clear at the earliest.',
    min_outstanding_amount: 500,
    max_reminders: 2,
    is_active: true,
    auto_hold_orders: false,
  },
  {
    id: `rr-${tenantId}-od15`,
    tenant_id: tenantId,
    name: 'Escalation Notice (15 days overdue)',
    days_offset: 15,
    channel: 'whatsapp',
    language: 'en',
    template_text: 'Escalation: Invoice {{invoice}} ({{amount}}) is 15 days overdue. Please contact accounts team.',
    min_outstanding_amount: 1000,
    max_reminders: 2,
    is_active: true,
    auto_hold_orders: false,
  },
  {
    id: `rr-${tenantId}-od30`,
    tenant_id: tenantId,
    name: 'Credit Review Alert (30 days overdue)',
    days_offset: 30,
    channel: 'in_app',
    language: 'en',
    template_text: 'Review credit limit for {{customer}} — invoice {{invoice}} ({{amount}}) is 30+ days overdue.',
    min_outstanding_amount: 1000,
    max_reminders: 1,
    is_active: true,
    auto_hold_orders: false,
  },
];

export const useAdvancedStore = create<AdvancedState>((set) => ({
  procurementPlans: [],
  deliveryProofs: [],
  deliveryRateHistory: [],
  reminderRules: DEFAULT_RULES('ten-fresh-basket'),
  paymentPromises: [],
  reminderLogs: [],
  customerExpenses: [],
  ewayBills: [],
  gstr1PeriodLocks: [],
  gstr1Snapshots: [],

  saveProcurementPlan: (plan) =>
    set((s) => ({
      procurementPlans: [plan, ...s.procurementPlans.filter((p) => p.id !== plan.id)],
    })),

  updateProcurementPlanStatus: (planId, status) =>
    set((s) => ({
      procurementPlans: s.procurementPlans.map((p) => (p.id === planId ? { ...p, status } : p)),
    })),

  saveDeliveryProof: (proof) =>
    set((s) => ({
      deliveryProofs: [proof, ...s.deliveryProofs.filter((p) => p.delivery_id !== proof.delivery_id)],
    })),

  recordRateHistory: (entry) =>
    set((s) => ({
      deliveryRateHistory: [
        {
          ...entry,
          id: `rh-${crypto.randomUUID().slice(0, 8)}`,
          changed_at: new Date().toISOString(),
        },
        ...s.deliveryRateHistory,
      ],
    })),

  upsertReminderRule: (rule) =>
    set((s) => {
      const exists = s.reminderRules.some((r) => r.id === rule.id);
      return {
        reminderRules: exists
          ? s.reminderRules.map((r) => (r.id === rule.id ? rule : r))
          : [...s.reminderRules, rule],
      };
    }),

  deleteReminderRule: (ruleId) =>
    set((s) => ({ reminderRules: s.reminderRules.filter((r) => r.id !== ruleId) })),

  toggleReminderRule: (ruleId) =>
    set((s) => ({
      reminderRules: s.reminderRules.map((r) =>
        r.id === ruleId ? { ...r, is_active: !r.is_active } : r
      ),
    })),

  addPaymentPromise: (promise) => {
    const entry: PaymentPromise = {
      ...promise,
      id: `pp-${crypto.randomUUID().slice(0, 8)}`,
      fulfilled_amount: 0,
      created_at: new Date().toISOString().slice(0, 10),
    };
    set((s) => ({ paymentPromises: [entry, ...s.paymentPromises] }));
    return entry;
  },

  updatePromiseStatus: (promiseId, status) =>
    set((s) => ({
      paymentPromises: s.paymentPromises.map((p) => (p.id === promiseId ? { ...p, status } : p)),
    })),

  addReminderLog: (log) =>
    set((s) => ({
      reminderLogs: [
        {
          ...log,
          id: `rl-${crypto.randomUUID().slice(0, 8)}`,
          created_at: new Date().toISOString(),
        },
        ...s.reminderLogs,
      ].slice(0, 200),
    })),

  addCustomerExpense: (expense) => {
    const entry: CustomerExpense = {
      ...expense,
      id: `exp-${crypto.randomUUID().slice(0, 8)}`,
      created_at: new Date().toISOString().slice(0, 10),
    };
    set((s) => ({ customerExpenses: [entry, ...s.customerExpenses] }));
    return entry;
  },

  deleteCustomerExpense: (expenseId) =>
    set((s) => ({ customerExpenses: s.customerExpenses.filter((e) => e.id !== expenseId) })),

  upsertEWayBill: (bill) =>
    set((s) => ({
      ewayBills: [bill, ...s.ewayBills.filter((b) => b.id !== bill.id)],
    })),

  updateEWayBillStatus: (id, status, extra) =>
    set((s) => ({
      ewayBills: s.ewayBills.map((b) => (b.id === id ? { ...b, status, ...extra } : b)),
    })),

  toggleGSTR1PeriodLock: (tenantId, taxPeriod, lockedByName, lock, notes) =>
    set((s) => ({
      gstr1PeriodLocks: [
        {
          id: `gpl-${tenantId}-${taxPeriod}`,
          tenant_id: tenantId,
          tax_period: taxPeriod,
          return_type: 'GSTR1',
          is_locked: lock,
          locked_at: new Date().toISOString(),
          locked_by_name: lockedByName,
          notes,
        },
        ...s.gstr1PeriodLocks.filter((l) => !(l.tenant_id === tenantId && l.tax_period === taxPeriod)),
      ],
    })),

  saveGSTR1Snapshot: (snapshot) => {
    const entry: GSTR1Snapshot = {
      ...snapshot,
      id: `gs-${crypto.randomUUID().slice(0, 8)}`,
      created_at: new Date().toISOString(),
    };
    set((s) => ({ gstr1Snapshots: [entry, ...s.gstr1Snapshots] }));
    return entry;
  },
}));

