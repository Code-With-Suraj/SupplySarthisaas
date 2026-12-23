import { useMemo, useState } from 'react';
import { RefreshCw, XCircle } from 'lucide-react';
import { Badge, Button, Card, Input, Select } from '@/components/ui/primitives';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import { RecoveryGuard } from '@/features/recovery/components/RecoveryGuard';
import { ReminderStatus } from '@/types/recovery';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

function statusVariant(status: ReminderStatus): 'success' | 'danger' | 'warning' | 'info' | 'neutral' {
  if (status === 'delivered' || status === 'read' || status === 'manually_confirmed_sent') return 'success';
  if (status === 'failed') return 'danger';
  if (status === 'queued' || status === 'processing') return 'warning';
  if (status === 'sent' || status === 'whatsapp_opened') return 'info';
  return 'neutral';
}

function ReminderHistoryContent() {
  const { tenantId, reminderLogs } = useRecoveryData();
  const updateReminderStatus = useRecoveryStore((s) => s.updateReminderStatus);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reminderLogs
      .filter((r) => statusFilter === 'all' || r.status === statusFilter)
      .filter((r) => !q || `${r.customer_name} ${r.message_preview}`.toLowerCase().includes(q));
  }, [reminderLogs, statusFilter, search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Reminder History &amp; Queue</h1>
        <p className="text-xs text-[#64748B]">
          Tracks manual WhatsApp opens, provider-confirmed deliveries, retries &amp; cancellations
        </p>
      </div>

      <Card className="p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer or message..."
        />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="prepared">Prepared</option>
          <option value="whatsapp_opened">WhatsApp Opened</option>
          <option value="manually_confirmed_sent">Manually Confirmed Sent</option>
          <option value="queued">Queued</option>
          <option value="processing">Processing</option>
          <option value="sent">Sent</option>
          <option value="delivered">Delivered</option>
          <option value="read">Read</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <div className="flex items-center text-xs text-[#64748B] justify-end">
          Showing {filtered.length} reminder record(s)
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Channel</th>
                <th className="px-4 py-3 font-semibold">Message Preview</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Provider / Failure</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No reminders logged yet. Open WhatsApp from Today&apos;s Follow-ups to log reminders.
                  </td>
                </tr>
              ) : filtered.map((r) => (
                <tr key={r.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-2.5 whitespace-nowrap">{formatDateIN(r.reminder_date)}</td>
                  <td className="px-4 py-2.5 font-semibold text-[#0F172A]">{r.customer_name}</td>
                  <td className="px-4 py-2.5 uppercase text-[10px] font-medium text-[#475569]">{r.channel.replace('_', ' ')}</td>
                  <td className="px-4 py-2.5 max-w-[260px] truncate text-[#475569]" title={r.message_preview}>{r.message_preview}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatINR(r.outstanding_amount)}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={statusVariant(r.status)}>{r.status.replace(/_/g, ' ')}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-[11px] text-[#64748B]">
                    {r.failure_reason ? (
                      <span className="text-[#DC2626]">{r.failure_reason}</span>
                    ) : (
                      <span>{r.provider_reference || r.provider_name}</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                    {r.status === 'failed' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          updateReminderStatus(tenantId, r.id, 'queued');
                          toast.success('Queued for retry');
                        }}
                      >
                        <RefreshCw className="w-3 h-3" /> Retry
                      </Button>
                    )}
                    {r.status === 'queued' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          updateReminderStatus(tenantId, r.id, 'cancelled', { failureReason: 'Cancelled by staff' });
                          toast.info('Reminder cancelled');
                        }}
                      >
                        <XCircle className="w-3 h-3 text-[#DC2626]" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function ReminderHistoryPage() {
  return (
    <RecoveryGuard requiredPermission="view_reminder_history">
      <ReminderHistoryContent />
    </RecoveryGuard>
  );
}
