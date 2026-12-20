import { useMemo, useState } from 'react';
import { Download, Printer, Share2 } from 'lucide-react';
import { Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { aggregateDemandSummary } from '@/services/businessRules';
import { formatDateIN, formatQty } from '@/utils/formatters';
import { exportToExcel } from '@/services/documents';

export function DemandPage() {
  const { session, orders, products, tenants } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId);

  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [bwPrint, setBwPrint] = useState(true);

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

  const summary = useMemo(() => {
    const activeOrdersCount = filteredOrders.filter((o) => !['cancelled', 'rejected', 'draft'].includes(o.status)).length;
    const totalOrdered = demandRows.reduce((s, r) => s + r.total_ordered_qty, 0);
    const totalDelivered = demandRows.reduce((s, r) => s + r.delivered_qty, 0);
    const totalPending = demandRows.reduce((s, r) => s + r.pending_qty, 0);
    return {
      skuCount: demandRows.length,
      activeOrdersCount,
      totalOrdered,
      totalDelivered,
      totalPending,
    };
  }, [demandRows, filteredOrders]);

  const statusLabel =
    statusFilter === 'all'
      ? 'All Active Orders'
      : statusFilter.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const printedOn = `${formatDateIN(new Date().toISOString().slice(0, 10))} ${new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  })}`;

  const waText = demandRows
    .slice(0, 15)
    .map((r) => `${r.product_name}: ${formatQty(r.pending_qty)} ${r.unit_code}`)
    .join('\n');

  const handlePrint = (useBw: boolean) => {
    setBwPrint(useBw);
    setTimeout(() => {
      window.print();
    }, 40);
  };

  return (
    <div className={`space-y-5 ${bwPrint ? 'print-bw' : ''}`}>
      {/* Screen Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Demand Planning &amp; Procurement</h1>
          <p className="text-xs text-[#64748B]">
            Consolidated procurement quantities (excludes cancelled &amp; rejected orders)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334155] px-2.5 py-1.5 rounded-md border border-[#E2E8F0] bg-white cursor-pointer select-none">
            <input
              type="checkbox"
              checked={bwPrint}
              onChange={(e) => setBwPrint(e.target.checked)}
              className="accent-[#0F172A]"
            />
            B&amp;W Print
          </label>
          <Button variant="outline" size="sm" onClick={() => handlePrint(bwPrint)}>
            <Printer className="w-3.5 h-3.5" /> {bwPrint ? 'Print Sheet (B&W)' : 'Print Sheet'}
          </Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Procurement Sheet:\n${waText}`)}`}
            target="_blank"
            rel="noreferrer"
          >
            <Button variant="outline" size="sm">
              <Share2 className="w-3.5 h-3.5" /> WhatsApp
            </Button>
          </a>
          <Button
            size="sm"
            onClick={() =>
              exportToExcel({
                filename: 'Procurement-Demand-Summary',
                sheetName: 'Demand',
                headers: [
                  'Code',
                  'Product',
                  'Unit',
                  'Total Ordered',
                  'Accepted',
                  'Delivered',
                  'Pending Procurement',
                  'Customers',
                  'Orders',
                ],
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

      {/* Screen Filters */}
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
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setDateFilter('');
              setStatusFilter('all');
            }}
          >
            Reset Filters
          </Button>
        </div>
      </Card>

      {/* Screen KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 no-print">
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-[#64748B]">Total SKUs</p>
          <p className="text-lg font-bold text-[#0F172A] tabular-nums">{summary.skuCount}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-[#64748B]">Active Orders</p>
          <p className="text-lg font-bold text-[#0F172A] tabular-nums">{summary.activeOrdersCount}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-[#64748B]">Total Ordered Qty</p>
          <p className="text-lg font-bold text-[#0F172A] tabular-nums">{formatQty(summary.totalOrdered)}</p>
        </Card>
        <Card className="p-3.5 border-[#BBF7D0] bg-[#F0FDF4]/60">
          <p className="text-[11px] font-medium text-[#14532D]">Pending to Procure</p>
          <p className="text-lg font-bold text-[#15803D] tabular-nums">{formatQty(summary.totalPending)}</p>
        </Card>
      </div>

      {/* Mobile Procurement Cards (Screen Only) */}
      <div className="md:hidden space-y-3 no-print">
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

      {/* Desktop Table (Screen Only) */}
      <Card className="hidden md:block overflow-hidden no-print">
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
              {demandRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-[#64748B]">
                    No active demand rows for the selected filters.
                  </td>
                </tr>
              ) : (
                demandRows.map((r) => (
                  <tr key={r.product_id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono">{r.product_code}</td>
                    <td className="px-4 py-3 font-semibold text-[#0F172A]">{r.product_name}</td>
                    <td className="px-4 py-3">{r.unit_code}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatQty(r.total_ordered_qty)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatQty(r.accepted_qty)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#64748B]">{formatQty(r.delivered_qty)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold text-[#15803D]">
                      {formatQty(r.pending_qty)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.customer_count} cust / {r.order_count} ord
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modern, Professional A4 Print Sheet (Black & White Ready) */}
      <div className="print-only text-[#0F172A] space-y-4">
        {/* Sheet Header */}
        <div
          className={`flex items-start justify-between gap-4 pb-3 border-b-2 ${
            bwPrint ? 'border-black' : 'border-[#15803D]'
          }`}
        >
          <div className="space-y-0.5">
            <h2 className="text-lg font-extrabold tracking-tight uppercase text-black">
              {tenant?.name ?? 'SupplySarthi Supplier'}
            </h2>
            <p className="text-[10px] text-[#334155]">
              {[tenant?.address, tenant?.city, tenant?.state, tenant?.pin_code].filter(Boolean).join(', ')}
            </p>
            <p className="text-[10px] text-[#334155]">
              {tenant?.mobile ? `Ph: ${tenant.mobile}` : ''}
              {tenant?.mobile && tenant?.gstin ? '  |  ' : ''}
              {tenant?.gstin ? `GSTIN: ${tenant.gstin}` : ''}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div
              className={`inline-block px-3 py-1 border text-xs font-extrabold uppercase tracking-wider ${
                bwPrint
                  ? 'border-black text-black bg-white'
                  : 'border-[#15803D] text-[#14532D] bg-[#F0FDF4]'
              }`}
            >
              Demand &amp; Procurement Sheet
            </div>
            <p className="text-[10px] text-[#475569] mt-1">Printed: {printedOn}</p>
          </div>
        </div>

        {/* Filter Metadata & KPI Strip */}
        <div
          className={`grid grid-cols-5 border text-[10px] print-avoid-break ${
            bwPrint ? 'border-black' : 'border-[#CBD5E1]'
          }`}
        >
          <div className={`p-2 border-r bw-surface ${bwPrint ? 'border-black' : 'border-[#CBD5E1] bg-[#F8FAFC]'}`}>
            <span className="block uppercase text-[8px] font-semibold tracking-wider text-[#64748B]">
              Delivery Date
            </span>
            <span className="font-bold text-black">{dateFilter ? formatDateIN(dateFilter) : 'All Active'}</span>
          </div>
          <div className={`p-2 border-r bw-surface ${bwPrint ? 'border-black' : 'border-[#CBD5E1] bg-[#F8FAFC]'}`}>
            <span className="block uppercase text-[8px] font-semibold tracking-wider text-[#64748B]">
              Order Scope
            </span>
            <span className="font-bold text-black">{statusLabel}</span>
          </div>
          <div className={`p-2 border-r ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
            <span className="block uppercase text-[8px] font-semibold tracking-wider text-[#64748B]">
              Total SKUs
            </span>
            <span className="font-bold text-black tabular-nums">{summary.skuCount}</span>
          </div>
          <div className={`p-2 border-r ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
            <span className="block uppercase text-[8px] font-semibold tracking-wider text-[#64748B]">
              Active Orders
            </span>
            <span className="font-bold text-black tabular-nums">{summary.activeOrdersCount}</span>
          </div>
          <div className={`p-2 bw-surface ${bwPrint ? 'border-black' : 'bg-[#F0FDF4]'}`}>
            <span className="block uppercase text-[8px] font-semibold tracking-wider text-[#64748B]">
              To Procure (Total)
            </span>
            <span className="font-extrabold text-black tabular-nums">{formatQty(summary.totalPending)}</span>
          </div>
        </div>

        {/* Crisp Procurement Table with Physical Tick Checkboxes & Write-in Columns */}
        <table
          className={`w-full border-collapse text-[10px] print-repeat-header ${
            bwPrint ? 'border border-black' : 'border border-[#CBD5E1]'
          }`}
        >
          <thead>
            <tr className={`bw-surface ${bwPrint ? 'bg-white border-b-2 border-black' : 'bg-[#F1F5F9] border-b border-[#CBD5E1]'}`}>
              <th className={`px-1.5 py-2 text-center border font-bold w-6 ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                ✓
              </th>
              <th className={`px-1.5 py-2 text-center border font-bold w-6 ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                #
              </th>
              <th className={`px-2 py-2 text-left border font-bold ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Code
              </th>
              <th className={`px-2 py-2 text-left border font-bold ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Product Name
              </th>
              <th className={`px-1.5 py-2 text-center border font-bold ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Unit
              </th>
              <th className={`px-2 py-2 text-right border font-bold ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Ordered
              </th>
              <th className={`px-2 py-2 text-right border font-bold ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Delivered
              </th>
              <th className={`px-2 py-2 text-right border font-extrabold ${bwPrint ? 'border-black' : 'border-[#CBD5E1] bg-[#F0FDF4]'}`}>
                To Procure
              </th>
              <th className={`px-2 py-2 text-center border font-bold w-16 ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Bought Qty
              </th>
              <th className={`px-2 py-2 text-center border font-bold w-16 ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Rate (₹)
              </th>
              <th className={`px-1.5 py-2 text-center border font-bold ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Cust/Ord
              </th>
            </tr>
          </thead>
          <tbody>
            {demandRows.map((r, idx) => (
              <tr key={r.product_id} className={idx % 2 === 1 && !bwPrint ? 'bg-[#F8FAFC]' : ''}>
                <td className={`px-1.5 py-2 text-center border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                  <span className="inline-block w-3 h-3 border border-black" />
                </td>
                <td className={`px-1.5 py-2 text-center border tabular-nums ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                  {idx + 1}
                </td>
                <td className={`px-2 py-2 font-mono border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                  {r.product_code}
                </td>
                <td className={`px-2 py-2 font-semibold border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                  {r.product_name}
                </td>
                <td className={`px-1.5 py-2 text-center border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                  {r.unit_code}
                </td>
                <td className={`px-2 py-2 text-right tabular-nums border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                  {formatQty(r.total_ordered_qty)}
                </td>
                <td className={`px-2 py-2 text-right tabular-nums border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                  {formatQty(r.delivered_qty)}
                </td>
                <td
                  className={`px-2 py-2 text-right tabular-nums font-extrabold border ${
                    bwPrint ? 'border-black text-black' : 'border-[#CBD5E1] text-[#14532D] bg-[#F0FDF4]'
                  }`}
                >
                  {formatQty(r.pending_qty)}
                </td>
                <td className={`px-2 py-2 border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>&nbsp;</td>
                <td className={`px-2 py-2 border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>&nbsp;</td>
                <td className={`px-1.5 py-2 text-center tabular-nums border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                  {r.customer_count}/{r.order_count}
                </td>
              </tr>
            ))}
            <tr className={`font-bold bw-surface ${bwPrint ? 'border-t-2 border-black bg-white' : 'bg-[#F1F5F9]'}`}>
              <td colSpan={5} className={`px-2 py-2 text-right uppercase border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                Total ({summary.skuCount} Items)
              </td>
              <td className={`px-2 py-2 text-right tabular-nums border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                {formatQty(summary.totalOrdered)}
              </td>
              <td className={`px-2 py-2 text-right tabular-nums border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                {formatQty(summary.totalDelivered)}
              </td>
              <td className={`px-2 py-2 text-right tabular-nums font-extrabold border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
                {formatQty(summary.totalPending)}
              </td>
              <td colSpan={3} className={`px-2 py-2 border ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>&nbsp;</td>
            </tr>
          </tbody>
        </table>

        {/* Notes & Signature Footer */}
        <div className="pt-2 space-y-6 print-avoid-break">
          <div className={`border p-2.5 text-[10px] min-h-[42px] ${bwPrint ? 'border-black' : 'border-[#CBD5E1]'}`}>
            <span className="font-bold uppercase text-[8px] tracking-wider">Procurement / Mandi Remarks:</span>
          </div>
          <div className="grid grid-cols-3 gap-8 text-[10px] pt-4 text-center">
            <div className={`border-t pt-1 ${bwPrint ? 'border-black' : 'border-[#64748B]'}`}>
              Prepared By
            </div>
            <div className={`border-t pt-1 ${bwPrint ? 'border-black' : 'border-[#64748B]'}`}>
              Procurement Officer
            </div>
            <div className={`border-t pt-1 ${bwPrint ? 'border-black' : 'border-[#64748B]'}`}>
              Verified &amp; Approved By
            </div>
          </div>
          <p className="text-[8px] text-center text-[#64748B]">
            Generated by SupplySarthi — Excludes cancelled, rejected &amp; draft orders.
          </p>
        </div>
      </div>
    </div>
  );
}
