import { useMemo, useState } from 'react';
import { Download, Printer, Share2 } from 'lucide-react';
import { Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { aggregateDemandSummary } from '@/services/businessRules';
import { formatQty } from '@/utils/formatters';
import { exportToExcel } from '@/services/documents';

export function DemandPage() {
  const { session, orders, products } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => o.tenant_id === tenantId)
      .filter((o) => (dateFilter ? o.delivery_date === dateFilter : true))
      .filter((o) => (statusFilter === 'all' ? true : o.status === statusFilter));
  }, [orders, tenantId, dateFilter, statusFilter]);

  const demandRows = useMemo(
    () => aggregateDemandSummary(filteredOrders, products.filter((p) => p.tenant_id === tenantId)),
    [filteredOrders, products, tenantId]
  );

  const waText = demandRows
    .slice(0, 15)
    .map((r) => `${r.product_name}: ${formatQty(r.pending_qty)} ${r.unit_code}`)
    .join('\n');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Demand Planning & Procurement</h1>
          <p className="text-xs text-[#64748B]">Consolidated procurement quantities (excludes cancelled & rejected orders)</p>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" /> Print Sheet
          </Button>
          <a href={`https://wa.me/?text=${encodeURIComponent(`Procurement Sheet:\n${waText}`)}`} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm"><Share2 className="w-3.5 h-3.5" /> WhatsApp</Button>
          </a>
          <Button
            size="sm"
            onClick={() =>
              exportToExcel({
                filename: 'Procurement-Demand-Summary',
                sheetName: 'Demand',
                headers: ['Code', 'Product', 'Unit', 'Total Ordered', 'Accepted', 'Delivered', 'Pending Procurement', 'Customers', 'Orders'],
                rows: demandRows.map((r) => [
                  r.product_code,
                  r.product_name,
                  r.unit_code,
                  r.total_ordered_qty,
                  r.accepted_qty,
                  r.delivered_qty,
                  r.pending_qty,
                  r.customer_count,
                  r.order_count,
                ]),
              })
            }
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </Button>
        </div>
      </div>

      <Card className="p-4 grid sm:grid-cols-3 gap-3 no-print">
        <div>
          <Label>Delivery Date</Label>
          <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        </div>
        <div>
          <Label>Order Status</Label>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Active Orders</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="partially_delivered">Partially Delivered</option>
          </Select>
        </div>
        <div className="flex items-end">
          <Button variant="outline" size="sm" onClick={() => { setDateFilter(''); setStatusFilter('all'); }}>Reset Filters</Button>
        </div>
      </Card>

      {/* Mobile Procurement Cards */}
      <div className="md:hidden space-y-3">
        {demandRows.map((r) => (
          <MobileDataCard
            key={r.product_id}
            title={r.product_name}
            subtitle={`${r.product_code} • ${r.customer_count} cust / ${r.order_count} ord`}
            amount={`${formatQty(r.pending_qty)} ${r.unit_code}`}
            amountLabel="To Procure"
            fields={[
              { label: 'Total Ordered', value: `${formatQty(r.total_ordered_qty)} ${r.unit_code}` },
              { label: 'Accepted', value: `${formatQty(r.accepted_qty)} ${r.unit_code}` },
              { label: 'Delivered', value: `${formatQty(r.delivered_qty)} ${r.unit_code}` },
            ]}
          />
        ))}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Product Name</th>
                <th className="px-4 py-3 font-semibold">Unit</th>
                <th className="px-4 py-3 font-semibold text-right">Total Ordered</th>
                <th className="px-4 py-3 font-semibold text-right">Accepted</th>
                <th className="px-4 py-3 font-semibold text-right">Delivered</th>
                <th className="px-4 py-3 font-semibold text-right">Pending Procurement</th>
                <th className="px-4 py-3 font-semibold text-right">Customers / Orders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {demandRows.map((r) => (
                <tr key={r.product_id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-mono">{r.product_code}</td>
                  <td className="px-4 py-3 font-semibold text-[#0F172A]">{r.product_name}</td>
                  <td className="px-4 py-3">{r.unit_code}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatQty(r.total_ordered_qty)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatQty(r.accepted_qty)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#64748B]">{formatQty(r.delivered_qty)}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold text-[#15803D]">{formatQty(r.pending_qty)}</td>
                  <td className="px-4 py-3 text-right">{r.customer_count} cust / {r.order_count} ord</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
