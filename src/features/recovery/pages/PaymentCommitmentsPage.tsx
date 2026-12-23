import { useMemo, useState } from 'react';
import { Calendar, Plus, RotateCcw, Wallet, XCircle } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import { RecoveryGuard } from '@/features/recovery/components/RecoveryGuard';
import { CommitmentModal } from '@/features/recovery/components/RecoveryModals';
import { PaymentCommitment } from '@/types/recovery';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

function commitmentBadge(status: PaymentCommitment['status']): 'success' | 'danger' | 'warning' | 'info' | 'neutral' {
  if (status === 'fulfilled') return 'success';
  if (status === 'broken') return 'danger';
  if (status === 'due_today') return 'warning';
  if (status === 'partially_fulfilled' || status === 'rescheduled' || status === 'upcoming') return 'info';
  return 'neutral';
}

function PaymentCommitmentsContent() {
  const actorName = useAppStore((s) => s.session?.user.full_name ?? 'Staff');
  const { tenantId, customerRows, reconciledCommitments, payments, staff, hasPermission } = useRecoveryData();
  const { allocatePaymentToCommitment, rescheduleCommitment, cancelCommitment } = useRecoveryStore();

  const [statusFilter, setStatusFilter] = useState('all');
  const [newCustomerId, setNewCustomerId] = useState('');
  const [newModalOpen, setNewModalOpen] = useState(false);

  const [rescheduleTarget, setRescheduleTarget] = useState<PaymentCommitment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');

  const [linkPaymentTarget, setLinkPaymentTarget] = useState<PaymentCommitment | null>(null);
  const [selectedPaymentId, setSelectedPaymentId] = useState('');
  const [allocAmount, setAllocAmount] = useState('');

  const filtered = useMemo(() => {
    return reconciledCommitments
      .filter((c) => statusFilter === 'all' || c.status === statusFilter)
      .sort((a, b) => a.promised_date.localeCompare(b.promised_date));
  }, [reconciledCommitments, statusFilter]);

  const selectedCustomer = customerRows.find((r) => r.summary.customer.id === newCustomerId)?.summary.customer ?? null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Payment Commitments (Promise-to-Pay)</h1>
          <p className="text-xs text-[#64748B]">
            Track promised dates, reconcile partial receipts without double-counting &amp; preserve reschedule history
          </p>
        </div>
        {hasPermission('record_payment_commitment') && (
          <div className="flex items-center gap-2">
            <Select value={newCustomerId} onChange={(e) => setNewCustomerId(e.target.value)} className="w-48 h-8 text-xs">
              <option value="">Pick customer...</option>
              {customerRows.map((r) => (
                <option key={r.summary.customer.id} value={r.summary.customer.id}>
                  {r.summary.customer.business_name}
                </option>
              ))}
            </Select>
            <Button size="sm" disabled={!selectedCustomer} onClick={() => setNewModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> New Promise
            </Button>
          </div>
        )}
      </div>

      <Card className="p-3.5 flex flex-wrap items-center gap-3">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48 h-8 text-xs">
          <option value="all">All Statuses</option>
          <option value="upcoming">Upcoming</option>
          <option value="due_today">Due Today</option>
          <option value="partially_fulfilled">Partially Fulfilled</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="broken">Broken</option>
          <option value="rescheduled">Rescheduled</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Badge variant="neutral">{filtered.length} commitment(s)</Badge>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Promised Date</th>
                <th className="px-4 py-3 font-semibold text-right">Promised</th>
                <th className="px-4 py-3 font-semibold text-right">Received</th>
                <th className="px-4 py-3 font-semibold text-right">Remaining</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Remarks</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No payment commitments found.
                  </td>
                </tr>
              ) : filtered.map((c) => {
                const cust = customerRows.find((r) => r.summary.customer.id === c.customer_id);
                return (
                  <tr key={c.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5 font-semibold text-[#0F172A]">
                      {cust?.summary.customer.business_name ?? 'Customer'}
                      {c.reschedule_count > 0 && (
                        <span className="block text-[10px] text-[#64748B] font-normal">
                          Rescheduled {c.reschedule_count}x (orig {formatDateIN(c.original_promised_date)})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#64748B]" /> {formatDateIN(c.promised_date)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatINR(c.promised_amount)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#059669]">{formatINR(c.received_amount)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-bold">{formatINR(c.remaining_amount)}</td>
                    <td className="px-4 py-2.5">
                      <Badge variant={commitmentBadge(c.status)}>{c.status.replace(/_/g, ' ')}</Badge>
                    </td>
                    <td className="px-4 py-2.5 max-w-[200px] truncate text-[#64748B]">{c.remarks || '—'}</td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                      {c.status !== 'fulfilled' && c.status !== 'cancelled' && hasPermission('record_payment_commitment') && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setLinkPaymentTarget(c);
                              setAllocAmount(String(c.remaining_amount));
                              setSelectedPaymentId('');
                            }}
                          >
                            <Wallet className="w-3 h-3" /> Link Receipt
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRescheduleTarget(c);
                              setRescheduleDate(c.promised_date);
                              setRescheduleReason('');
                            }}
                          >
                            <RotateCcw className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              cancelCommitment(tenantId, c.id, actorName, 'Cancelled by user');
                              toast.info('Commitment cancelled');
                            }}
                          >
                            <XCircle className="w-3 h-3 text-[#DC2626]" />
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {newModalOpen && selectedCustomer && (
        <CommitmentModal
          open
          onClose={() => setNewModalOpen(false)}
          tenantId={tenantId}
          customer={selectedCustomer}
          staff={staff}
          actorName={actorName}
        />
      )}

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Payment Commitment"
      >
        <div className="space-y-3 text-xs">
          <div>
            <Label>New Promised Date *</Label>
            <Input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} />
          </div>
          <div>
            <Label>Reason *</Label>
            <Input value={rescheduleReason} onChange={(e) => setRescheduleReason(e.target.value)} placeholder="Customer requested additional time..." />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button
              onClick={() => {
                if (!rescheduleTarget || !rescheduleDate || !rescheduleReason.trim()) return;
                rescheduleCommitment({
                  tenantId,
                  commitmentId: rescheduleTarget.id,
                  newDate: rescheduleDate,
                  reason: rescheduleReason.trim(),
                  actorName,
                });
                toast.success('Commitment rescheduled (history preserved)');
                setRescheduleTarget(null);
              }}
            >
              Confirm Reschedule
            </Button>
          </div>
        </div>
      </Modal>

      {/* Link Receipt Modal */}
      <Modal
        open={Boolean(linkPaymentTarget)}
        onClose={() => setLinkPaymentTarget(null)}
        title="Reconcile Receipt with Commitment"
      >
        {linkPaymentTarget && (
          <div className="space-y-3 text-xs">
            <p className="text-[#64748B]">
              Remaining commitment: <strong className="text-[#0F172A]">{formatINR(linkPaymentTarget.remaining_amount)}</strong>
            </p>
            <div>
              <Label>Select Posted Payment Receipt</Label>
              <Select value={selectedPaymentId} onChange={(e) => setSelectedPaymentId(e.target.value)}>
                <option value="">Choose receipt...</option>
                {payments
                  .filter((p) => p.customer_id === linkPaymentTarget.customer_id && p.status === 'posted')
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.receipt_number} · {formatDateIN(p.payment_date)} · {formatINR(p.amount)}
                    </option>
                  ))}
              </Select>
            </div>
            <div>
              <Label>Amount to Apply (₹)</Label>
              <Input type="number" min={0.01} step="0.01" value={allocAmount} onChange={(e) => setAllocAmount(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setLinkPaymentTarget(null)}>Cancel</Button>
              <Button
                onClick={() => {
                  const p = payments.find((x) => x.id === selectedPaymentId);
                  if (!p || Number(allocAmount) <= 0) return;
                  const res = allocatePaymentToCommitment({
                    tenantId,
                    commitmentId: linkPaymentTarget.id,
                    paymentId: p.id,
                    receiptNumber: p.receipt_number,
                    amount: Number(allocAmount),
                    allocatedDate: p.payment_date,
                  });
                  if (res.ok) {
                    toast.success('Receipt reconciled with commitment');
                    setLinkPaymentTarget(null);
                  } else {
                    toast.error(res.error);
                  }
                }}
              >
                Apply Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function PaymentCommitmentsPage() {
  return (
    <RecoveryGuard requiredPermission="view_payment_commitment">
      <PaymentCommitmentsContent />
    </RecoveryGuard>
  );
}
