import { useMemo, useState } from 'react';
import { Bell, CalendarCheck, MessageSquare, Plus, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { useAdvancedStore } from '@/services/advancedStore';
import {
  computeDetailedAgeing,
  getBusinessDate,
  reconcilePaymentPromises,
} from '@/services/advancedRules';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { toast } from 'sonner';

export function PaymentRecoveryPage() {
  const { session, plans, subscriptions, invoices, payments, customers } = useAppStore();
  const {
    reminderRules,
    paymentPromises,
    reminderLogs,
    toggleReminderRule,
    addPaymentPromise,
    updatePromiseStatus,
    addReminderLog,
  } = useAdvancedStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const sub = subscriptions.find((s) => s.tenant_id === tenantId);
  const plan = plans.find((p) => p.code === sub?.plan_code);
  const features = getPlanFeatures(sub?.plan_code, plan);

  const [tab, setTab] = useState<'overview' | 'rules' | 'promises' | 'logs'>('overview');
  const [promiseOpen, setPromiseOpen] = useState(false);
  const [pCustId, setPCustId] = useState('');
  const [pAmount, setPAmount] = useState('');
  const [pDate, setPDate] = useState(getBusinessDate(3));
  const [pContact, setPContact] = useState('');
  const [pRemarks, setPRemarks] = useState('');

  const tInvoices = useMemo(() => invoices.filter((i) => i.tenant_id === tenantId), [invoices, tenantId]);
  const tPayments = useMemo(() => payments.filter((p) => p.tenant_id === tenantId), [payments, tenantId]);
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const ageing = useMemo(() => computeDetailedAgeing(tInvoices), [tInvoices]);

  const reconciledPromises = useMemo(
    () => reconcilePaymentPromises(paymentPromises.filter((p) => p.tenant_id === tenantId), tPayments),
    [paymentPromises, tPayments, tenantId]
  );

  if (!features.automaticPaymentRecovery) {
    return (
      <PlanUpgradeGate
        featureName="Automatic Payment Recovery"
        description="Recover overdue payments faster with 8-bucket ageing, automated WhatsApp/Email reminder rules, promise-to-pay tracking, and escalation workflows."
        requiredPlans="Growth & Business"
        currentPlanCode={sub?.plan_code}
      />
    );
  }

  const today = getBusinessDate();
  const collectedToday = tPayments
    .filter((p) => p.status === 'posted' && p.payment_date === today)
    .reduce((s, p) => s + p.amount, 0);
  const promisesDueToday = reconciledPromises.filter((p) => p.promised_date === today && p.status === 'pending').length;
  const brokenPromises = reconciledPromises.filter((p) => p.status === 'broken').length;

  const tRules = reminderRules.filter((r) => r.tenant_id === tenantId || r.tenant_id === 'ten-fresh-basket');
  const openInvoices = tInvoices
    .filter((i) => i.status !== 'reversed' && i.status !== 'draft' && i.outstanding_amount > 0)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const handleManualWhatsApp = (invoiceId: string, customerName: string, invNum: string, amount: number, dueDate: string, customerId: string) => {
    const msg = `Namaste ${customerName}, reminder for invoice ${invNum} of ${formatINR(amount)} (Due: ${formatDateIN(dueDate)}). Please share payment update. Thank you!`;
    addReminderLog({
      tenant_id: tenantId,
      customer_id: customerId,
      invoice_id: invoiceId,
      channel: 'manual_whatsapp',
      outstanding_snapshot: amount,
      status: 'manual_link_opened',
      message_preview: msg,
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
    toast.info('WhatsApp opened (manual link logged — not marked as API delivered).');
  };

  const handleAddPromise = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(pAmount);
    if (!pCustId || !Number.isFinite(amt) || amt <= 0) {
      toast.error('Select a customer and enter a valid promised amount.');
      return;
    }
    addPaymentPromise({
      tenant_id: tenantId,
      customer_id: pCustId,
      promised_amount: amt,
      promised_date: pDate,
      contact_person: pContact.trim() || undefined,
      remarks: pRemarks.trim() || undefined,
      assigned_staff_name: session?.user.full_name,
      status: 'pending',
    });
    toast.success('Promise-to-pay recorded.');
    setPAmount('');
    setPContact('');
    setPRemarks('');
    setPromiseOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Automatic Payment Recovery</h1>
          <p className="text-xs text-[#64748B]">8-bucket ageing, automated reminder rules, promise-to-pay tracking &amp; messaging log</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning"><ShieldAlert className="w-3 h-3 mr-1" /> WhatsApp Business API: Integration Required</Badge>
          <Button size="sm" onClick={() => { setPCustId(tCustomers[0]?.id ?? ''); setPromiseOpen(true); }}>
            <Plus className="w-3.5 h-3.5" /> Record Promise-to-Pay
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Total Outstanding</p><p className="text-lg font-bold text-[#0F172A] tabular-nums">{formatINR(ageing.totalOutstanding)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Total Overdue</p><p className="text-lg font-bold text-[#DC2626] tabular-nums">{formatINR(ageing.totalOverdue)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Due Today</p><p className="text-lg font-bold text-[#D97706] tabular-nums">{formatINR(ageing.dueToday)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Due Next 7 Days</p><p className="text-lg font-bold text-[#2563EB] tabular-nums">{formatINR(ageing.dueNext7Days)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Collected Today</p><p className="text-lg font-bold text-[#15803D] tabular-nums">{formatINR(collectedToday)}</p></Card>
        <Card className="p-3.5"><p className="text-[11px] text-[#64748B]">Promises (Due / Broken)</p><p className="text-lg font-bold text-[#0F172A] tabular-nums">{promisesDueToday} / <span className="text-[#DC2626]">{brokenPromises}</span></p></Card>
      </div>

      {/* 8-Bucket Ageing */}
      <Card className="p-4">
        <p className="text-xs font-semibold text-[#0F172A] mb-3">Ageing Breakdown (8 Buckets)</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-center">
          {[
            ['Not Due', ageing.notDue, 'text-[#15803D]'],
            ['Due Today', ageing.dueToday, 'text-[#D97706]'],
            ['1–7 Days', ageing.days1to7, 'text-[#D97706]'],
            ['8–15 Days', ageing.days8to15, 'text-orange-600'],
            ['16–30 Days', ageing.days16to30, 'text-orange-700'],
            ['31–60 Days', ageing.days31to60, 'text-[#DC2626]'],
            ['61–90 Days', ageing.days61to90, 'text-red-700'],
            ['Above 90', ageing.above90, 'text-red-900'],
          ].map(([label, val, color]) => (
            <div key={String(label)} className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <p className="text-[10px] text-[#64748B] font-medium">{label}</p>
              <p className={`text-xs font-bold tabular-nums mt-0.5 ${color}`}>{formatINR(Number(val))}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: `Open Invoices (${openInvoices.length})`, icon: Bell },
          { id: 'rules', label: `Reminder Rules (${tRules.length})`, icon: MessageSquare },
          { id: 'promises', label: `Promise-to-Pay (${reconciledPromises.length})`, icon: CalendarCheck },
          { id: 'logs', label: `Logs (${reminderLogs.length})`, icon: MessageSquare },
        ].map((t) => (
          <Button key={t.id} size="sm" variant={tab === t.id ? 'primary' : 'outline'} onClick={() => setTab(t.id as typeof tab)}>
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </Button>
        ))}
      </div>

      {tab === 'overview' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3 text-right">Outstanding</th>
                  <th className="px-4 py-3 text-right">Manual Reminder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {openInvoices.map((inv) => {
                  const cust = tCustomers.find((c) => c.id === inv.customer_id);
                  const isOverdue = inv.due_date < today;
                  return (
                    <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono font-medium">{inv.invoice_number}</td>
                      <td className="px-4 py-3">{cust?.business_name ?? 'Customer'}</td>
                      <td className="px-4 py-3">
                        <span className={isOverdue ? 'text-[#DC2626] font-semibold' : ''}>{formatDateIN(inv.due_date)}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(inv.outstanding_amount)}</td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleManualWhatsApp(inv.id, cust?.business_name ?? 'Customer', inv.invoice_number, inv.outstanding_amount, inv.due_date, inv.customer_id)}
                        >
                          <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'rules' && (
        <Card className="p-4 space-y-3">
          {tRules.map((rule) => (
            <div key={rule.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#0F172A]">{rule.name}</p>
                  <Badge variant="info">{rule.channel.toUpperCase()}</Badge>
                  <Badge>{rule.language.toUpperCase()}</Badge>
                </div>
                <p className="text-xs text-[#64748B]">{rule.template_text}</p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input type="checkbox" checked={rule.is_active} onChange={() => toggleReminderRule(rule.id)} className="h-4 w-4 accent-[#15803D]" />
                {rule.is_active ? 'Active' : 'Paused'}
              </label>
            </div>
          ))}
        </Card>
      )}

      {tab === 'promises' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Promised Date</th>
                  <th className="px-4 py-3 text-right">Promised</th>
                  <th className="px-4 py-3 text-right">Fulfilled</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {reconciledPromises.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">No payment promises recorded yet.</td></tr>
                ) : (
                  reconciledPromises.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-medium">{tCustomers.find((c) => c.id === p.customer_id)?.business_name ?? 'Customer'}</td>
                      <td className="px-4 py-3">{formatDateIN(p.promised_date)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatINR(p.promised_amount)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#15803D]">{formatINR(p.fulfilled_amount)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={p.status === 'fulfilled' ? 'success' : p.status === 'broken' ? 'danger' : 'warning'}>{p.status.replace('_', ' ')}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status !== 'cancelled' && p.status !== 'fulfilled' && (
                          <Button size="sm" variant="outline" onClick={() => updatePromiseStatus(p.id, 'cancelled')}>Cancel</Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'logs' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3 text-right">Amount Snapshot</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {reminderLogs.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-[#64748B]">No reminders logged yet.</td></tr>
                ) : (
                  reminderLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 uppercase font-medium">{l.channel.replace('_', ' ')}</td>
                      <td className="px-4 py-3">{tCustomers.find((c) => c.id === l.customer_id)?.business_name ?? 'Customer'}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatINR(l.outstanding_snapshot)}</td>
                      <td className="px-4 py-3"><Badge variant="info">{l.status.replace(/_/g, ' ')}</Badge></td>
                      <td className="px-4 py-3 text-[#64748B]">{new Date(l.created_at).toLocaleString('en-IN')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={promiseOpen} onClose={() => setPromiseOpen(false)} title="Record Promise-to-Pay" maxWidth="max-w-md">
        <form onSubmit={handleAddPromise} className="space-y-3">
          <div>
            <Label>Customer *</Label>
            <Select value={pCustId} onChange={(e) => setPCustId(e.target.value)}>
              {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Promised Amount (₹) *</Label><Input type="number" min="1" value={pAmount} onChange={(e) => setPAmount(e.target.value)} required /></div>
            <div><Label>Promised Date *</Label><Input type="date" value={pDate} onChange={(e) => setPDate(e.target.value)} required /></div>
          </div>
          <div><Label>Contact Person</Label><Input value={pContact} onChange={(e) => setPContact(e.target.value)} placeholder="Who promised payment?" /></div>
          <div><Label>Remarks</Label><Input value={pRemarks} onChange={(e) => setPRemarks(e.target.value)} placeholder="Follow-up note" /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPromiseOpen(false)}>Cancel</Button>
            <Button type="submit">Save Promise</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

