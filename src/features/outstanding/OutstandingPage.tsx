import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Share2, ShieldCheck } from 'lucide-react';
import { Button, Card, StatCard } from '@/components/ui/primitives';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { computeAgeingBuckets } from '@/services/businessRules';
import { formatINR } from '@/utils/formatters';

export function OutstandingPage() {
  const { session, customers, invoices, tenants } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;

  const tInvoices = useMemo(() => invoices.filter((i) => i.tenant_id === tenantId), [invoices, tenantId]);
  const summary = useMemo(() => computeAgeingBuckets(tInvoices), [tInvoices]);

  const customerRows = useMemo(() => {
    return customers
      .filter((c) => c.tenant_id === tenantId)
      .map((c) => {
        const b = computeAgeingBuckets(tInvoices.filter((i) => i.customer_id === c.id));
        return { customer: c, ...b };
      })
      .filter((r) => r.totalOutstanding > 0)
      .sort((a, b) => b.totalOutstanding - a.totalOutstanding);
  }, [customers, tenantId, tInvoices]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Outstanding & Ageing Analysis</h1>
          <p className="text-xs text-[#64748B]">Invoice due-date ageing buckets & WhatsApp payment follow-ups</p>
        </div>
        <Link to="/app/recovery">
          <Button size="sm">
            <ShieldCheck className="w-3.5 h-3.5" /> Open Smart Recovery <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Not Due" value={formatINR(summary.notDue)} tone="success" />
        <StatCard label="Due Today" value={formatINR(summary.dueToday)} tone="info" />
        <StatCard label="1–30 Days" value={formatINR(summary.days1to30)} tone="warning" />
        <StatCard label="31–60 Days" value={formatINR(summary.days31to60)} tone="warning" />
        <StatCard label="61–90 Days" value={formatINR(summary.days61to90)} tone="danger" />
        <StatCard label="Above 90 Days" value={formatINR(summary.above90)} tone="danger" />
      </div>

      {/* Mobile Data Cards */}
      <div className="md:hidden space-y-3">
        {customerRows.map((r) => (
          <MobileDataCard
            key={r.customer.id}
            title={r.customer.business_name}
            amount={formatINR(r.totalOutstanding)}
            amountLabel="Total Due"
            fields={[
              { label: 'Not Due / Today', value: formatINR(r.notDue + r.dueToday) },
              { label: '1–30 Days', value: formatINR(r.days1to30) },
              { label: '31–60 Days', value: formatINR(r.days31to60) },
              {
                label: '61–90+ Days',
                value: <span className="text-[#DC2626] font-semibold">{formatINR(r.days61to90 + r.above90)}</span>,
              },
            ]}
            actions={
              <a
                className="w-full"
                href={`https://wa.me/${r.customer.mobile}?text=${encodeURIComponent(`Payment Reminder from ${tenant.name}: Total outstanding is ${formatINR(r.totalOutstanding)}. Please arrange payment at your earliest convenience.`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <Button size="sm" variant="outline" className="w-full h-10">
                  <Share2 className="w-3.5 h-3.5" /> Send WhatsApp Reminder
                </Button>
              </a>
            }
          />
        ))}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold text-right">Not Due</th>
                <th className="px-4 py-3 font-semibold text-right">1–30 Days</th>
                <th className="px-4 py-3 font-semibold text-right">31–60 Days</th>
                <th className="px-4 py-3 font-semibold text-right">61–90+ Days</th>
                <th className="px-4 py-3 font-semibold text-right">Total Outstanding</th>
                <th className="px-4 py-3 font-semibold text-right">Reminder</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {customerRows.map((r) => (
                <tr key={r.customer.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-medium">{r.customer.business_name}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.notDue + r.dueToday)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.days1to30)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.days31to60)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#DC2626]">{formatINR(r.days61to90 + r.above90)}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(r.totalOutstanding)}</td>
                  <td className="px-4 py-3 text-right">
                    <a
                      href={`https://wa.me/${r.customer.mobile}?text=${encodeURIComponent(`Payment Reminder from ${tenant.name}: Total outstanding is ${formatINR(r.totalOutstanding)}. Please arrange payment at your earliest convenience.`)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button size="sm" variant="outline"><Share2 className="w-3.5 h-3.5" /> Remind</Button>
                    </a>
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
