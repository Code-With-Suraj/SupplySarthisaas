import { useMemo, useState } from 'react';
import { AlertTriangle, Clock, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select, StatCard } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import { RecoveryGuard } from '@/features/recovery/components/RecoveryGuard';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

function CustomerOutstandingContent() {
  const actorName = useAppStore((s) => s.session?.user.full_name ?? 'Staff');
  const [asOfDate, setAsOfDate] = useState('');
  const [bucketFilter, setBucketFilter] = useState('all');
  const [disputeFilter, setDisputeFilter] = useState<'all' | 'disputed' | 'clean'>('all');
  const [search, setSearch] = useState('');
  const [timelineCustomerId, setTimelineCustomerId] = useState<string | null>(null);
  const [disputeInvoice, setDisputeInvoice] = useState<{ customerId: string; invoiceId: string; invoiceNumber: string; maxAmount: number } | null>(null);
  const [disputeReason, setDisputeReason] = useState('');

  const { tenantId, customerRows, settings, followUps, kpis } = useRecoveryData(asOfDate || undefined);
  const { openDispute, disputes, resolveDispute } = useRecoveryStore();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customerRows
      .filter((r) => r.summary.netOutstanding > 0 || r.summary.customerAdvances > 0 || r.summary.disputedOutstanding > 0)
      .filter((r) => {
        if (bucketFilter !== 'all' && (r.summary.bucketTotals[bucketFilter] ?? 0) <= 0) return false;
        if (disputeFilter === 'disputed' && r.summary.disputedOutstanding <= 0) return false;
        if (disputeFilter === 'clean' && r.summary.disputedOutstanding > 0) return false;
        if (q && !r.summary.customer.business_name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.summary.netOutstanding - a.summary.netOutstanding);
  }, [customerRows, bucketFilter, disputeFilter, search]);

  const timelineRow = timelineCustomerId
    ? customerRows.find((r) => r.summary.customer.id === timelineCustomerId)
    : null;
  const timelineFollowUps = timelineCustomerId
    ? followUps.filter((f) => f.customer_id === timelineCustomerId)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Customer Outstanding &amp; Ageing</h1>
          <p className="text-xs text-[#64748B]">
            Reconciled from posted invoices, receipts, allocations, credit/debit notes &amp; opening balances
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label className="mb-0 text-xs">As of Date:</Label>
          <Input type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} className="w-36 h-8 text-xs" />
        </div>
      </div>

      {/* Separated Receivable Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Net Outstanding" value={formatINR(kpis.totalOutstanding)} tone="warning" />
        <StatCard label="Overdue" value={formatINR(kpis.totalOverdue)} tone="danger" />
        <StatCard label="Due Today" value={formatINR(kpis.dueToday)} tone="info" />
        <StatCard label="Due in 7 Days" value={formatINR(kpis.dueWithin7Days)} />
        <StatCard label="Unallocated Advances" value={formatINR(kpis.totalUnallocated)} tone="success" />
        <StatCard label="Disputed" value={formatINR(kpis.totalDisputed)} tone={kpis.totalDisputed > 0 ? 'danger' : 'default'} />
      </div>

      {/* Filters */}
      <Card className="p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer..."
          />
          <Select value={bucketFilter} onChange={(e) => setBucketFilter(e.target.value)}>
            <option value="all">All Ageing Buckets</option>
            {settings.ageing_buckets.map((b) => (
              <option key={b.key} value={b.key}>{b.label}</option>
            ))}
          </Select>
          <Select value={disputeFilter} onChange={(e) => setDisputeFilter(e.target.value as 'all' | 'disputed' | 'clean')}>
            <option value="all">All Dispute Statuses</option>
            <option value="disputed">Has Disputed Invoice</option>
            <option value="clean">No Disputes</option>
          </Select>
        </div>
      </Card>

      {/* Main Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-3 py-3 font-semibold">Customer</th>
                <th className="px-3 py-3 font-semibold text-right">Unpaid Inv</th>
                <th className="px-3 py-3 font-semibold text-right">Advances</th>
                <th className="px-3 py-3 font-semibold text-right">Net Outst.</th>
                <th className="px-3 py-3 font-semibold text-right">Not Due</th>
                <th className="px-3 py-3 font-semibold text-right">1–30d</th>
                <th className="px-3 py-3 font-semibold text-right">31–60d</th>
                <th className="px-3 py-3 font-semibold text-right">61+d</th>
                <th className="px-3 py-3 font-semibold text-right">Disputed</th>
                <th className="px-3 py-3 font-semibold text-right">Ledger</th>
                <th className="px-3 py-3 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-[#64748B]">
                    No outstanding balances found for the selected criteria.
                  </td>
                </tr>
              ) : filtered.map((r) => {
                const b = r.summary.bucketTotals;
                const d1to30 = (b.d_1_7 ?? 0) + (b.d_8_15 ?? 0) + (b.d_16_30 ?? 0);
                const d61plus = (b.d_61_90 ?? 0) + (b.d_90_plus ?? 0);
                return (
                  <tr key={r.summary.customer.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#0F172A]">{r.summary.customer.business_name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] text-[#64748B]">{r.summary.unpaidInvoiceCount} inv</span>
                        {r.summary.missingDueDateCount > 0 && (
                          <Badge variant="warning" className="text-[9px] inline-flex items-center gap-0.5">
                            <AlertTriangle className="w-2.5 h-2.5" /> Missing Due Date
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(r.summary.unpaidInvoiceBalance)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#059669]">{formatINR(r.summary.customerAdvances)}</td>
                    <td className="px-3 py-2.5 text-right font-bold tabular-nums">{formatINR(r.summary.netOutstanding)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(r.summary.notYetDueOutstanding + r.summary.dueTodayOutstanding)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(d1to30)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#D97706]">{formatINR(b.d_31_60 ?? 0)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#DC2626]">{formatINR(d61plus)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#DC2626]">{formatINR(r.summary.disputedOutstanding)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#64748B]">{formatINR(r.summary.ledgerClosingBalance)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <Button size="sm" variant="outline" onClick={() => setTimelineCustomerId(r.summary.customer.id)}>
                        View
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Customer Detail & Timeline Modal */}
      <Modal
        open={Boolean(timelineRow)}
        onClose={() => setTimelineCustomerId(null)}
        title={timelineRow ? `${timelineRow.summary.customer.business_name} — Invoices & Timeline` : 'Details'}
      >
        {timelineRow && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <p className="font-semibold text-[#0F172A]">Priority Score: {timelineRow.priority.score}/100 ({timelineRow.priority.level})</p>
              <p className="text-[11px] text-[#64748B] mt-0.5">{timelineRow.priority.reasons.join(' · ')}</p>
              <p className="text-[11px] text-[#059669] mt-1 font-medium">Recommended: {timelineRow.priority.recommendedAction}</p>
            </div>

            <div>
              <h4 className="font-semibold text-[#0F172A] mb-1.5">Unpaid Invoices</h4>
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg max-h-48 overflow-y-auto">
                {timelineRow.summary.invoiceRows.length === 0 ? (
                  <p className="p-3 text-[#94A3B8]">No unpaid invoices.</p>
                ) : timelineRow.summary.invoiceRows.map((ir) => {
                  const openDsp = disputes.find((d) => d.invoice_id === ir.invoice.id && d.status !== 'resolved');
                  return (
                    <div key={ir.invoice.id} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold">{ir.invoice.invoice_number}</p>
                        <p className="text-[10px] text-[#64748B]">
                          Due {formatDateIN(ir.dueDate)} · {ir.daysOverdue > 0 ? `${ir.daysOverdue}d overdue` : 'Not due'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold tabular-nums">{formatINR(ir.effectiveOutstanding)}</span>
                        {openDsp ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              resolveDispute(tenantId, openDsp.id, 'Resolved via recovery screen');
                              toast.success('Dispute marked resolved');
                            }}
                          >
                            Resolve Dispute
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setDisputeInvoice({
                                customerId: timelineRow.summary.customer.id,
                                invoiceId: ir.invoice.id,
                                invoiceNumber: ir.invoice.invoice_number,
                                maxAmount: ir.effectiveOutstanding,
                              })
                            }
                          >
                            <ShieldAlert className="w-3 h-3" /> Dispute
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-[#0F172A] mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Follow-up Timeline
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {timelineFollowUps.length === 0 ? (
                  <p className="text-[#94A3B8]">No follow-ups recorded yet.</p>
                ) : timelineFollowUps.map((fu) => (
                  <div key={fu.id} className="p-2.5 rounded-lg border border-[#E2E8F0] bg-white">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-semibold">{formatDateIN(fu.followup_date)} {fu.followup_time} · {fu.contact_method}</span>
                      <Badge variant="neutral">{fu.customer_response.replace(/_/g, ' ')}</Badge>
                    </div>
                    <p className="text-[#475569] mt-1">{fu.remarks}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Mark Disputed Modal */}
      <Modal
        open={Boolean(disputeInvoice)}
        onClose={() => setDisputeInvoice(null)}
        title={`Mark Invoice Disputed — ${disputeInvoice?.invoiceNumber ?? ''}`}
      >
        <div className="space-y-3 text-xs">
          <p className="text-[#64748B]">Disputed invoices are separated from the automated priority queue until resolved.</p>
          <div>
            <Label>Dispute Reason *</Label>
            <Input value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} placeholder="e.g., Short quantity claim / rate difference" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDisputeInvoice(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!disputeInvoice || !disputeReason.trim()) return;
                openDispute({
                  tenant_id: tenantId,
                  customer_id: disputeInvoice.customerId,
                  invoice_id: disputeInvoice.invoiceId,
                  reason: disputeReason.trim(),
                  disputed_amount: disputeInvoice.maxAmount,
                  opened_by: actorName,
                });
                toast.success('Invoice flagged as disputed');
                setDisputeReason('');
                setDisputeInvoice(null);
              }}
            >
              Confirm Dispute
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function CustomerOutstandingPage() {
  return (
    <RecoveryGuard requiredPermission="view_outstanding_details">
      <CustomerOutstandingContent />
    </RecoveryGuard>
  );
}
