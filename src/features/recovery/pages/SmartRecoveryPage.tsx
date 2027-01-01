import { type TextareaHTMLAttributes, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  PauseCircle,
  PhoneCall,
  PlayCircle,
  Plus,
  Send,
  Settings2,
  ShieldAlert,
  Share2,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { Badge, Button, Card, Input, Label, Select, StatCard } from '@/components/ui/primitives';

function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#047857]/20 focus:border-[#047857] ${props.className ?? ''}`}
    />
  );
}
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import {
  buildCustomerRecoveryQueue,
  CustomerRecoverySummary,
  DEFAULT_PRIORITY_CONFIG,
  DEFAULT_REMINDER_TEMPLATES,
  evaluateCommitmentStatus,
  isWithinQuietHours,
  PaymentCommitment,
  RecoveryLanguage,
  RecoverySettingsRecord,
  renderRecoveryTemplate,
} from '@/features/recovery/services/recoveryEngine';
import {
  ensureDefaultRecoveryConfig,
  fetchRecoveryBundle,
  RecoveryBundle,
  sbCreateCommitment,
  sbLogFollowup,
  sbLogReminderDelivery,
  sbOpenDispute,
  sbRescheduleCommitment,
  sbResolveDispute,
  sbSaveRecoverySettings,
  sbSetCustomerOrderPause,
  sbUpsertTemplate,
} from '@/features/recovery/services/recoverySupabase';

type RecoveryTab =
  | 'overview'
  | 'campaign'
  | 'followups'
  | 'commitments'
  | 'disputes'
  | 'analytics'
  | 'templates';

const RISK_BADGE: Record<CustomerRecoverySummary['riskBand'], { label: string; variant: 'danger' | 'warning' | 'info' | 'success' }> = {
  critical: { label: 'Critical', variant: 'danger' },
  high: { label: 'High', variant: 'warning' },
  medium: { label: 'Medium', variant: 'info' },
  low: { label: 'Low', variant: 'success' },
};

