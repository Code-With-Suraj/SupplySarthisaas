import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Handshake,
  MessageCircle,
  Phone,
  PhoneCall,
  Search,
  Settings2,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, Input, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { useRecoveryStore } from '@/features/recovery/recoveryStore';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { RecoveryGuard } from '@/features/recovery/components/RecoveryGuard';
import {
  CommitmentModal,
  CustomerRecoverySettingsModal,
  FollowUpModal,
  WhatsAppReminderModal,
} from '@/features/recovery/components/RecoveryModals';
import { RecoveryCustomerRow } from '@/features/recovery/recoveryEngine';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

function priorityBadgeVariant(level: string): 'danger' | 'warning' | 'info' | 'neutral' | 'success' {
  if (level === 'critical') return 'danger';
  if (level === 'high') return 'warning';
  if (level === 'medium') return 'info';
  if (level === 'settled') return 'success';
  return 'neutral';
}

function TodaysFollowUpsContent() {
  const actorName = useAppStore((s) => s.session?.user.full_name ?? 'Staff');
  const { tenantId, tenant, customerRows, invoices, staff, hasPermission } = useRecoveryData();
  const { savedViews, saveView, deleteView, bulkAssignCustomers } = useRecoveryStore();

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'score' | 'overdue' | 'days'>('score');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStaffId, setBulkStaffId] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const [activeRow, setActiveRow] = useState<RecoveryCustomerRow | null>(null);
  const [modalType, setModalType] = useState<'followup' | 'commitment' | 'whatsapp' | 'settings' | null>(null);

  const queueRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customerRows
      .filter((r) => r.summary.netOutstanding > 0 || r.summary.disputedOutstanding > 0)
      .filter((r) => {
        if (priorityFilter !== 'all' && r.priority.level !== priorityFilter) return false;
        if (statusFilter !== 'all' && r.statusLabel.toLowerCase() !== statusFilter) return false;
        if (q) {
          const hay = `${r.summary.customer.business_name} ${r.summary.customer.contact_person} ${r.summary.customer.mobile}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'overdue') return b.summary.overdueOutstanding - a.summary.overdueOutstanding;
        if (sortBy === 'days') return b.summary.oldestDueDays - a.summary.oldestDueDays;
        return b.priority.score - a.priority.score;
      });
  }, [customerRows, search, priorityFilter, statusFilter, sortBy]);

  const paged = paginateSlice(queueRows, page, pageSize);
  const tenantViews = savedViews.filter((v) => v.tenant_id === tenantId);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkAssign = () => {
    if (!bulkStaffId || selectedIds.length === 0) return;
    bulkAssignCustomers(tenantId, selectedIds, bulkStaffId);
    toast.success(`Assigned ${selectedIds.length} customer(s)`);
    setSelectedIds([]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Today&apos;s Follow-ups</h1>
          <p className="text-xs text-[#64748B]">
            Prioritized collection workspace with quick actions, bulk assignment &amp; saved views
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const name = `View (${priorityFilter}/${sortBy})`;
              saveView({
                tenant_id: tenantId,
                name,
                filters: { priority: priorityFilter, status: statusFilter, search },
              });
              toast.success(`Saved view: ${name}`);
            }}
          >
            <Bookmark className="w-3.5 h-3.5" /> Save View
          </Button>
        </div>
      </div>

      {/* Saved Views Strip */}
      {tenantViews.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#64748B] font-medium">Saved Views:</span>
          {tenantViews.map((v) => (
            <span key={v.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E2E8F0]">
              <button
                type="button"
                className="font-medium text-[#059669] hover:underline"
                onClick={() => {
                  setPriorityFilter(v.filters.priority ?? 'all');
                  setStatusFilter(v.filters.status ?? 'all');
                  setSearch(v.filters.search ?? '');
                }}
              >
                {v.name}
              </button>
              <button
                type="button"
                className="text-[#94A3B8] hover:text-[#DC2626] ml-1"
                onClick={() => deleteView(tenantId, v.id)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Filters */}
      <Card className="p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search customer, contact, mobile..."
              className="pl-9"
            />
          </div>
          <Select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}>
            <option value="all">All Priorities</option>
            <option value="critical">Critical (80–100)</option>
            <option value="high">High (60–79)</option>
            <option value="medium">Medium (40–59)</option>
            <option value="normal">Normal (0–39)</option>
          </Select>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="all">All Statuses</option>
            <option value="overdue">Overdue</option>
            <option value="broken promise">Broken Promise</option>
            <option value="due today">Due Today</option>
            <option value="disputed">Disputed</option>
            <option value="paused">Paused</option>
          </Select>
          <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'score' | 'overdue' | 'days')}>
            <option value="score">Sort: Priority Score</option>
            <option value="overdue">Sort: Overdue Amount</option>
            <option value="days">Sort: Oldest Due Days</option>
          </Select>
        </div>

        {selectedIds.length > 0 && hasPermission('assign_followup') && (
          <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="info">{selectedIds.length} selected</Badge>
            <Select value={bulkStaffId} onChange={(e) => setBulkStaffId(e.target.value)} className="w-48 h-8">
              <option value="">Select Executive...</option>
              {staff.map((m) => (
                <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
              ))}
            </Select>
            <Button size="sm" onClick={handleBulkAssign} disabled={!bulkStaffId}>
              <UserCheck className="w-3.5 h-3.5" /> Assign Selected
            </Button>
          </div>
        )}
      </Card>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {paged.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">No customers in the recovery queue.</Card>
        ) : paged.map((r) => (
          <MobileDataCard
            key={r.summary.customer.id}
            title={r.summary.customer.business_name}
            subtitle={`${r.summary.customer.contact_person} • ${r.summary.customer.mobile}`}
            amount={formatINR(r.summary.netOutstanding)}
            amountLabel="Outstanding"
            badge={<Badge variant={priorityBadgeVariant(r.priority.level)}>{r.priority.level} ({r.priority.score})</Badge>}
            fields={[
              { label: 'Overdue', value: <span className="text-[#DC2626] font-semibold">{formatINR(r.summary.overdueOutstanding)}</span> },
              { label: 'Oldest Due', value: `${r.summary.oldestDueDays} days` },
              { label: 'Status', value: r.statusLabel },
              { label: 'Recommended', value: r.priority.recommendedAction },
            ]}
            actions={
              <div className="grid grid-cols-3 gap-2 w-full">
                <a href={`tel:${r.summary.customer.mobile}`} className="inline-flex items-center justify-center gap-1 h-9 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#0F172A]">
                  <Phone className="w-3.5 h-3.5 text-[#059669]" /> Call
                </a>
                <Button size="sm" variant="outline" onClick={() => { setActiveRow(r); setModalType('whatsapp'); }}>
                  <MessageCircle className="w-3.5 h-3.5" /> WA
                </Button>
                <Button size="sm" onClick={() => { setActiveRow(r); setModalType('followup'); }}>
                  <PhoneCall className="w-3.5 h-3.5" /> Log
                </Button>
              </div>
            }
          />
        ))}
      </div>

      {/* Desktop Sticky Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto max-h-[65vh]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-3 py-3 w-8">
                  <input
                    type="checkbox"
                    checked={paged.length > 0 && selectedIds.length === paged.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? paged.map((r) => r.summary.customer.id) : [])
                    }
                    className="accent-[#059669]"
                  />
                </th>
                <th className="px-3 py-3 font-semibold">Customer &amp; Contact</th>
                <th className="px-3 py-3 font-semibold text-right">Outstanding</th>
                <th className="px-3 py-3 font-semibold text-right">Overdue</th>
                <th className="px-3 py-3 font-semibold">Oldest Due</th>
                <th className="px-3 py-3 font-semibold">Last / Next Follow-up</th>
                <th className="px-3 py-3 font-semibold">Promised</th>
                <th className="px-3 py-3 font-semibold">Assigned</th>
                <th className="px-3 py-3 font-semibold">Priority</th>
                <th className="px-3 py-3 font-semibold text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-[#64748B]">
                    No pending customers match your filters.
                  </td>
                </tr>
              ) : paged.map((r) => {
                const assigned = staff.find((s) => s.user_id === r.profile?.assigned_executive_id);
                return (
                  <tr key={r.summary.customer.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(r.summary.customer.id)}
                        onChange={() => toggleSelect(r.summary.customer.id)}
                        className="accent-[#059669]"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#0F172A]">{r.summary.customer.business_name}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {r.profile?.collection_contact_person || r.summary.customer.contact_person} ·{' '}
                        <a href={`tel:${r.profile?.collection_mobile || r.summary.customer.mobile}`} className="text-[#059669] hover:underline">
                          {r.profile?.collection_mobile || r.summary.customer.mobile}
                        </a>
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                      {formatINR(r.summary.netOutstanding)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#DC2626] tabular-nums">
                      {formatINR(r.summary.overdueOutstanding)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {r.summary.oldestDueDays > 0 ? `${r.summary.oldestDueDays} days` : 'Not due'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-[11px]">
                      <div>Last: {r.lastFollowUp ? formatDateIN(r.lastFollowUp.followup_date) : '—'}</div>
                      <div className="text-[#059669]">Next: {r.nextFollowUpDate ? formatDateIN(r.nextFollowUpDate) : '—'}</div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-[11px]">
                      {r.activeCommitment ? (
                        <>
                          <div className="font-semibold">{formatINR(r.activeCommitment.remaining_amount)}</div>
                          <div className="text-[#64748B]">{formatDateIN(r.activeCommitment.promised_date)}</div>
                        </>
                      ) : '—'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-[11px]">
                      {assigned?.full_name ?? 'Unassigned'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge variant={priorityBadgeVariant(r.priority.level)}>
                        {r.priority.level} · {r.priority.score}
                      </Badge>
                      <span className="block text-[10px] text-[#64748B] mt-0.5">{r.statusLabel}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                      <a
                        href={`tel:${r.profile?.collection_mobile || r.summary.customer.mobile}`}
                        title="Call Customer"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#E2E8F0] hover:bg-emerald-50 text-[#059669]"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      {hasPermission('send_manual_reminder') && (
                        <button
                          type="button"
                          title="Send WhatsApp Reminder"
                          onClick={() => { setActiveRow(r); setModalType('whatsapp'); }}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#E2E8F0] hover:bg-emerald-50 text-[#059669]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {hasPermission('create_followup') && (
                        <button
                          type="button"
                          title="Record Follow-up"
                          onClick={() => { setActiveRow(r); setModalType('followup'); }}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#E2E8F0] hover:bg-emerald-50 text-[#0F172A]"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {hasPermission('record_payment_commitment') && (
                        <button
                          type="button"
                          title="Record Payment Promise"
                          onClick={() => { setActiveRow(r); setModalType('commitment'); }}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#E2E8F0] hover:bg-amber-50 text-[#D97706]"
                        >
                          <Handshake className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <Link
                        to={`/app/payments?customer=${r.summary.customer.id}`}
                        title="Record Receipt"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#E2E8F0] hover:bg-emerald-50 text-[#16A34A]"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        title="Customer Recovery Settings"
                        onClick={() => { setActiveRow(r); setModalType('settings'); }}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-[#E2E8F0] hover:bg-[#F1F5F9] text-[#64748B]"
                      >
                        <Settings2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={queueRows.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>

      {modalType === 'followup' && activeRow && (
        <FollowUpModal
          open
          onClose={() => setModalType(null)}
          tenantId={tenantId}
          customer={activeRow.summary.customer}
          outstandingAmount={activeRow.summary.netOutstanding}
          invoices={invoices}
          staff={staff}
          actorName={actorName}
        />
      )}
      {modalType === 'commitment' && activeRow && (
        <CommitmentModal
          open
          onClose={() => setModalType(null)}
          tenantId={tenantId}
          customer={activeRow.summary.customer}
          staff={staff}
          actorName={actorName}
        />
      )}
      {modalType === 'whatsapp' && activeRow && (
        <WhatsAppReminderModal
          open
          onClose={() => setModalType(null)}
          tenant={tenant}
          customer={activeRow.summary.customer}
          profile={activeRow.profile}
          outstandingAmount={activeRow.summary.netOutstanding}
          overdueAmount={activeRow.summary.overdueOutstanding}
          overdueDays={activeRow.summary.oldestDueDays}
          promisedAmount={activeRow.activeCommitment?.remaining_amount}
          promisedDate={activeRow.activeCommitment?.promised_date}
          actorName={actorName}
        />
      )}
      {modalType === 'settings' && activeRow && (
        <CustomerRecoverySettingsModal
          open
          onClose={() => setModalType(null)}
          tenantId={tenantId}
          customer={activeRow.summary.customer}
          profile={activeRow.profile}
          staff={staff}
        />
      )}
    </div>
  );
}

export function TodaysFollowUpsPage() {
  return (
    <RecoveryGuard requiredPermission="view_recovery_dashboard">
      <TodaysFollowUpsContent />
    </RecoveryGuard>
  );
}
