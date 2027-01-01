import { useMemo, useState } from 'react';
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
import { Download, TrendingUp, Users, Wallet, Clock, AlertTriangle } from 'lucide-react';
import { Button, Card, CardHeader, StatCard } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { computeAgeingBuckets } from '@/services/businessRules';
import { exportToExcel } from '@/services/documents';
import { formatINR, round2 } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';

const CHART_COLORS = ['#15803D', '#2563EB', '#D97706', '#0EA5E9', '#7C3AED', '#DC2626'];

export function AdvancedAnalyticsPage() {
  const [windowDays, setWindowDays] = useState<30 | 90 | 180>(90);
  const {
    session,
    plans,
    subscriptions,
    invoices,
    payments,
    orders,
    customers,
    products,
  } = useAppStore();

  const tenantId = session?.activeTenantId ?? '';
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const features = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);

  const cutoffStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - windowDays);
    return d.toISOString().slice(0, 10);
  }, [windowDays]);

  const tInvoices = useMemo(
    () =>
      invoices.filter(
        (i) => i.tenant_id === tenantId && i.status !== 'reversed' && i.invoice_date >= cutoffStr
      ),
    [invoices, tenantId, cutoffStr]
  );
  const tPayments = useMemo(
    () =>
      payments.filter(
        (p) => p.tenant_id === tenantId && p.status === 'posted' && p.payment_date >= cutoffStr
      ),
    [payments, tenantId, cutoffStr]
  );
  const tOrders = useMemo(
    () => orders.filter((o) => o.tenant_id === tenantId && o.order_date >= cutoffStr),
    [orders, tenantId, cutoffStr]
  );
  const tCustomers = useMemo(
    () => customers.filter((c) => c.tenant_id === tenantId),
    [customers, tenantId]
  );
  const tProducts = useMemo(
    () => products.filter((p) => p.tenant_id === tenantId),
    [products, tenantId]
  );

  const totalRevenue = useMemo(
    () => round2(tInvoices.reduce((s, i) => s + i.grand_total, 0)),
    [tInvoices]
  );
  const totalCollected = useMemo(
    () => round2(tPayments.reduce((s, p) => s + p.amount, 0)),
    [tPayments]
  );
  const totalOutstanding = useMemo(
    () => round2(tInvoices.reduce((s, i) => s + i.outstanding_amount, 0)),
    [tInvoices]
  );
  const collectionEfficiency =
    totalRevenue > 0 ? Math.min(100, Math.round((totalCollected / totalRevenue) * 100)) : 0;
  const avgOrderValue =
    tOrders.length > 0
      ? round2(tOrders.reduce((s, o) => s + o.total_amount, 0) / tOrders.length)
      : 0;
  const dsoDays =
    totalRevenue > 0 ? Math.round((totalOutstanding / totalRevenue) * windowDays) : 0;

  // Monthly sales vs collections trend
  const monthlyTrend = useMemo(() => {
    const map = new Map<string, { month: string; revenue: number; collections: number }>();
    tInvoices.forEach((i) => {
      const m = i.invoice_date.slice(0, 7);
      const cur = map.get(m) ?? { month: m, revenue: 0, collections: 0 };
      cur.revenue = round2(cur.revenue + i.grand_total);
      map.set(m, cur);
    });
    tPayments.forEach((p) => {
      const m = p.payment_date.slice(0, 7);
      const cur = map.get(m) ?? { month: m, revenue: 0, collections: 0 };
      cur.collections = round2(cur.collections + p.amount);
      map.set(m, cur);
    });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [tInvoices, tPayments]);

  // Customer concentration (top 8 by invoiced value)
  const customerRevenue = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; outstanding: number }>();
    tInvoices.forEach((inv) => {
      const custName =
        tCustomers.find((c) => c.id === inv.customer_id)?.business_name ?? 'Unknown';
      const cur = map.get(inv.customer_id) ?? { name: custName, revenue: 0, outstanding: 0 };
      cur.revenue = round2(cur.revenue + inv.grand_total);
      cur.outstanding = round2(cur.outstanding + inv.outstanding_amount);
      map.set(inv.customer_id, cur);
    });
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);
  }, [tInvoices, tCustomers]);

  // Category revenue breakdown
  const categoryBreakdown = useMemo(() => {
    const prodCatMap = new Map<string, string>();
    tProducts.forEach((p) => prodCatMap.set(p.id, p.category_name ?? 'General'));
    const map = new Map<string, number>();
    tInvoices.forEach((inv) => {
      inv.items.forEach((it) => {
        const cat = (it.product_id && prodCatMap.get(it.product_id)) || 'General';
        map.set(cat, round2((map.get(cat) ?? 0) + it.line_total));
      });
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [tInvoices, tProducts]);

  // Ageing chart
  const ageingChart = useMemo(() => {
    const b = computeAgeingBuckets(invoices.filter((i) => i.tenant_id === tenantId));
    return [
      { bucket: 'Not Due', amount: b.notDue + b.dueToday },
      { bucket: '1-30d', amount: b.days1to30 },
      { bucket: '31-60d', amount: b.days31to60 },
      { bucket: '61-90d', amount: b.days61to90 },
      { bucket: '90+d', amount: b.above90 },
    ];
  }, [invoices, tenantId]);

  if (!features.advancedAnalytics) {
    return (
      <PlanUpgradeGate
        featureName="Advanced Analytics"
        description="Unlock revenue velocity, DSO, collection efficiency, customer concentration, and category breakdowns on Growth & Business plans."
        currentPlanCode={activeSub?.plan_code}
        subscription={activeSub}
      />
    );
  }

  const handleExport = () => {
    exportToExcel({
      filename: `Advanced-Analytics-${windowDays}d`,
      sheetName: 'Customer Concentration',
      headers: ['Customer', 'Revenue (INR)', 'Outstanding (INR)', 'Share %'],
      rows: customerRevenue.map((c) => [
        c.name,
        c.revenue,
        c.outstanding,
        totalRevenue > 0 ? round2((c.revenue / totalRevenue) * 100) : 0,
      ]),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Advanced Analytics</h1>
          <p className="text-xs text-[#64748B]">
            Executive revenue intelligence, collection efficiency, DSO &amp; customer concentration
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-[#E2E8F0] rounded-lg p-0.5">
            {([30, 90, 180] as const).map((d) => (
              <button
                key={d}
                onClick={() => setWindowDays(d)}
                className={`px-3 py-1 text-xs font-medium rounded-md ${
                  windowDays === d ? 'bg-[#15803D] text-white' : 'text-[#64748B]'
                }`}
              >
                {d} Days
              </button>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" /> Export Excel
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label={`Revenue (${windowDays}d)`}
          value={formatINR(totalRevenue)}
          tone="success"
          icon={<TrendingUp className="w-4 h-4" />}
        />
        <StatCard
          label="Collection Efficiency"
          value={`${collectionEfficiency}%`}
          tone={collectionEfficiency >= 80 ? 'success' : 'warning'}
          icon={<Wallet className="w-4 h-4" />}
        />
        <StatCard
          label="Avg Order Value (AOV)"
          value={formatINR(avgOrderValue)}
          icon={<Users className="w-4 h-4" />}
        />
        <StatCard
          label="Days Sales Outstanding (DSO)"
          value={`${dsoDays} days`}
          tone={dsoDays <= 30 ? 'success' : dsoDays <= 45 ? 'warning' : 'danger'}
          icon={<Clock className="w-4 h-4" />}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader title="Revenue vs Collections (Monthly)" subtitle={`Last ${windowDays} days`} />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#15803D" strokeWidth={2.5} name="Revenue" />
                <Line type="monotone" dataKey="collections" stroke="#2563EB" strokeWidth={2.5} name="Collections" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Category Revenue Share" subtitle="Top product categories" />
          <div className="p-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {categoryBreakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Receivables Ageing Profile"
            subtitle="Open invoice exposure by overdue bucket"
          />
          <div className="p-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageingChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="amount" fill="#D97706" radius={[6, 6, 0, 0]} name="Outstanding" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader
            title="Top Customers Concentration"
            subtitle="Revenue share & open balance"
          />
          {/* Mobile Cards */}
          <div className="md:hidden p-3 space-y-2.5">
            {customerRevenue.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#64748B]">
                <AlertTriangle className="w-4 h-4 mx-auto mb-1 text-[#94A3B8]" />
                No invoice data in selected period.
              </div>
            ) : (
              customerRevenue.map((c) => (
                <MobileDataCard
                  key={c.name}
                  title={c.name}
                  amount={formatINR(c.revenue)}
                  amountLabel="Revenue"
                  fields={[
                    {
                      label: 'Share',
                      value: totalRevenue > 0 ? `${((c.revenue / totalRevenue) * 100).toFixed(1)}%` : '0%',
                    },
                    {
                      label: 'Outstanding',
                      value: <span className="text-[#D97706] font-semibold">{formatINR(c.outstanding)}</span>,
                    },
                  ]}
                />
              ))
            )}
          </div>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5 text-right">Revenue</th>
                  <th className="px-4 py-2.5 text-right">Share</th>
                  <th className="px-4 py-2.5 text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {customerRevenue.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[#64748B]">
                      <AlertTriangle className="w-4 h-4 mx-auto mb-1 text-[#94A3B8]" />
                      No invoice data in selected period.
                    </td>
                  </tr>
                ) : (
                  customerRevenue.map((c) => (
                    <tr key={c.name} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-2.5 font-medium text-[#0F172A]">{c.name}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(c.revenue)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">
                        {totalRevenue > 0 ? `${((c.revenue / totalRevenue) * 100).toFixed(1)}%` : '0%'}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[#D97706]">
                        {formatINR(c.outstanding)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

