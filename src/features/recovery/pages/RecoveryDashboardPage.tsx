import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  PhoneCall,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, Card, CardHeader, Input, Select, StatCard } from '@/components/ui/primitives';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { RecoveryGuard } from '@/features/recovery/components/RecoveryGuard';
import { formatDateIN, formatINR } from '@/utils/formatters';

function RecoveryDashboardContent() {
  const navigate = useNavigate();
  const [asOfDate, setAsOfDate] = useState('');
  const [customerFilter, setCustomerFilter] = useState('all');

  const {
    customerRows,
    reconciledCommitments,
    followUps,
    payments,
    settings,
    kpis,
    today,
  } = useRecoveryData(asOfDate || undefined);

  const visibleRows = useMemo(() => {
    if (customerFilter === 'all') return customerRows;
    return customerRows.filter((r) => r.summary.customer.id === customerFilter);
  }, [customerRows, customerFilter]);

  const ageingChartData = useMemo(() => {
    return settings.ageing_buckets.map((b) => {
      const value = visibleRows.reduce((s, r) => s + (r.summary.bucketTotals[b.key] ?? 0), 0);
      return { name: b.label, value: Math.round(value) };
    });
  }, [settings.ageing_buckets, visibleRows]);

  const monthlyTrendData = useMemo(() => {
    const map = new Map<string, { month: string; actual: number; expected: number }>();
    for (const p of payments) {
      if (p.status !== 'posted') continue;
      if (customerFilter !== 'all' && p.customer_id !== customerFilter) continue;
      const m = p.payment_date.slice(0, 7);
      const cur = map.get(m) ?? { month: m, actual: 0, expected: 0 };
      cur.actual += p.amount;
      map.set(m, cur);
    }
    for (const c of reconciledCommitments) {
      if (c.status === 'cancelled') continue;
      if (customerFilter !== 'all' && c.customer_id !== customerFilter) continue;
      const m = c.promised_date.slice(0, 7);
      const cur = map.get(m) ?? { month: m, actual: 0, expected: 0 };
      cur.expected += c.promised_amount;
      map.set(m, cur);
    }
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [payments, reconciledCommitments, customerFilter]);

  const topOverdue = useMemo(() => {
    return [...visibleRows]
      .filter((r) => r.summary.overdueOutstanding > 0)
      .sort((a, b) => b.summary.overdueOutstanding - a.summary.overdueOutstanding)
      .slice(0, 10);
  }, [visibleRows]);

  const staffPerformance = useMemo(() => {
    const map = new Map<string, { staff: string; followUps: number; commitments: number; collected: number }>();
    for (const f of followUps) {
      const name = f.assigned_staff_name || f.created_by || 'Unassigned';
      const cur = map.get(name) ?? { staff: name, followUps: 0, commitments: 0, collected: 0 };
      cur.followUps += 1;
      map.set(name, cur);
    }
    for (const c of reconciledCommitments) {
      const name = c.assigned_executive_name || c.created_by || 'Unassigned';
      const cur = map.get(name) ?? { staff: name, followUps: 0, commitments: 0, collected: 0 };
      cur.commitments += 1;
      cur.collected += c.received_amount;
      map.set(name, cur);
    }
    return Array.from(map.values()).slice(0, 6);
  }, [followUps, reconciledCommitments]);

  const behaviorData = useMemo(() => {
    const onTime = visibleRows.filter((r) => r.summary.netOutstanding > 0 && r.summary.overdueOutstanding === 0).length;
    const overdue = visibleRows.filter((r) => r.summary.overdueOutstanding > 0 && r.brokenPromiseCount === 0).length;
    const broken = visibleRows.filter((r) => r.brokenPromiseCount > 0).length;
    const settled = visibleRows.filter((r) => r.summary.netOutstanding <= 0).length;
    return [
      { name: 'Settled', value: settled, color: '#16A34A' },
      { name: 'Not Due', value: onTime, color: '#059669' },
      { name: 'Overdue', value: overdue, color: '#D97706' },
      { name: 'Broken Promise', value: broken, color: '#DC2626' },
    ].filter((x) => x.value > 0);
  }, [visibleRows]);

  const contactToday = useMemo(
    () =>
      visibleRows
        .filter((r) => r.summary.netOutstanding > 0 && (r.priority.level === 'critical' || r.priority.level === 'high' || r.nextFollowUpDate === today))
        .sort((a, b) => b.priority.score - a.priority.score)
        .slice(0, 5),
    [visibleRows, today]
  );

  const overdueCommitments = useMemo(
    () => reconciledCommitments.filter((c) => c.status === 'broken').slice(0, 5),
    [reconciledCommitments]
  );

  const upcomingCommitments = useMemo(
    () =>
      reconciledCommitments
        .filter((c) => ['upcoming', 'due_today', 'partially_fulfilled', 'rescheduled'].includes(c.status))
        .sort((a, b) => a.promised_date.localeCompare(b.promised_date))
        .slice(0, 5),
    [reconciledCommitments]
  );

  const highValueCustomers = useMemo(
    () =>
      [...visibleRows]
        .filter((r) => r.summary.netOutstanding > 0)
        .sort((a, b) => b.summary.netOutstanding - a.summary.netOutstanding)
        .slice(0, 5),
    [visibleRows]
  );

  const exceedingCredit = useMemo(
    () => visibleRows.filter((r) => r.summary.customer.credit_limit_enabled && r.summary.creditUtilizationPct >= 100),
    [visibleRows]
  );

  const noRecentFollowUp = useMemo(
    () => visibleRows.filter((r) => r.summary.overdueOutstanding > 0 && !r.lastFollowUp).slice(0, 5),
    [visibleRows]
  );

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Smart Recovery Dashboard</h1>
          <p className="text-xs text-[#64748B]">
            Receivables intelligence, collection priority scoring, follow-ups &amp; promise-to-pay tracking
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            aria-label="As-of date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
            className="w-36 h-8 text-xs"
          />
          <Select
            aria-label="Filter by customer"
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="w-48 h-8 text-xs"
          >
            <option value="all">All Customers</option>
            {customerRows.map((r) => (
              <option key={r.summary.customer.id} value={r.summary.customer.id}>
                {r.summary.customer.business_name}
              </option>
            ))}
          </Select>
          <Link to="/app/recovery/follow-ups">
            <Button size="sm">
              <PhoneCall className="w-3.5 h-3.5" /> Start Calling
            </Button>
          </Link>
        </div>
      </div>

      {/* 8 Clickable KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button type="button" onClick={() => navigate('/app/recovery/outstanding')} className="text-left">
          <StatCard
            label={`Total Outstanding (${kpis.outstandingCustomersCount} cust)`}
            value={formatINR(kpis.totalOutstanding)}
            tone="warning"
            icon={<CreditCard className="w-4 h-4" />}
          />
        </button>
        <button type="button" onClick={() => navigate('/app/recovery/outstanding?filter=overdue')} className="text-left">
          <StatCard
            label={`Total Overdue (${kpis.overdueInvoicesCount} inv)`}
            value={formatINR(kpis.totalOverdue)}
            tone="danger"
            icon={<AlertTriangle className="w-4 h-4" />}
          />
        </button>
        <button type="button" onClick={() => navigate('/app/recovery/outstanding?filter=due_today')} className="text-left">
          <StatCard
            label={`Due Today (${kpis.dueTodayCustomersCount} cust)`}
            value={formatINR(kpis.dueToday)}
            tone="info"
            icon={<Clock className="w-4 h-4" />}
          />
        </button>
        <button type="button" onClick={() => navigate('/app/recovery/outstanding?filter=due_7')} className="text-left">
          <StatCard
            label={`Due Within 7 Days (${kpis.due7CustomersCount} cust)`}
            value={formatINR(kpis.dueWithin7Days)}
            icon={<CalendarClock className="w-4 h-4" />}
          />
        </button>
        <button type="button" onClick={() => navigate('/app/payments')} className="text-left">
          <StatCard
            label="Collected Today"
            value={formatINR(kpis.collectedToday)}
            tone="success"
            icon={<Wallet className="w-4 h-4" />}
          />
        </button>
        <button type="button" onClick={() => navigate('/app/recovery/reports')} className="text-left">
          <StatCard
            label="Collected This Month"
            value={formatINR(kpis.collectedThisMonth)}
            tone="success"
            icon={<IndianRupee className="w-4 h-4" />}
          />
        </button>
        <button type="button" onClick={() => navigate('/app/recovery/commitments?status=due_today')} className="text-left">
          <StatCard
            label={`Today's Commitments (${kpis.todaysCommitmentsCount})`}
            value={formatINR(kpis.todaysCommitmentsAmount)}
            tone="info"
            icon={<CheckCircle2 className="w-4 h-4" />}
          />
        </button>
        <button type="button" onClick={() => navigate('/app/recovery/commitments?status=broken')} className="text-left">
          <StatCard
            label={`Broken Promises (${kpis.brokenCommitmentsCount})`}
            value={formatINR(kpis.brokenCommitmentsAmount)}
            tone="danger"
            icon={<AlertTriangle className="w-4 h-4" />}
          />
        </button>
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Outstanding Ageing Analysis" subtitle="Invoice due-date buckets (8-bucket default)" />
          <div className="p-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageingChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="value" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Expected vs Actual Collection" subtitle="Monthly committed vs received" />
          <div className="p-4 h-64">
            {monthlyTrendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#94A3B8]">
                No collection trend data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: number) => formatINR(v)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="expected" stroke="#D97706" strokeWidth={2} name="Expected" />
                  <Line type="monotone" dataKey="actual" stroke="#059669" strokeWidth={2} name="Actual Collected" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Top 10 Overdue Customers" subtitle="Prioritized by overdue value" />
          <div className="p-4 h-64">
            {topOverdue.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#94A3B8]">
                No overdue customers right now.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topOverdue.map((r) => ({
                    name: r.summary.customer.business_name.slice(0, 16),
                    overdue: Math.round(r.summary.overdueOutstanding),
                  }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: number) => formatINR(v)} />
                  <Bar dataKey="overdue" fill="#DC2626" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Customer Payment Behavior" subtitle="Portfolio segmentation" />
          <div className="p-4 h-64">
            {behaviorData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#94A3B8]">
                No customers available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={behaviorData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={46} outerRadius={72} paddingAngle={3}>
                    {behaviorData.map((d) => <Cell key={d.name} fill={d.color} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Staff Performance */}
      <Card>
        <CardHeader title="Collection Performance by Staff" subtitle="Follow-ups logged and commitments tracked" />
        <div className="p-4 overflow-x-auto">
          {staffPerformance.length === 0 ? (
            <p className="text-xs text-[#94A3B8] text-center py-4">
              Record follow-ups or commitments to track executive performance.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-3 py-2 font-semibold">Executive</th>
                  <th className="px-3 py-2 font-semibold text-right">Follow-ups</th>
                  <th className="px-3 py-2 font-semibold text-right">Commitments</th>
                  <th className="px-3 py-2 font-semibold text-right">Collected vs Promise</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {staffPerformance.map((sp) => (
                  <tr key={sp.staff}>
                    <td className="px-3 py-2 font-medium text-[#0F172A]">{sp.staff}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{sp.followUps}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{sp.commitments}</td>
                    <td className="px-3 py-2 text-right font-semibold text-[#059669] tabular-nums">{formatINR(sp.collected)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {/* 6 Action Sections */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        <Card>
          <CardHeader
            title="Customers to Contact Today"
            subtitle="Priority queue"
            action={<Link to="/app/recovery/follow-ups" className="text-xs font-medium text-[#059669] inline-flex items-center gap-0.5">Open <ArrowUpRight className="w-3.5 h-3.5" /></Link>}
          />
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {contactToday.length === 0 ? (
              <p className="p-4 text-[#94A3B8]">All caught up for today.</p>
            ) : contactToday.map((r) => (
              <div key={r.summary.customer.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-[#0F172A] truncate">{r.summary.customer.business_name}</p>
                  <p className="text-[10px] text-[#64748B]">{r.priority.recommendedAction}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold tabular-nums">{formatINR(r.summary.netOutstanding)}</p>
                  <Badge variant={r.priority.level === 'critical' ? 'danger' : 'warning'}>{r.priority.level} ({r.priority.score})</Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Overdue Payment Commitments"
            subtitle="Broken promises"
            action={<Link to="/app/recovery/commitments" className="text-xs font-medium text-[#059669]">View all</Link>}
          />
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {overdueCommitments.length === 0 ? (
              <p className="p-4 text-[#94A3B8]">No broken commitments.</p>
            ) : overdueCommitments.map((c) => {
              const cust = customerRows.find((r) => r.summary.customer.id === c.customer_id);
              return (
                <div key={c.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{cust?.summary.customer.business_name ?? 'Customer'}</p>
                    <p className="text-[10px] text-[#DC2626]">Promised {formatDateIN(c.promised_date)}</p>
                  </div>
                  <p className="font-bold text-[#DC2626] tabular-nums">{formatINR(c.remaining_amount)}</p>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Upcoming Payment Commitments" subtitle="Next promised inflows" />
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {upcomingCommitments.length === 0 ? (
              <p className="p-4 text-[#94A3B8]">No upcoming commitments.</p>
            ) : upcomingCommitments.map((c) => {
              const cust = customerRows.find((r) => r.summary.customer.id === c.customer_id);
              return (
                <div key={c.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{cust?.summary.customer.business_name ?? 'Customer'}</p>
                    <p className="text-[10px] text-[#64748B]">Due {formatDateIN(c.promised_date)}</p>
                  </div>
                  <p className="font-bold text-[#059669] tabular-nums">{formatINR(c.remaining_amount)}</p>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="High-Value Outstanding" subtitle="Largest receivables" />
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {highValueCustomers.length === 0 ? (
              <p className="p-4 text-[#94A3B8]">No outstanding balances.</p>
            ) : highValueCustomers.map((r) => (
              <div key={r.summary.customer.id} className="px-4 py-2.5 flex items-center justify-between">
                <span className="font-medium text-[#0F172A] truncate">{r.summary.customer.business_name}</span>
                <span className="font-bold tabular-nums">{formatINR(r.summary.netOutstanding)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Exceeding Credit Limit" subtitle="100%+ utilization" action={<Users className="w-4 h-4 text-[#DC2626]" />} />
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {exceedingCredit.length === 0 ? (
              <p className="p-4 text-[#94A3B8]">No customers exceeding credit limits.</p>
            ) : exceedingCredit.slice(0, 5).map((r) => (
              <div key={r.summary.customer.id} className="px-4 py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#0F172A]">{r.summary.customer.business_name}</p>
                  <p className="text-[10px] text-[#64748B]">Limit: {formatINR(r.summary.customer.credit_limit)}</p>
                </div>
                <Badge variant="danger">{r.summary.creditUtilizationPct.toFixed(0)}%</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="No Recent Follow-up" subtitle="Overdue without activity" />
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {noRecentFollowUp.length === 0 ? (
              <p className="p-4 text-[#94A3B8]">All overdue customers have follow-ups.</p>
            ) : noRecentFollowUp.map((r) => (
              <div key={r.summary.customer.id} className="px-4 py-2.5 flex items-center justify-between">
                <span className="font-medium text-[#0F172A] truncate">{r.summary.customer.business_name}</span>
                <span className="font-semibold text-[#D97706] tabular-nums">{formatINR(r.summary.overdueOutstanding)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function RecoveryDashboardPage() {
  return (
    <RecoveryGuard requiredPermission="view_recovery_dashboard">
      <RecoveryDashboardContent />
    </RecoveryGuard>
  );
}
