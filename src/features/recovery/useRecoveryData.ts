import { useMemo } from 'react';
import { useAppStore } from '@/services/engine';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import {
  calculatePriorityScore,
  computeCustomerOutstandingSummary,
  getTodayIST,
  reconcileCommitmentTotals,
  RecoveryCustomerRow,
} from '@/features/recovery/recoveryEngine';
import { evaluateEffectiveFeatureAccess } from '@/utils/recoveryAccess';
import { round2 } from '@/utils/formatters';

export function useRecoveryData(asOfDate?: string) {
  const {
    session,
    tenants,
    plans,
    subscriptions,
    customers,
    invoices,
    payments,
    creditNotes,
    debitNotes,
    ledgerEntries,
    tenantMembers,
    hasPermission,
  } = useAppStore();

  const {
    tenantOverrides,
    globalDisabledFeatures,
    settingsByTenant,
    customerProfiles,
    followUps,
    commitments,
    commitmentAllocations,
    disputes,
    reminderLogs,
  } = useRecoveryStore();

  const tenantId = session?.activeTenantId ?? tenants[0]?.id ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId) ?? tenants[0];
  const subscription = subscriptions.find((s) => s.tenant_id === tenantId);
  const plan = plans.find((p) => p.code === subscription?.plan_code);

  const effectiveAsOf = asOfDate || getTodayIST();
  const today = getTodayIST();

  const settings = useMemo(() => {
    return settingsByTenant[tenantId] ?? useRecoveryStore.getState().getTenantSettings(tenantId);
  }, [settingsByTenant, tenantId]);

  const access = useMemo(() => {
    const parent = evaluateEffectiveFeatureAccess({
      featureKey: 'smart_payment_recovery',
      tenant,
      subscription,
      plan,
      overrides: tenantOverrides,
      globalDisabledKeys: globalDisabledFeatures,
    });
    const automatedReminders = evaluateEffectiveFeatureAccess({
      featureKey: 'automated_payment_reminders',
      tenant,
      subscription,
      plan,
      overrides: tenantOverrides,
      globalDisabledKeys: globalDisabledFeatures,
    });
    const reportExports = evaluateEffectiveFeatureAccess({
      featureKey: 'recovery_report_exports',
      tenant,
      subscription,
      plan,
      overrides: tenantOverrides,
      globalDisabledKeys: globalDisabledFeatures,
    });
    return {
      smartPaymentRecovery: parent,
      automatedPaymentReminders: automatedReminders,
      recoveryReportExports: reportExports,
    };
  }, [tenant, subscription, plan, tenantOverrides, globalDisabledFeatures]);

  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const tInvoices = useMemo(() => invoices.filter((i) => i.tenant_id === tenantId), [invoices, tenantId]);
  const tPayments = useMemo(() => payments.filter((p) => p.tenant_id === tenantId), [payments, tenantId]);
  const tCreditNotes = useMemo(() => creditNotes.filter((c) => c.tenant_id === tenantId), [creditNotes, tenantId]);
  const tDebitNotes = useMemo(() => debitNotes.filter((d) => d.tenant_id === tenantId), [debitNotes, tenantId]);
  const tLedger = useMemo(() => ledgerEntries.filter((l) => l.tenant_id === tenantId), [ledgerEntries, tenantId]);
  const tDisputes = useMemo(() => disputes.filter((d) => d.tenant_id === tenantId), [disputes, tenantId]);
  const tFollowUps = useMemo(() => followUps.filter((f) => f.tenant_id === tenantId), [followUps, tenantId]);
  const tStaff = useMemo(() => tenantMembers.filter((m) => m.tenant_id === tenantId && m.is_active), [tenantMembers, tenantId]);
  const tReminderLogs = useMemo(() => reminderLogs.filter((r) => r.tenant_id === tenantId), [reminderLogs, tenantId]);

  const reconciledCommitments = useMemo(() => {
    return commitments
      .filter((c) => c.tenant_id === tenantId)
      .map((c) => {
        const rec = reconcileCommitmentTotals({
          commitment: c,
          allocations: commitmentAllocations,
          payments: tPayments,
          asOfDate: today,
        });
        return {
          ...c,
          received_amount: rec.receivedAmount,
          remaining_amount: rec.remainingAmount,
          status: rec.status,
        };
      });
  }, [commitments, commitmentAllocations, tPayments, tenantId, today]);

  const customerRows = useMemo<RecoveryCustomerRow[]>(() => {
    return tCustomers.map((customer) => {
      const summary = computeCustomerOutstandingSummary({
        customer,
        invoices: tInvoices,
        payments: tPayments,
        creditNotes: tCreditNotes,
        debitNotes: tDebitNotes,
        ledgerEntries: tLedger,
        disputes: tDisputes,
        asOfDate: effectiveAsOf,
        buckets: settings.ageing_buckets,
      });

      const profile = customerProfiles.find(
        (p) => p.tenant_id === tenantId && p.customer_id === customer.id
      );

      const custFollowUps = tFollowUps
        .filter((f) => f.customer_id === customer.id)
        .sort((a, b) => b.followup_date.localeCompare(a.followup_date) || b.created_at.localeCompare(a.created_at));
      const lastFollowUp = custFollowUps[0];
      const nextFollowUpDate = custFollowUps.find((f) => f.next_followup_date && f.status !== 'cancelled')?.next_followup_date;

      const custCommitments = reconciledCommitments.filter((c) => c.customer_id === customer.id);
      const brokenPromiseCount = custCommitments.filter((c) => c.status === 'broken').length;
      const activeCommitment = custCommitments.find((c) =>
        ['due_today', 'upcoming', 'partially_fulfilled', 'rescheduled', 'broken'].includes(c.status)
      );

      const priority = calculatePriorityScore({
        summary,
        brokenPromiseCount,
        lastFollowUpDate: lastFollowUp?.followup_date,
        config: settings.priority_config,
        asOfDate: effectiveAsOf,
      });

      let statusLabel = 'Active';
      if (summary.netOutstanding <= 0 && summary.disputedOutstanding <= 0) statusLabel = 'Settled';
      else if (summary.disputedOutstanding > 0 && summary.disputedOutstanding >= summary.unpaidInvoiceBalance) statusLabel = 'Disputed';
      else if (profile?.reminder_paused) statusLabel = 'Paused';
      else if (brokenPromiseCount > 0) statusLabel = 'Broken Promise';
      else if (summary.overdueOutstanding > 0) statusLabel = 'Overdue';
      else if (summary.dueTodayOutstanding > 0) statusLabel = 'Due Today';

      return {
        summary,
        profile,
        priority,
        lastFollowUp,
        nextFollowUpDate,
        activeCommitment,
        brokenPromiseCount,
        statusLabel,
      };
    });
  }, [
    tCustomers,
    tInvoices,
    tPayments,
    tCreditNotes,
    tDebitNotes,
    tLedger,
    tDisputes,
    effectiveAsOf,
    settings.ageing_buckets,
    settings.priority_config,
    customerProfiles,
    tenantId,
    tFollowUps,
    reconciledCommitments,
  ]);

  const kpis = useMemo(() => {
    const monthStart = `${today.slice(0, 7)}-01`;
    const totalOutstanding = round2(customerRows.reduce((s, r) => s + Math.max(0, r.summary.netOutstanding), 0));
    const totalOverdue = round2(customerRows.reduce((s, r) => s + r.summary.overdueOutstanding, 0));
    const dueToday = round2(customerRows.reduce((s, r) => s + r.summary.dueTodayOutstanding, 0));
    const dueWithin7Days = round2(customerRows.reduce((s, r) => s + r.summary.dueWithin7DaysOutstanding, 0));
    const totalDisputed = round2(customerRows.reduce((s, r) => s + r.summary.disputedOutstanding, 0));
    const totalUnallocated = round2(customerRows.reduce((s, r) => s + r.summary.unallocatedReceipts, 0));

    const collectedToday = round2(
      tPayments
        .filter((p) => p.status === 'posted' && p.payment_date.slice(0, 10) === today)
        .reduce((s, p) => s + p.amount, 0)
    );
    const collectedThisMonth = round2(
      tPayments
        .filter((p) => p.status === 'posted' && p.payment_date.slice(0, 10) >= monthStart)
        .reduce((s, p) => s + p.amount, 0)
    );

    const todaysCommitments = reconciledCommitments.filter(
      (c) => c.promised_date === today && c.status !== 'cancelled' && c.status !== 'fulfilled'
    );
    const brokenCommitments = reconciledCommitments.filter((c) => c.status === 'broken');

    const todaysPendingFollowUps = tFollowUps.filter(
      (f) => f.followup_date === today && f.status === 'pending'
    ).length;

    const criticalCustomersCount = customerRows.filter((r) => r.priority.level === 'critical').length;

    return {
      totalOutstanding,
      totalOverdue,
      dueToday,
      dueWithin7Days,
      totalDisputed,
      totalUnallocated,
      collectedToday,
      collectedThisMonth,
      todaysCommitmentsAmount: round2(todaysCommitments.reduce((s, c) => s + c.remaining_amount, 0)),
      todaysCommitmentsCount: todaysCommitments.length,
      brokenCommitmentsAmount: round2(brokenCommitments.reduce((s, c) => s + c.remaining_amount, 0)),
      brokenCommitmentsCount: brokenCommitments.length,
      outstandingCustomersCount: customerRows.filter((r) => r.summary.netOutstanding > 0).length,
      overdueCustomersCount: customerRows.filter((r) => r.summary.overdueOutstanding > 0).length,
      overdueInvoicesCount: customerRows.reduce((s, r) => s + r.summary.overdueInvoiceCount, 0),
      dueTodayCustomersCount: customerRows.filter((r) => r.summary.dueTodayOutstanding > 0).length,
      due7CustomersCount: customerRows.filter((r) => r.summary.dueWithin7DaysOutstanding > 0).length,
      todaysPendingFollowUps,
      criticalCustomersCount,
    };
  }, [customerRows, tPayments, reconciledCommitments, tFollowUps, today]);

  return {
    tenantId,
    tenant,
    subscription,
    plan,
    settings,
    access,
    today,
    customerRows,
    reconciledCommitments,
    followUps: tFollowUps,
    disputes: tDisputes,
    reminderLogs: tReminderLogs,
    payments: tPayments,
    invoices: tInvoices,
    staff: tStaff,
    kpis,
    hasPermission,
  };
}