export function SmartRecoveryPage() {
  const { session, tenants, plans, subscriptions, customers, invoices, syncFromSupabase } = useAppStore();
  const tenantId = session?.activeTenantId ?? '';
  const tenant = tenants.find((t) => t.id === tenantId);
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);

  const [tab, setTab] = useState<RecoveryTab>('overview');
  const [loading, setLoading] = useState(true);
  const [bundle, setBundle] = useState<RecoveryBundle>({
    settings: null,
    profiles: [],
    followups: [],
    commitments: [],
    disputes: [],
    templates: [],
    schedules: [],
    deliveryLogs: [],
  });

  // Campaign Queue state
  const [campaignIdx, setCampaignIdx] = useState(0);
  const [campaignTemplateKey, setCampaignTemplateKey] = useState('overdue_friendly');

  // Search / Filter
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'critical' | 'high' | 'medium' | 'low' | 'paused'>('all');

  // Modals
  const [pauseTarget, setPauseTarget] = useState<CustomerRecoverySummary | null>(null);
  const [pauseReason, setPauseReason] = useState('Overdue payment hold — please clear dues to resume supply');
  const [pauseExempt, setPauseExempt] = useState(false);

  const [followupTarget, setFollowupTarget] = useState<CustomerRecoverySummary | null>(null);
  const [fuMethod, setFuMethod] = useState('call');
  const [fuResponse, setFuResponse] = useState('Promised to pay');
  const [fuRemarks, setFuRemarks] = useState('');
  const [fuExpectedAmt, setFuExpectedAmt] = useState('');
  const [fuExpectedDate, setFuExpectedDate] = useState('');
  const [fuNextDate, setFuNextDate] = useState('');

  const [ptpTarget, setPtpTarget] = useState<CustomerRecoverySummary | null>(null);
  const [ptpDate, setPtpDate] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [ptpAmount, setPtpAmount] = useState('');
  const [ptpRemarks, setPtpRemarks] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState<PaymentCommitment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');

  const [disputeTarget, setDisputeTarget] = useState<CustomerRecoverySummary | null>(null);
  const [disputeInvoiceId, setDisputeInvoiceId] = useState('');
  const [disputeAmount, setDisputeAmount] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  // Auto-pause settings draft
  const [autoPauseEnabled, setAutoPauseEnabled] = useState(false);
  const [autoPauseDays, setAutoPauseDays] = useState('30');
  const [autoPauseMinAmt, setAutoPauseMinAmt] = useState('0');
  const [autoResumeOnPayment, setAutoResumeOnPayment] = useState(true);
  const [quietStart, setQuietStart] = useState('20:00');
  const [quietEnd, setQuietEnd] = useState('09:00');
  const [savingSettings, setSavingSettings] = useState(false);

  const [editingTplBody, setEditingTplBody] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    if (!tenantId || !planFeatures.smartRecovery) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      await ensureDefaultRecoveryConfig(tenantId);
      const data = await fetchRecoveryBundle(tenantId);
      setBundle(data);
      if (data.settings) {
        setAutoPauseEnabled(Boolean(data.settings.auto_pause_enabled));
        setAutoPauseDays(String(data.settings.auto_pause_overdue_days ?? 30));
        setAutoPauseMinAmt(String(data.settings.auto_pause_min_amount ?? 0));
        setAutoResumeOnPayment(data.settings.auto_resume_on_payment !== false);
        setQuietStart(data.settings.quiet_hours_start || '20:00');
        setQuietEnd(data.settings.quiet_hours_end || '09:00');
      }
      const map: Record<string, string> = {};
      data.templates.forEach((t) => {
        map[t.id] = t.body;
      });
      setEditingTplBody(map);
    } finally {
      setLoading(false);
    }
  }, [tenantId, planFeatures.smartRecovery]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const tCustomers = useMemo(
    () => customers.filter((c) => c.tenant_id === tenantId),
    [customers, tenantId]
  );
  const tInvoices = useMemo(
    () => invoices.filter((i) => i.tenant_id === tenantId),
    [invoices, tenantId]
  );

  const queue = useMemo(
    () =>
      buildCustomerRecoveryQueue({
        customers: tCustomers,
        invoices: tInvoices,
        followups: bundle.followups,
        commitments: bundle.commitments,
        disputes: bundle.disputes,
        profiles: bundle.profiles,
        settings: bundle.settings,
      }),
    [tCustomers, tInvoices, bundle]
  );

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queue.filter((row) => {
      if (riskFilter === 'paused' && !row.ordersPaused) return false;
      if (riskFilter !== 'all' && riskFilter !== 'paused' && row.riskBand !== riskFilter) return false;
      if (!q) return true;
      return (
        row.businessName.toLowerCase().includes(q) ||
        row.contactPerson.toLowerCase().includes(q) ||
        row.mobile.includes(q)
      );
    });
  }, [queue, search, riskFilter]);

  const campaignCandidates = useMemo(
    () => queue.filter((r) => r.netRecoverable > 0 && !r.remindersPaused && r.mobile),
    [queue]
  );

  const templatesList = bundle.templates.length > 0 ? bundle.templates : DEFAULT_REMINDER_TEMPLATES.map((t, idx) => ({
    id: `default-${idx}`,
    tenant_id: tenantId,
    ...t,
  }));

  const kpis = useMemo(() => {
    const netRecoverable = queue.reduce((s, r) => s + r.netRecoverable, 0);
    const totalDisputed = queue.reduce((s, r) => s + r.disputedAmount, 0);
    const criticalCount = queue.filter((r) => r.riskBand === 'critical').length;
    const pausedCount = queue.filter((r) => r.ordersPaused).length;
    const dueTodayPtp = bundle.commitments.filter((c) => evaluateCommitmentStatus(c) === 'due_today').length;
    const brokenPtp = bundle.commitments.filter((c) => evaluateCommitmentStatus(c) === 'broken').length;
    const keptPtp = bundle.commitments.filter((c) => evaluateCommitmentStatus(c) === 'kept').length;
    const efficiency = keptPtp + brokenPtp > 0 ? Math.round((keptPtp / (keptPtp + brokenPtp)) * 100) : 100;
    return { netRecoverable, totalDisputed, criticalCount, pausedCount, dueTodayPtp, brokenPtp, efficiency };
  }, [queue, bundle.commitments]);

  const ageingChartData = useMemo(() => {
    const sum = { d1to7: 0, d8to15: 0, d16to30: 0, d31to60: 0, d61to90: 0, d90Plus: 0 };
    for (const r of queue) {
      sum.d1to7 += r.ageing.d1to7;
      sum.d8to15 += r.ageing.d8to15;
      sum.d16to30 += r.ageing.d16to30;
      sum.d31to60 += r.ageing.d31to60;
      sum.d61to90 += r.ageing.d61to90;
      sum.d90Plus += r.ageing.d90Plus;
    }
    return [
      { bucket: '1–7d', amount: Math.round(sum.d1to7) },
      { bucket: '8–15d', amount: Math.round(sum.d8to15) },
      { bucket: '16–30d', amount: Math.round(sum.d16to30) },
      { bucket: '31–60d', amount: Math.round(sum.d31to60) },
      { bucket: '61–90d', amount: Math.round(sum.d61to90) },
      { bucket: '90+d', amount: Math.round(sum.d90Plus) },
    ];
  }, [queue]);

  const leaderboard = useMemo(() => {
    const map = new Map<string, { name: string; followups: number; commitments: number; amount: number }>();
    for (const f of bundle.followups) {
      const key = f.assigned_staff_name || 'Unassigned';
      const entry = map.get(key) ?? { name: key, followups: 0, commitments: 0, amount: 0 };
      entry.followups++;
      map.set(key, entry);
    }
    for (const c of bundle.commitments) {
      const key = c.assigned_executive_name || 'Unassigned';
      const entry = map.get(key) ?? { name: key, followups: 0, commitments: 0, amount: 0 };
      entry.commitments++;
      entry.amount += Number(c.received_amount || 0);
      map.set(key, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount || b.followups - a.followups);
  }, [bundle.followups, bundle.commitments]);

  if (!planFeatures.smartRecovery) {
    return (
      <PlanUpgradeGate
        featureName="Advanced Smart Payment Recovery"
        description="Unlock AI-style risk scoring, Overdue Order Pause (Credit Hold), Promise-to-Pay (PTP) tracking, Follow-Ups CRM, Invoice Disputes, Hinglish/English/Hindi templates, Campaign Queue, and Recovery Analytics."
        requiredPlans="Growth & Business"
        currentPlanCode={activeSub?.plan_code ?? 'trial'}
        subscription={activeSub}
      />
    );
  }

  const sendWhatsAppAndLog = async (row: CustomerRecoverySummary, tplKey = 'overdue_friendly') => {
    const tpl = templatesList.find((t) => t.template_key === tplKey) ?? templatesList[0];
    const message = renderRecoveryTemplate(tpl.body, {
      customer_name: row.businessName,
      supplier_name: tenant?.name ?? 'SupplySarthi Supplier',
      amount: formatINR(row.netRecoverable),
      invoice_numbers: row.ageing.unpaidInvoices.slice(0, 3).map((i) => i.invoice_number).join(', '),
      due_date: row.ageing.unpaidInvoices[0]?.due_date ? formatDateIN(row.ageing.unpaidInvoices[0].due_date) : 'Immediate',
      overdue_days: String(row.ageing.maxOverdueDays),
    });

    if (isWithinQuietHours(bundle.settings)) {
      toast.warning(`Quiet hours (${quietStart}–${quietEnd} IST). Opening WhatsApp anyway.`);
    }

    const cleanMobile = row.mobile.replace(/\D/g, '');
    const waPhone = cleanMobile.length === 10 ? `91${cleanMobile}` : cleanMobile;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');

    const res = await sbLogReminderDelivery({
      tenant_id: tenantId,
      customer_id: row.customerId,
      channel: 'whatsapp_manual',
      template_key: tpl.template_key,
      language: tpl.language,
      message_preview: message,
      outstanding_amount: row.netRecoverable,
      linked_invoice_ids: row.ageing.unpaidInvoices.slice(0, 5).map((i) => i.id),
      linked_invoice_numbers: row.ageing.unpaidInvoices.slice(0, 5).map((i) => i.invoice_number),
      sent_by: session?.user.full_name ?? 'Staff',
      status: 'sent_manual',
    });
    if (res.ok) {
      toast.success(`Reminder logged for ${row.businessName}`);
      void loadData();
    } else {
      toast.error(res.error ?? 'Failed to log reminder');
    }
  };

  const handleConfirmPauseToggle = async (paused: boolean) => {
    if (!pauseTarget) return;
    const res = await sbSetCustomerOrderPause({
      tenantId,
      customerId: pauseTarget.customerId,
      paused,
      reason: paused ? pauseReason.trim() || 'Overdue payment hold' : undefined,
      autoPauseExempt: pauseExempt,
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Could not update order pause status');
      return;
    }
    toast.success(
      paused
        ? `Orders paused for ${pauseTarget.businessName}`
        : `Orders resumed for ${pauseTarget.businessName}`
    );
    setPauseTarget(null);
    void syncFromSupabase(tenantId);
  };

  const handleSaveFollowup = async () => {
    if (!followupTarget) return;
    const res = await sbLogFollowup({
      tenant_id: tenantId,
      customer_id: followupTarget.customerId,
      followup_date: new Date().toISOString().slice(0, 10),
      followup_time: new Date().toTimeString().slice(0, 5),
      contact_method: fuMethod,
      contact_person: followupTarget.contactPerson,
      customer_response: fuResponse,
      outstanding_amount: followupTarget.netRecoverable,
      remarks: fuRemarks,
      expected_payment_amount: fuExpectedAmt ? Number(fuExpectedAmt) : null,
      expected_payment_date: fuExpectedDate || null,
      next_followup_date: fuNextDate || null,
      assigned_staff_name: session?.user.full_name ?? 'Staff',
      linked_invoice_ids: followupTarget.ageing.unpaidInvoices.slice(0, 5).map((i) => i.id),
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to log follow-up');
      return;
    }
    toast.success('Follow-up logged');
    setFollowupTarget(null);
    setFuRemarks('');
    setFuExpectedAmt('');
    setFuExpectedDate('');
    setFuNextDate('');
    void loadData();
  };

  const handleCreatePtp = async () => {
    if (!ptpTarget || !ptpAmount || !ptpDate) return;
    const res = await sbCreateCommitment({
      tenant_id: tenantId,
      customer_id: ptpTarget.customerId,
      promised_date: ptpDate,
      promised_amount: Number(ptpAmount),
      linked_invoice_ids: ptpTarget.ageing.unpaidInvoices.slice(0, 5).map((i) => i.id),
      assigned_executive_name: session?.user.full_name ?? 'Staff',
      remarks: ptpRemarks,
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to create commitment');
      return;
    }
    toast.success(`PTP logged for ${ptpTarget.businessName}`);
    setPtpTarget(null);
    setPtpAmount('');
    setPtpRemarks('');
    void loadData();
  };

  const handleReschedulePtp = async () => {
    if (!rescheduleTarget || !rescheduleDate) return;
    const res = await sbRescheduleCommitment({
      tenantId,
      commitmentId: rescheduleTarget.id,
      newDate: rescheduleDate,
      reason: rescheduleReason,
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to reschedule PTP');
      return;
    }
    toast.success('Commitment rescheduled');
    setRescheduleTarget(null);
    setRescheduleDate('');
    setRescheduleReason('');
    void loadData();
  };

  const handleOpenDispute = async () => {
    if (!disputeTarget || !disputeInvoiceId || !disputeAmount || !disputeReason.trim()) return;
    const res = await sbOpenDispute({
      tenant_id: tenantId,
      customer_id: disputeTarget.customerId,
      invoice_id: disputeInvoiceId,
      disputed_amount: Number(disputeAmount),
      reason: disputeReason.trim(),
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to log dispute');
      return;
    }
    toast.success('Invoice dispute logged — reminders paused for disputed amount');
    setDisputeTarget(null);
    setDisputeInvoiceId('');
    setDisputeAmount('');
    setDisputeReason('');
    void loadData();
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    const payload: Partial<RecoverySettingsRecord> & { tenant_id: string } = {
      tenant_id: tenantId,
      auto_pause_enabled: autoPauseEnabled,
      auto_pause_overdue_days: Math.max(1, Number(autoPauseDays) || 30),
      auto_pause_min_amount: Math.max(0, Number(autoPauseMinAmt) || 0),
      auto_resume_on_payment: autoResumeOnPayment,
      quiet_hours_start: quietStart,
      quiet_hours_end: quietEnd,
      priority_config: bundle.settings?.priority_config ?? DEFAULT_PRIORITY_CONFIG,
    };
    const res = await sbSaveRecoverySettings(payload);
    setSavingSettings(false);
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to save recovery settings');
      return;
    }
    toast.success('Recovery & Auto-Pause settings saved');
    void loadData();
  };

  const tabs: Array<{ id: RecoveryTab; label: string; badge?: number }> = [
    { id: 'overview', label: 'Priority Queue', badge: kpis.criticalCount || undefined },
    { id: 'campaign', label: 'Campaign Queue', badge: campaignCandidates.length || undefined },
    { id: 'followups', label: 'Follow-Ups CRM', badge: bundle.followups.length || undefined },
    { id: 'commitments', label: 'Commitments (PTP)', badge: kpis.dueTodayPtp + kpis.brokenPtp || undefined },
    { id: 'disputes', label: 'Disputes Hold', badge: bundle.disputes.filter((d) => d.status === 'open').length || undefined },
    { id: 'analytics', label: 'Analytics & Team' },
    { id: 'templates', label: 'Templates & Pause Policy' },
  ];

  const activeCampaignCustomer = campaignCandidates[campaignIdx];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[#0F172A]">Advanced Smart Payment Recovery</h1>
            <Badge variant="success">Growth &amp; Business</Badge>
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">
            Risk scoring, Overdue Order Pause (Credit Hold), PTP commitments, Hinglish campaigns &amp; dispute protection
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setTab('campaign')}>
            <Send className="w-3.5 h-3.5" /> Start Campaign Queue
          </Button>
          {queue[0] && (
            <Button
              size="sm"
              onClick={() => {
                setPtpTarget(queue[0]);
                setPtpAmount(String(Math.round(queue[0].netRecoverable)));
              }}
            >
              <Plus className="w-3.5 h-3.5" /> Log Commitment (PTP)
            </Button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Net Recoverable" value={formatINR(kpis.netRecoverable)} tone="danger" />
        <StatCard label="Critical Risk" value={String(kpis.criticalCount)} tone="warning" />
        <StatCard label="Orders Paused" value={String(kpis.pausedCount)} tone={kpis.pausedCount > 0 ? 'danger' : 'default'} />
        <StatCard label="Due Today PTP" value={String(kpis.dueTodayPtp)} tone="info" />
        <StatCard label="Broken PTPs" value={String(kpis.brokenPtp)} tone={kpis.brokenPtp > 0 ? 'danger' : 'success'} />
        <StatCard label="PTP Kept Rate" value={`${kpis.efficiency}%`} tone="success" />
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 border-b border-[#E2E8F0]">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-colors ${
              tab === t.id
                ? 'bg-[#047857] text-white'
                : 'text-[#475569] hover:bg-white border border-transparent hover:border-[#E2E8F0]'
            }`}
          >
            {t.label}
            {t.badge ? (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  tab === t.id ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#0F172A]'
                }`}
              >
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {loading ? (
        <Card className="p-8 text-center text-sm text-[#64748B]">Loading Smart Payment Recovery data...</Card>
      ) : null}

      {/* TAB 1: OVERVIEW & PRIORITY QUEUE */}
      {!loading && tab === 'overview' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="Search customer, contact, mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <Select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value as typeof riskFilter)}
              className="max-w-[180px]"
            >
              <option value="all">All Accounts ({queue.length})</option>
              <option value="paused">Orders Paused ({kpis.pausedCount})</option>
              <option value="critical">Critical Risk</option>
              <option value="high">High Risk</option>
              <option value="medium">Medium Risk</option>
              <option value="low">Low Risk</option>
            </Select>
          </div>

          {filteredQueue.length === 0 ? (
            <Card className="p-8 text-center text-sm text-[#64748B]">
              No overdue or paused customer accounts found. Great job collecting on time!
            </Card>
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {filteredQueue.map((row) => (
                  <MobileDataCard
                    key={row.customerId}
                    title={row.businessName}
                    subtitle={`Score ${row.priorityScore}/100 • Reliability ${row.reliabilityPct}%`}
                    amount={formatINR(row.netRecoverable)}
                    amountLabel="Net Overdue"
                    badge={
                      <Badge variant={row.ordersPaused ? 'danger' : RISK_BADGE[row.riskBand].variant}>
                        {row.ordersPaused ? 'Paused' : RISK_BADGE[row.riskBand].label}
                      </Badge>
                    }
                    fields={[
                      { label: 'Max Overdue', value: `${row.ageing.maxOverdueDays} days` },
                      { label: 'Next Action', value: row.recommendedAction },
                    ]}
                    actions={
                      <div className="grid grid-cols-2 gap-2 w-full">
                        <Button size="sm" variant="outline" onClick={() => void sendWhatsAppAndLog(row)}>
                          <Share2 className="w-3.5 h-3.5" /> WhatsApp
                        </Button>
                        <Button
                          size="sm"
                          variant={row.ordersPaused ? 'primary' : 'danger'}
                          onClick={() => {
                            setPauseTarget(row);
                            setPauseReason(row.ordersPausedReason || 'Overdue payment hold — please clear dues to resume supply');
                            setPauseExempt(row.autoPauseExempt);
                          }}
                        >
                          {row.ordersPaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
                          {row.ordersPaused ? 'Resume' : 'Pause Orders'}
                        </Button>
                      </div>
                    }
                  />
                ))}
              </div>

              <Card className="hidden md:block overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Customer</th>
                        <th className="px-3 py-3 font-semibold">Risk</th>
                        <th className="px-3 py-3 font-semibold">Reliability</th>
                        <th className="px-3 py-3 font-semibold text-right">Net Overdue</th>
                        <th className="px-3 py-3 font-semibold">Ageing</th>
                        <th className="px-3 py-3 font-semibold">Order Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {filteredQueue.map((row) => (
                        <tr key={row.customerId} className="hover:bg-[#F8FAFC]">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#0F172A]">{row.businessName}</div>
                            <div className="text-[11px] text-[#64748B]">
                              {row.contactPerson || '—'} • {row.recommendedAction}
                            </div>
                            {row.disputedAmount > 0 && (
                              <div className="text-[10px] text-[#B45309] font-medium mt-0.5">
                                Disputed hold: {formatINR(row.disputedAmount)}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <Badge variant={RISK_BADGE[row.riskBand].variant}>
                              {row.priorityScore} · {RISK_BADGE[row.riskBand].label}
                            </Badge>
                          </td>
                          <td className="px-3 py-3 tabular-nums font-medium">
                            {row.reliabilityPct}%
                            {row.brokenPromisesCount > 0 && (
                              <div className="text-[10px] text-[#DC2626]">{row.brokenPromisesCount} broken PTP</div>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-bold tabular-nums text-[#0F172A]">
                            {formatINR(row.netRecoverable)}
                          </td>
                          <td className="px-3 py-3 tabular-nums">
                            {row.ageing.maxOverdueDays > 0 ? `${row.ageing.maxOverdueDays}d` : 'Not Due'}
                          </td>
                          <td className="px-3 py-3">
                            {row.ordersPaused ? (
                              <Badge variant="danger">Orders Paused</Badge>
                            ) : row.shouldRecommendPause ? (
                              <Badge variant="warning">Pause Suggested</Badge>
                            ) : (
                              <Badge variant="success">Active</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant={row.ordersPaused ? 'primary' : 'outline'}
                                onClick={() => {
                                  setPauseTarget(row);
                                  setPauseReason(row.ordersPausedReason || 'Overdue payment hold — please clear dues to resume supply');
                                  setPauseExempt(row.autoPauseExempt);
                                }}
                                title={row.ordersPaused ? 'Resume Orders' : 'Pause Orders'}
                              >
                                {row.ordersPaused ? (
                                  <>
                                    <PlayCircle className="w-3.5 h-3.5" /> Resume
                                  </>
                                ) : (
                                  <>
                                    <PauseCircle className="w-3.5 h-3.5 text-[#DC2626]" /> Pause
                                  </>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => void sendWhatsAppAndLog(row)}
                                title="Send WhatsApp Reminder"
                              >
                                <Share2 className="w-3.5 h-3.5 text-[#047857]" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setFollowupTarget(row)}
                                title="Log Follow-Up Call"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setPtpTarget(row);
                                  setPtpAmount(String(Math.round(row.netRecoverable)));
                                }}
                                title="Add Payment Commitment (PTP)"
                              >
                                <CalendarClock className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setDisputeTarget(row);
                                  const firstInv = row.ageing.unpaidInvoices[0];
                                  if (firstInv) {
                                    setDisputeInvoiceId(firstInv.id);
                                    setDisputeAmount(String(Math.round(firstInv.balance)));
                                  }
                                }}
                                title="Log Invoice Dispute"
                              >
                                <ShieldAlert className="w-3.5 h-3.5 text-[#D97706]" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* TAB 2: SMART CAMPAIGN QUEUE */}
      {!loading && tab === 'campaign' && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Smart Assisted WhatsApp Campaign Queue</h2>
              <p className="text-xs text-[#64748B]">
                Automatically skips paused accounts, opt-outs &amp; disputed invoice amounts. External Meta/SMS API automation is marked <span className="font-semibold">BLOCKED</span> until credentials are connected.
              </p>
            </div>
            <Select
              value={campaignTemplateKey}
              onChange={(e) => setCampaignTemplateKey(e.target.value)}
              className="max-w-xs"
            >
              {templatesList.map((t) => (
                <option key={t.template_key} value={t.template_key}>
                  {t.name} ({t.language})
                </option>
              ))}
            </Select>
          </div>

          {!activeCampaignCustomer ? (
            <div className="p-6 text-center text-sm text-[#64748B] border border-dashed border-[#CBD5E1] rounded-xl">
              No eligible overdue customers in the outreach queue right now.
            </div>
          ) : (
            <div className="border border-[#E2E8F0] rounded-xl p-4 bg-[#F8FAFC] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-[#047857]">
                    Account {campaignIdx + 1} of {campaignCandidates.length}
                  </span>
                  <h3 className="text-base font-bold text-[#0F172A]">{activeCampaignCustomer.businessName}</h3>
                  <p className="text-xs text-[#64748B]">
                    Net Recoverable: <strong>{formatINR(activeCampaignCustomer.netRecoverable)}</strong> • Max Overdue: {activeCampaignCustomer.ageing.maxOverdueDays} days
                  </p>
                </div>
                <Badge variant={RISK_BADGE[activeCampaignCustomer.riskBand].variant}>
                  Score {activeCampaignCustomer.priorityScore}
                </Badge>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-lg p-3 text-xs text-[#0F172A] leading-relaxed">
                {renderRecoveryTemplate(
                  (templatesList.find((t) => t.template_key === campaignTemplateKey) ?? templatesList[0]).body,
                  {
                    customer_name: activeCampaignCustomer.businessName,
                    supplier_name: tenant?.name ?? 'SupplySarthi Supplier',
                    amount: formatINR(activeCampaignCustomer.netRecoverable),
                    invoice_numbers: activeCampaignCustomer.ageing.unpaidInvoices.slice(0, 3).map((i) => i.invoice_number).join(', '),
                    due_date: activeCampaignCustomer.ageing.unpaidInvoices[0]?.due_date
                      ? formatDateIN(activeCampaignCustomer.ageing.unpaidInvoices[0].due_date)
                      : 'Immediate',
                    overdue_days: String(activeCampaignCustomer.ageing.maxOverdueDays),
                  }
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={async () => {
                    await sendWhatsAppAndLog(activeCampaignCustomer, campaignTemplateKey);
                    setCampaignIdx((i) => (i + 1 < campaignCandidates.length ? i + 1 : 0));
                  }}
                >
                  <Send className="w-3.5 h-3.5" /> Send WhatsApp &amp; Next
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCampaignIdx((i) => (i + 1 < campaignCandidates.length ? i + 1 : 0))}
                >
                  Skip / Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* TAB 3: FOLLOW-UPS CRM */}
      {!loading && tab === 'followups' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Method</th>
                  <th className="px-4 py-3 font-semibold">Response</th>
                  <th className="px-4 py-3 font-semibold">Remarks</th>
                  <th className="px-4 py-3 font-semibold">Staff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {bundle.followups.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                      No follow-ups logged yet. Click the phone icon on any customer in Priority Queue.
                    </td>
                  </tr>
                ) : (
                  bundle.followups.map((f) => {
                    const cust = tCustomers.find((c) => c.id === f.customer_id);
                    return (
                      <tr key={f.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(f.followup_date)}</td>
                        <td className="px-4 py-3 font-medium">{cust?.business_name ?? '—'}</td>
                        <td className="px-4 py-3 uppercase">{f.contact_method}</td>
                        <td className="px-4 py-3">{f.customer_response}</td>
                        <td className="px-4 py-3 text-[#64748B]">{f.remarks || '—'}</td>
                        <td className="px-4 py-3">{f.assigned_staff_name || '—'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 4: COMMITMENTS (PTP) */}
      {!loading && tab === 'commitments' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Promised Date</th>
                  <th className="px-4 py-3 font-semibold text-right">Promised</th>
                  <th className="px-4 py-3 font-semibold text-right">Remaining</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Reschedules</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {bundle.commitments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#64748B]">
                      No payment commitments (PTP) recorded yet.
                    </td>
                  </tr>
                ) : (
                  bundle.commitments.map((c) => {
                    const cust = tCustomers.find((x) => x.id === c.customer_id);
                    const st = evaluateCommitmentStatus(c);
                    return (
                      <tr key={c.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-medium">{cust?.business_name ?? '—'}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(c.promised_date)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatINR(c.promised_amount)}</td>
                        <td className="px-4 py-3 text-right tabular-nums font-bold">{formatINR(c.remaining_amount)}</td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              st === 'kept' ? 'success' : st === 'broken' ? 'danger' : st === 'due_today' ? 'warning' : 'info'
                            }
                          >
                            {st.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">{c.reschedule_count}</td>
                        <td className="px-4 py-3 text-right">
                          {st !== 'kept' && st !== 'cancelled' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRescheduleTarget(c);
                                setRescheduleDate(c.promised_date);
                              }}
                            >
                              <Clock className="w-3.5 h-3.5" /> Reschedule
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 5: DISPUTES HOLD */}
      {!loading && tab === 'disputes' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Invoice</th>
                  <th className="px-4 py-3 font-semibold text-right">Disputed Amt</th>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {bundle.disputes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                      No invoice disputes logged. Disputed amounts are automatically excluded from auto-pause holds.
                    </td>
                  </tr>
                ) : (
                  bundle.disputes.map((d) => {
                    const cust = tCustomers.find((x) => x.id === d.customer_id);
                    const inv = tInvoices.find((x) => x.id === d.invoice_id);
                    return (
                      <tr key={d.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-medium">{cust?.business_name ?? '—'}</td>
                        <td className="px-4 py-3">{inv?.invoice_number ?? d.invoice_id.slice(0, 8)}</td>
                        <td className="px-4 py-3 text-right tabular-nums font-bold">{formatINR(d.disputed_amount)}</td>
                        <td className="px-4 py-3">{d.reason}</td>
                        <td className="px-4 py-3">
                          <Badge variant={d.status === 'resolved' ? 'success' : d.status === 'rejected' ? 'default' : 'warning'}>
                            {d.status === 'open' ? 'Reminder Paused' : d.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {(d.status === 'open' || d.status === 'under_review') && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={async () => {
                                const res = await sbResolveDispute({
                                  tenantId,
                                  disputeId: d.id,
                                  status: 'resolved',
                                  resolutionNotes: 'Resolved by supplier recovery desk',
                                });
                                if (res.ok) {
                                  toast.success('Dispute marked resolved');
                                  void loadData();
                                } else toast.error(res.error ?? 'Failed');
                              }}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" /> Resolve
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 6: ANALYTICS & LEADERBOARD */}
      {!loading && tab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#047857]" /> Overdue Ageing Distribution
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ageingChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val: number) => formatINR(val)} />
                  <Bar dataKey="amount" fill="#047857" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#047857]" /> Collector Leaderboard
            </h2>
            {leaderboard.length === 0 ? (
              <p className="text-xs text-[#64748B]">Start logging follow-ups &amp; PTPs to populate executive rankings.</p>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((row, idx) => (
                  <div key={row.name} className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                    <div>
                      <div className="font-semibold text-[#0F172A]">
                        #{idx + 1} {row.name}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {row.followups} follow-ups • {row.commitments} PTPs
                      </div>
                    </div>
                    <div className="font-bold text-[#047857]">{formatINR(row.amount)}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 7: TEMPLATES & AUTO-PAUSE POLICY */}
      {!loading && tab === 'templates' && (
        <div className="space-y-5">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-[#047857]" /> Auto-Pause Orders Policy &amp; Guardrails
                </h2>
                <p className="text-xs text-[#64748B]">
                  Control thresholds for overdue order pause suggestions, quiet hours (IST), and auto-resume rules.
                </p>
              </div>
              <Button size="sm" onClick={() => void handleSaveSettings()} disabled={savingSettings}>
                {savingSettings ? 'Saving...' : 'Save Policy'}
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label>Auto-Pause Status</Label>
                <Select
                  value={autoPauseEnabled ? 'on' : 'off'}
                  onChange={(e) => setAutoPauseEnabled(e.target.value === 'on')}
                >
                  <option value="off">Manual Pause Only (Recommended)</option>
                  <option value="on">Flag / Auto-Pause Thresholds</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Max Overdue Days</Label>
                <Input type="number" min="1" value={autoPauseDays} onChange={(e) => setAutoPauseDays(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Min Overdue Amount (₹)</Label>
                <Input type="number" min="0" value={autoPauseMinAmt} onChange={(e) => setAutoPauseMinAmt(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Auto-Resume on Payment</Label>
                <Select
                  value={autoResumeOnPayment ? 'yes' : 'no'}
                  onChange={(e) => setAutoResumeOnPayment(e.target.value === 'yes')}
                >
                  <option value="yes">Yes — Resume when cleared</option>
                  <option value="no">No — Manual resume only</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="space-y-1">
                <Label>Quiet Hours Start (IST)</Label>
                <Input value={quietStart} onChange={(e) => setQuietStart(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Quiet Hours End (IST)</Label>
                <Input value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} />
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0F172A]">Reminder Templates (Hinglish / English / Hindi)</h2>
            <p className="text-[11px] text-[#64748B]">
              Variables: <code>{'{{customer_name}}'}</code>, <code>{'{{supplier_name}}'}</code>, <code>{'{{amount}}'}</code>, <code>{'{{invoice_numbers}}'}</code>, <code>{'{{due_date}}'}</code>, <code>{'{{overdue_days}}'}</code>
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {templatesList.map((tpl) => (
                <div key={tpl.id} className="border border-[#E2E8F0] rounded-xl p-3 space-y-2 bg-[#F8FAFC]">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold text-xs text-[#0F172A]">{tpl.name}</div>
                    <Badge variant="info">{tpl.language}</Badge>
                  </div>
                  <Textarea
                    rows={3}
                    value={editingTplBody[tpl.id] ?? tpl.body}
                    onChange={(e) => setEditingTplBody((prev) => ({ ...prev, [tpl.id]: e.target.value }))}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const res = await sbUpsertTemplate({
                        id: tpl.id.startsWith('default-') ? undefined : tpl.id,
                        tenant_id: tenantId,
                        template_key: tpl.template_key,
                        name: tpl.name,
                        language: tpl.language as RecoveryLanguage,
                        body: editingTplBody[tpl.id] ?? tpl.body,
                      });
                      if (res.ok) {
                        toast.success(`Template "${tpl.name}" saved`);
                        void loadData();
                      } else toast.error(res.error ?? 'Save failed');
                    }}
                  >
                    Save Template
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <h2 className="text-sm font-bold text-[#0F172A]">Reminder Delivery Audit Log</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Customer</th>
                    <th className="px-4 py-2.5">Channel</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5">Sent By</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {bundle.deliveryLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-[#64748B]">
                        No reminders logged yet.
                      </td>
                    </tr>
                  ) : (
                    bundle.deliveryLogs.slice(0, 30).map((log) => {
                      const cust = tCustomers.find((c) => c.id === log.customer_id);
                      return (
                        <tr key={log.id}>
                          <td className="px-4 py-2.5">{formatDateIN(log.reminder_date)}</td>
                          <td className="px-4 py-2.5 font-medium">{cust?.business_name ?? '—'}</td>
                          <td className="px-4 py-2.5">{log.channel}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(log.outstanding_amount)}</td>
                          <td className="px-4 py-2.5">{log.sent_by}</td>
                          <td className="px-4 py-2.5"><Badge variant="success">{log.status}</Badge></td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL: PAUSE / RESUME ORDERS */}
      {pauseTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <AlertTriangle className={`w-4 h-4 ${pauseTarget.ordersPaused ? 'text-[#047857]' : 'text-[#DC2626]'}`} />
                  {pauseTarget.ordersPaused ? 'Resume Customer Orders' : 'Pause Customer Orders'}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {pauseTarget.businessName} • Net Overdue: {formatINR(pauseTarget.netRecoverable)}
                </p>
              </div>
              <button onClick={() => setPauseTarget(null)} className="text-[#64748B] hover:text-[#0F172A]"><X className="w-4 h-4" /></button>
            </div>
            {!pauseTarget.ordersPaused && (
              <div className="space-y-1.5">
                <Label>Reason shown to customer &amp; team</Label>
                <Textarea rows={2} value={pauseReason} onChange={(e) => setPauseReason(e.target.value)} />
                <p className="text-[11px] text-[#64748B]">
                  While paused, this customer and all its delivery sites cannot place new orders. Existing invoices, challans &amp; ledger remain visible.
                </p>
              </div>
            )}
            <label className="flex items-center gap-2 text-xs text-[#334155]">
              <input
                type="checkbox"
                checked={pauseExempt}
                onChange={(e) => setPauseExempt(e.target.checked)}
                className="rounded"
              />
              Exempt from future auto-pause rules (VIP customer)
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setPauseTarget(null)}>Cancel</Button>
              <Button
                size="sm"
                variant={pauseTarget.ordersPaused ? 'primary' : 'danger'}
                onClick={() => void handleConfirmPauseToggle(!pauseTarget.ordersPaused)}
              >
                {pauseTarget.ordersPaused ? 'Confirm Resume Orders' : 'Confirm Pause Orders'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL: LOG FOLLOW-UP */}
      {followupTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">Log Follow-Up — {followupTarget.businessName}</h3>
              <button onClick={() => setFollowupTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Method</Label>
                <Select value={fuMethod} onChange={(e) => setFuMethod(e.target.value)}>
                  <option value="call">Phone Call</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="visit">In-Person Visit</option>
                  <option value="email">Email</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Response</Label>
                <Select value={fuResponse} onChange={(e) => setFuResponse(e.target.value)}>
                  <option>Promised to pay</option>
                  <option>Partial payment soon</option>
                  <option>No answer / Busy</option>
                  <option>Raised invoice dispute</option>
                  <option>Payment sent (UTR shared)</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Expected Amt (₹)</Label>
                <Input type="number" value={fuExpectedAmt} onChange={(e) => setFuExpectedAmt(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Next Follow-Up</Label>
                <Input type="date" value={fuNextDate} onChange={(e) => setFuNextDate(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Remarks</Label>
              <Textarea rows={2} value={fuRemarks} onChange={(e) => setFuRemarks(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setFollowupTarget(null)}>Cancel</Button>
              <Button size="sm" onClick={() => void handleSaveFollowup()}>Save Follow-Up</Button>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL: CREATE PTP */}
      {ptpTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">Log Commitment (PTP) — {ptpTarget.businessName}</h3>
              <button onClick={() => setPtpTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Promised Date</Label>
                <Input type="date" value={ptpDate} onChange={(e) => setPtpDate(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Promised Amount (₹)</Label>
                <Input type="number" value={ptpAmount} onChange={(e) => setPtpAmount(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Remarks</Label>
              <Textarea rows={2} value={ptpRemarks} onChange={(e) => setPtpRemarks(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setPtpTarget(null)}>Cancel</Button>
              <Button size="sm" onClick={() => void handleCreatePtp()}>Save Commitment</Button>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL: RESCHEDULE PTP */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">Reschedule Commitment</h3>
              <button onClick={() => setRescheduleTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1">
              <Label>New Promised Date</Label>
              <Input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Textarea rows={2} value={rescheduleReason} onChange={(e) => setRescheduleReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
              <Button size="sm" onClick={() => void handleReschedulePtp()}>Save Reschedule</Button>
            </div>
          </Card>
        </div>
      )}

      {/* MODAL: OPEN DISPUTE */}
      {disputeTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">Log Invoice Dispute — {disputeTarget.businessName}</h3>
              <button onClick={() => setDisputeTarget(null)}><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-1">
              <Label>Invoice</Label>
              <Select value={disputeInvoiceId} onChange={(e) => setDisputeInvoiceId(e.target.value)}>
                {disputeTarget.ageing.unpaidInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoice_number} — {formatINR(inv.balance)}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Disputed Amount (₹)</Label>
              <Input type="number" value={disputeAmount} onChange={(e) => setDisputeAmount(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Textarea rows={2} value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setDisputeTarget(null)}>Cancel</Button>
              <Button size="sm" onClick={() => void handleOpenDispute()}>Log Dispute</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
