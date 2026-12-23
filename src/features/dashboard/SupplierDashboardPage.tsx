import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  IndianRupee,
  MessageSquareWarning,
  Plus,
  Receipt,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardHeader, StatCard, Badge, Button } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { computeAgeingBuckets } from '@/services/businessRules';
import { fetchDashboardSummaryRPC } from '@/services/dashboardService';
import { formatDateIN, formatINR } from '@/utils/formatters';

export function SupplierDashboardPage() {
  const [range, setRange] = useState<'today' | '7d' | '30d'>('30d');
  const { session, dataSource, orders, deliveries, invoices, payments, customers, issues, subscriptions } = useAppStore();
  const { access: recoveryAccess, kpis: recoveryKpis, hasPermission } = useRecoveryData();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const days = range === 'today' ? 1 : range === '7d' ? 7 : 30;

  // SQL aggregation RPC (avoids processing raw transaction arrays when connected to Supabase)
  const { data: sqlSummary } = useQuery({
    queryKey: ['dashboard-summary', tenantId, days],
    queryFn: () => fetchDashboardSummaryRPC(tenantId, days),
    enabled: dataSource === 'supabase' && Boolean(tenantId),
    staleTime: 60 * 1000, // 1 minute fresh
  });

  const tOrders = useMemo(() => orders.filter((o) => o.tenant_id === tenantId), [orders, tenantId]);
  const tDeliveries = useMemo(() => deliveries.filter((d) => d.tenant_id === tenantId), [deliveries, tenantId]);
  const tInvoices = useMemo(() => invoices.filter((i) => i.tenant_id === tenantId), [invoices, tenantId]);
  const tPayments = useMemo(() => payments.filter((p) => p.tenant_id === tenantId && p.status === 'posted'), [payments, tenantId]);
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const tIssues = useMemo(() => issues.filter((i) => i.tenant_id === tenantId), [issues, tenantId]);
  const sub = subscriptions.find((s) => s.tenant_id === tenantId);

  const today = new Date().toISOString().slice(0, 10);
  const todaysOrders = sqlSummary ? sqlSummary.todaysOrders : tOrders.filter((o) => o.order_date === today).length;
  const pendingOrders = sqlSummary ? sqlSummary.pendingOrders : tOrders.filter((o) => o.status === 'pending').length;
  const acceptedOrders = sqlSummary ? sqlSummary.acceptedOrders : tOrders.filter((o) => o.status === 'accepted').length;
  const pendingDeliveries = sqlSummary
    ? sqlSummary.pendingDeliveries
    : tOrders.filter((o) => ['accepted', 'processing', 'partially_delivered'].includes(o.status)).length;
  const todaysDeliveredVal = sqlSummary
    ? sqlSummary.todaysDeliveredValue
    : tDeliveries
        .filter((d) => d.delivery_date === today)
        .reduce((s, d) => s + d.items.reduce((a, it) => a + it.delivered_qty * it.billing_rate, 0), 0);
  const todaysInvoiced = sqlSummary
    ? sqlSummary.todaysInvoiced
    : tInvoices.filter((i) => i.invoice_date === today).reduce((s, i) => s + i.grand_total, 0);
  const monthlyInvoiced = sqlSummary ? sqlSummary.monthlyInvoiced : tInvoices.reduce((s, i) => s + i.grand_total, 0);
  const totalOutstanding = sqlSummary
    ? sqlSummary.totalOutstanding
    : tInvoices.reduce((s, i) => s + i.outstanding_amount, 0);
  const ageing = computeAgeingBuckets(tInvoices);
  const overdueAmount = sqlSummary
    ? sqlSummary.overdueAmount
    : ageing.days1to30 + ageing.days31to60 + ageing.days61to90 + ageing.above90;
  const todaysCollections = sqlSummary
    ? sqlSummary.todaysCollections
    : tPayments.filter((p) => p.payment_date === today).reduce((s, p) => s + p.amount, 0);
  const openComplaints = sqlSummary
    ? sqlSummary.openComplaints
    : tIssues.filter((i) => ['open', 'under_review', 'information_required'].includes(i.status)).length;
  const activeCustomerCount = sqlSummary
    ? sqlSummary.activeCustomers
    : tCustomers.filter((c) => c.status === 'active').length;
  const totalCustomerCount = sqlSummary ? sqlSummary.totalCustomers : tCustomers.length;

  // Trend chart data (SQL aggregated when available, fallback for demo mode)
  const salesTrend = useMemo(() => {
    if (sqlSummary) return sqlSummary.salesTrend;
    const map = new Map<string, { date: string; sales: number; collections: number }>();
    tInvoices.forEach((inv) => {
      const cur = map.get(inv.invoice_date) ?? { date: inv.invoice_date, sales: 0, collections: 0 };
      cur.sales += inv.grand_total;
      map.set(inv.invoice_date, cur);
    });
    tPayments.forEach((p) => {
      const cur = map.get(p.payment_date) ?? { date: p.payment_date, sales: 0, collections: 0 };
      cur.collections += p.amount;
      map.set(p.payment_date, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(range === 'today' ? -1 : range === '7d' ? -7 : -14);
  }, [sqlSummary, tInvoices, tPayments, range]);

  const topProducts = useMemo(() => {
    if (sqlSummary) return sqlSummary.topProducts;
    const map = new Map<string, number>();
    tOrders.forEach((o) => o.items.forEach((it) => map.set(it.product_name_snapshot, (map.get(it.product_name_snapshot) ?? 0) + it.line_total)));
    return Array.from(map.entries())
      .map(([name, value]) => ({ name: name.slice(0, 14), value: Math.round(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [sqlSummary, tOrders]);

  const orderDist = sqlSummary
    ? sqlSummary.orderDist
    : [
        { name: 'Pending', value: pendingOrders, color: '#D97706' },
        { name: 'Accepted', value: acceptedOrders, color: '#2563EB' },
        { name: 'Delivered', value: tOrders.filter((o) => o.status === 'delivered').length, color: '#16A34A' },
        { name: 'Partial', value: tOrders.filter((o) => o.status === 'partially_delivered').length, color: '#0EA5E9' },
      ];

  const recentOrdersDisplay = sqlSummary
    ? sqlSummary.recentOrders
    : tOrders.slice(0, 6).map((o) => ({
        id: o.id,
        order_number: o.order_number,
        order_date: o.order_date,
        total_amount: o.total_amount,
        status: o.status,
        customer_name: tCustomers.find((x) => x.id === o.customer_id)?.business_name ?? null,
        item_count: o.items.length,
      }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Supplier Dashboard</h1>
          <p className="text-xs text-[#64748B]">Real-time distribution, billing, and collections overview</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-[#E2E8F0] rounded-lg p-0.5">
            {(['today', '7d', '30d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 text-xs font-medium rounded-md ${range === r ? 'bg-[#15803D] text-white' : 'text-[#64748B]'}`}
              >
                {r === 'today' ? 'Today' : r === '7d' ? '7 Days' : '30 Days'}
              </button>
            ))}
          </div>
          <Link to="/app/demand"><Button variant="outline" size="sm"><BarChart3 className="w-3.5 h-3.5" /> View Demand</Button></Link>
          <Link to="/app/invoices?new=1"><Button size="sm"><Plus className="w-3.5 h-3.5" /> Generate Invoice</Button></Link>
        </div>
      </div>

      {sub && sub.status === 'trial' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-xs">
          <div className="flex items-center gap-2 text-amber-900">
            <AlertTriangle className="w-4 h-4 text-[#D97706]" />
            <span>You are on the 14-day Free Trial (ends {formatDateIN(sub.trial_ends_at)}).</span>
          </div>
          <Link to="/app/subscription" className="font-semibold text-[#15803D] hover:underline">Upgrade Plan →</Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
        <StatCard label="Today's Orders" value={todaysOrders} icon={<ClipboardList className="w-4 h-4" />} />
        <StatCard label="Pending Orders" value={pendingOrders} tone="warning" icon={<Clock className="w-4 h-4" />} />
        <StatCard label="Accepted Orders" value={acceptedOrders} tone="info" icon={<CheckCircle2 className="w-4 h-4" />} />
        <StatCard label="Pending Deliveries" value={pendingDeliveries} tone="warning" icon={<Truck className="w-4 h-4" />} />
        <StatCard label="Today's Delivered" value={formatINR(todaysDeliveredVal)} icon={<Truck className="w-4 h-4" />} />
        <StatCard label="Today's Invoiced" value={formatINR(todaysInvoiced)} icon={<Receipt className="w-4 h-4" />} />
        <StatCard label="Monthly Invoiced" value={formatINR(monthlyInvoiced)} tone="success" icon={<IndianRupee className="w-4 h-4" />} />
        <StatCard label="Active Customers" value={`${activeCustomerCount} / ${totalCustomerCount}`} icon={<Users className="w-4 h-4" />} />
        <StatCard label="Total Outstanding" value={formatINR(totalOutstanding)} tone="warning" icon={<CreditCard className="w-4 h-4" />} />
        <StatCard label="Overdue Amount" value={formatINR(overdueAmount)} tone="danger" icon={<AlertTriangle className="w-4 h-4" />} />
        <StatCard label="Today's Collections" value={formatINR(todaysCollections)} tone="success" icon={<Wallet className="w-4 h-4" />} />
        <StatCard label="Open Complaints" value={openComplaints} tone={openComplaints > 0 ? 'danger' : 'default'} icon={<MessageSquareWarning className="w-4 h-4" />} />
      </div>

      {/* Quick Actions — Touch-friendly Grid on Mobile, Compact Strip on Desktop */}
      <Card className="p-3.5 sm:p-4">
        <div className="flex items-center justify-between mb-2.5 sm:hidden">
          <span className="text-xs font-semibold text-[#0F172A]">Quick Actions</span>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <span className="hidden sm:inline text-xs font-semibold text-[#64748B] mr-1">Quick Actions:</span>
          {[
            { to: '/app/orders?new=1', label: 'New Order', short: 'Order', icon: ClipboardList },
            { to: '/app/deliveries', label: 'Record Delivery', short: 'Deliver', icon: Truck },
            { to: '/app/invoices', label: 'Generate Invoice', short: 'Invoice', icon: Receipt },
            { to: '/app/payments', label: 'Record Payment', short: 'Payment', icon: Wallet },
            { to: '/app/customers?new=1', label: 'Add Customer', short: 'Customer', icon: Users },
            { to: '/app/products?new=1', label: 'Add Product', short: 'Product', icon: Plus },
            { to: '/app/pricing', label: 'Update Rates', short: 'Rates', icon: IndianRupee },
            { to: '/app/demand', label: 'Procurement Demand', short: 'Demand', icon: BarChart3 },
          ].map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.to}
                to={qa.to}
                className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-2.5 sm:py-1.5 rounded-xl sm:rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] sm:text-xs font-medium text-[#0F172A] hover:border-[#15803D] hover:text-[#15803D] touch-press text-center"
              >
                <Icon className="w-4 h-4 sm:hidden text-[#15803D]" />
                <span className="sm:hidden leading-tight">{qa.short}</span>
                <span className="hidden sm:inline">{qa.label}</span>
              </Link>
            );
          })}
        </div>
      </Card>

      {recoveryAccess.smartPaymentRecovery.allowed && hasPermission('view_recovery_dashboard') && (
        <Card className="p-4 border-emerald-200 bg-gradient-to-r from-emerald-50/60 via-white to-white">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">Smart Payment Recovery</h2>
              <p className="text-[11px] text-[#64748B]">Daily collection focus &amp; promise-to-pay snapshot</p>
            </div>
            <Link to="/app/recovery">
              <Button size="sm">
                View Recovery Dashboard <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">Total Overdue</span>
              <strong className="text-sm text-[#DC2626] tabular-nums">{formatINR(recoveryKpis.totalOverdue)}</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">Today&apos;s Follow-ups</span>
              <strong className="text-sm text-[#0F172A] tabular-nums">{recoveryKpis.todaysPendingFollowUps}</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">Expected Today</span>
              <strong className="text-sm text-[#059669] tabular-nums">{formatINR(recoveryKpis.todaysCommitmentsAmount)}</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">Broken Promises</span>
              <strong className="text-sm text-[#DC2626] tabular-nums">{recoveryKpis.brokenCommitmentsCount}</strong>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-[#E2E8F0]">
              <span className="text-[10px] text-[#64748B] block">Critical Customers</span>
              <strong className="text-sm text-[#D97706] tabular-nums">{recoveryKpis.criticalCustomersCount}</strong>
            </div>
          </div>
        </Card>
      )}

      {/* Charts */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Sales & Collection Trend" subtitle="Invoiced sales vs received payments" />
          <div className="p-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Area type="monotone" dataKey="sales" stroke="#15803D" fill="#22C55E" fillOpacity={0.18} name="Invoiced Sales" />
                <Area type="monotone" dataKey="collections" stroke="#2563EB" fill="#2563EB" fillOpacity={0.1} name="Collections" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Order Status Distribution" subtitle="Current pipeline" />
          <div className="p-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={orderDist} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {orderDist.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Top Selling Products" subtitle="By order value" />
          <div className="p-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="value" fill="#15803D" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent Orders"
            subtitle="Latest customer orders"
            action={<Link to="/app/orders" className="text-xs font-medium text-[#15803D] inline-flex items-center gap-1">View all <ArrowUpRight className="w-3.5 h-3.5" /></Link>}
          />
          <div className="divide-y divide-[#E2E8F0]">
            {recentOrdersDisplay.map((o) => {
              return (
                <div key={o.id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-[#0F172A]">{o.order_number} • {o.customer_name}</p>
                    <p className="text-[#64748B]">{formatDateIN(o.order_date)} • {o.item_count} items</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{formatINR(o.total_amount)}</p>
                    <Badge variant={o.status === 'delivered' ? 'success' : o.status === 'pending' ? 'warning' : 'info'}>
                      {o.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
