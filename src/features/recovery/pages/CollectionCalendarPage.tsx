import { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { RecoveryGuard } from '@/features/recovery/components/RecoveryGuard';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { addDaysISO } from '@/features/recovery/recoveryEngine';

type CalView = 'day' | 'week' | 'month' | 'agenda';

interface CalendarEvent {
  id: string;
  date: string;
  type: 'invoice_due' | 'followup' | 'commitment' | 'broken_promise';
  customerName: string;
  label: string;
  amount: number;
  staff?: string;
}

function CollectionCalendarContent() {
  const { customerRows, reconciledCommitments, followUps, today } = useRecoveryData();
  const [view, setView] = useState<CalView>('agenda');
  const [selectedDate, setSelectedDate] = useState(today);

  const events = useMemo<CalendarEvent[]>(() => {
    const list: CalendarEvent[] = [];
    for (const r of customerRows) {
      for (const ir of r.summary.invoiceRows) {
        list.push({
          id: `inv-${ir.invoice.id}`,
          date: ir.dueDate,
          type: 'invoice_due',
          customerName: r.summary.customer.business_name,
          label: `Due: ${ir.invoice.invoice_number}`,
          amount: ir.effectiveOutstanding,
        });
      }
    }
    for (const f of followUps) {
      const cust = customerRows.find((r) => r.summary.customer.id === f.customer_id);
      const dt = f.next_followup_date || f.followup_date;
      list.push({
        id: `fu-${f.id}`,
        date: dt,
        type: 'followup',
        customerName: cust?.summary.customer.business_name ?? 'Customer',
        label: `Follow-up (${f.contact_method})`,
        amount: f.expected_payment_amount ?? 0,
        staff: f.assigned_staff_name,
      });
    }
    for (const c of reconciledCommitments) {
      if (c.status === 'cancelled' || c.status === 'fulfilled') continue;
      const cust = customerRows.find((r) => r.summary.customer.id === c.customer_id);
      list.push({
        id: `pc-${c.id}`,
        date: c.promised_date,
        type: c.status === 'broken' ? 'broken_promise' : 'commitment',
        customerName: cust?.summary.customer.business_name ?? 'Customer',
        label: c.status === 'broken' ? 'Broken Promise' : 'Payment Promise',
        amount: c.remaining_amount,
        staff: c.assigned_executive_name,
      });
    }
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [customerRows, followUps, reconciledCommitments]);

  const visibleEvents = useMemo(() => {
    if (view === 'day') return events.filter((e) => e.date === selectedDate);
    if (view === 'week') {
      const end = addDaysISO(selectedDate, 6);
      return events.filter((e) => e.date >= selectedDate && e.date <= end);
    }
    if (view === 'month') {
      const ym = selectedDate.slice(0, 7);
      return events.filter((e) => e.date.startsWith(ym));
    }
    return events;
  }, [events, view, selectedDate]);

  const expectedTotal = visibleEvents.reduce((s, e) => s + e.amount, 0);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of visibleEvents) {
      const arr = map.get(e.date) ?? [];
      arr.push(e);
      map.set(e.date, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [visibleEvents]);

  const eventBadge = (type: CalendarEvent['type']): 'danger' | 'warning' | 'info' | 'success' => {
    if (type === 'broken_promise') return 'danger';
    if (type === 'commitment') return 'success';
    if (type === 'followup') return 'info';
    return 'warning';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Collection Calendar</h1>
          <p className="text-xs text-[#64748B]">
            Invoice due dates, scheduled follow-ups, expected collections &amp; broken promises
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-[#E2E8F0] rounded-lg p-0.5 text-xs">
            {(['day', 'week', 'month', 'agenda'] as CalView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3 py-1 rounded-md capitalize font-medium ${
                  view === v ? 'bg-[#059669] text-white' : 'text-[#64748B]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => setSelectedDate(addDaysISO(selectedDate, -7))}>
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-8 px-2 text-xs border border-[#E2E8F0] rounded-lg bg-white"
          />
          <Button size="sm" variant="outline" onClick={() => setSelectedDate(addDaysISO(selectedDate, 7))}>
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3 bg-emerald-50/40 border-emerald-200">
        <div className="flex items-center gap-2 text-sm text-[#0F172A]">
          <CalendarIcon className="w-4 h-4 text-[#059669]" />
          <span className="font-semibold capitalize">{view} View</span>
          <span className="text-xs text-[#64748B]">({visibleEvents.length} events)</span>
        </div>
        <div className="text-right">
          <span className="text-[11px] text-[#64748B] block">Total Expected Collection</span>
          <strong className="text-lg text-[#059669] tabular-nums">{formatINR(expectedTotal)}</strong>
        </div>
      </Card>

      {groupedByDate.length === 0 ? (
        <Card className="p-10 text-center text-xs text-[#64748B]">
          No collection events scheduled for this period.
        </Card>
      ) : (
        <div className="space-y-3">
          {groupedByDate.map(([date, items]) => {
            const daySum = items.reduce((s, x) => s + x.amount, 0);
            return (
              <Card key={date} className="overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between text-xs">
                  <span className="font-bold text-[#0F172A]">
                    {formatDateIN(date)} {date === today && <Badge variant="success" className="ml-1">Today</Badge>}
                  </span>
                  <span className="font-semibold text-[#059669] tabular-nums">Expected: {formatINR(daySum)}</span>
                </div>
                <div className="divide-y divide-[#E2E8F0]">
                  {items.map((ev) => (
                    <div key={ev.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant={eventBadge(ev.type)}>{ev.label}</Badge>
                        <span className="font-semibold text-[#0F172A] truncate">{ev.customerName}</span>
                        {ev.staff && <span className="text-[11px] text-[#64748B]">· {ev.staff}</span>}
                      </div>
                      <span className="font-bold tabular-nums text-[#0F172A]">
                        {ev.amount > 0 ? formatINR(ev.amount) : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CollectionCalendarPage() {
  return (
    <RecoveryGuard requiredPermission="view_recovery_dashboard">
      <CollectionCalendarContent />
    </RecoveryGuard>
  );
}
