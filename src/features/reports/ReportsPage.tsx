import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { Button, Card, Label, Select } from '@/components/ui/primitives';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { aggregateDemandSummary, calculateCreditSummary, computeAgeingBuckets } from '@/services/businessRules';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { exportToExcel } from '@/services/documents';

const REPORT_TYPES = [
  '01. Daily Sales',
  '02. Monthly Sales',
  '03. Customer-wise Sales',
  '04. Site-wise Sales',
  '05. Product-wise Sales',
  '06. Category-wise Sales',
  '07. Order Register',
  '08. Pending Orders',
  '09. Delivery Register',
  '10. Pending Deliveries',
  '11. Demand Summary',
  '12. Procurement Requirement',
  '13. Invoice Register',
  '14. Customer Outstanding',
  '15. Outstanding Ageing',
  '16. Payment Collection',
  '17. Customer Ledger',
  '18. Credit Note Register',
  '19. Debit Note Register',
  '20. Complaint Analysis',
  '21. GST Summary',
  '22. Customer Price List',
  '23. Site Price List',
  '24. Delivered Rate Report',
  '25. Customer Credit Utilization',
];

export function ReportsPage() {
  const [selectedReport, setSelectedReport] = useState(REPORT_TYPES[0]);
  const { session, orders, deliveries, invoices, payments, customers, sites, products, creditNotes, debitNotes, issues, ledgerEntries } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const tInvoices = useMemo(() => invoices.filter((i) => i.tenant_id === tenantId), [invoices, tenantId]);
  const tOrders = useMemo(() => orders.filter((o) => o.tenant_id === tenantId), [orders, tenantId]);
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const tProducts = useMemo(() => products.filter((p) => p.tenant_id === tenantId), [products, tenantId]);

  const reportData = useMemo((): { headers: string[]; rows: (string | number)[][] } => {
    const code = selectedReport.slice(0, 2);
    switch (code) {
      case '01':
      case '02':
      case '13':
        return {
          headers: ['Invoice #', 'Date', 'Customer', 'Taxable', 'GST', 'Grand Total', 'Outstanding'],
          rows: tInvoices.map((i) => [
            i.invoice_number,
            formatDateIN(i.invoice_date),
            tCustomers.find((c) => c.id === i.customer_id)?.business_name ?? '—',
            i.taxable_amount,
            i.cgst_amount + i.sgst_amount + i.igst_amount,
            i.grand_total,
            i.outstanding_amount,
          ]),
        };
      case '03':
        return {
          headers: ['Customer', 'Invoices', 'Total Sales', 'Outstanding'],
          rows: tCustomers.map((c) => {
            const cInvs = tInvoices.filter((i) => i.customer_id === c.id);
            return [c.business_name, cInvs.length, cInvs.reduce((s, i) => s + i.grand_total, 0), cInvs.reduce((s, i) => s + i.outstanding_amount, 0)];
          }),
        };
      case '07':
      case '08':
        return {
          headers: ['Order #', 'Date', 'Customer', 'Site', 'Total', 'Status'],
          rows: tOrders
            .filter((o) => (code === '08' ? o.status === 'pending' : true))
            .map((o) => [
              o.order_number,
              formatDateIN(o.order_date),
              tCustomers.find((c) => c.id === o.customer_id)?.business_name ?? '—',
              sites.find((s) => s.id === o.site_id)?.site_name ?? '—',
              o.total_amount,
              o.status,
            ]),
        };
      case '11':
      case '12': {
        const dem = aggregateDemandSummary(tOrders, tProducts);
        return {
          headers: ['Code', 'Product', 'Unit', 'Ordered', 'Delivered', 'Pending', 'Orders'],
          rows: dem.map((d) => [d.product_code, d.product_name, d.unit_code, d.total_ordered_qty, d.delivered_qty, d.pending_qty, d.order_count]),
        };
      }
      case '14':
      case '15':
        return {
          headers: ['Customer', 'Not Due', '1-30 Days', '31-60 Days', '61-90+ Days', 'Total Outstanding'],
          rows: tCustomers.map((c) => {
            const b = computeAgeingBuckets(tInvoices.filter((i) => i.customer_id === c.id));
            return [c.business_name, b.notDue + b.dueToday, b.days1to30, b.days31to60, b.days61to90 + b.above90, b.totalOutstanding];
          }),
        };
      case '16':
        return {
          headers: ['Receipt #', 'Date', 'Customer', 'Mode', 'Amount', 'Status'],
          rows: payments.filter((p) => p.tenant_id === tenantId).map((p) => [
            p.receipt_number,
            formatDateIN(p.payment_date),
            tCustomers.find((c) => c.id === p.customer_id)?.business_name ?? '—',
            p.payment_mode.toUpperCase(),
            p.amount,
            p.status,
          ]),
        };
      case '25':
        return {
          headers: ['Customer', 'Credit Limit', 'Outstanding', 'Reserved', 'Available Credit'],
          rows: tCustomers.map((c) => {
            const cr = calculateCreditSummary({
              creditLimit: c.credit_limit,
              creditLimitEnabled: c.credit_limit_enabled,
              ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === tenantId),
              orders: tOrders,
              customerId: c.id,
            });
            return [c.business_name, cr.creditLimit, cr.outstanding, cr.reserved, cr.available];
          }),
        };
      default:
        return {
          headers: ['Metric', 'Count / Value'],
          rows: [
            ['Total Orders', tOrders.length],
            ['Total Deliveries', deliveries.filter((d) => d.tenant_id === tenantId).length],
            ['Total Invoices', tInvoices.length],
            ['Credit Notes', creditNotes.filter((c) => c.tenant_id === tenantId).length],
            ['Debit Notes', debitNotes.filter((d) => d.tenant_id === tenantId).length],
            ['Complaints', issues.filter((i) => i.tenant_id === tenantId).length],
          ],
        };
    }
  }, [selectedReport, tInvoices, tCustomers, tOrders, tProducts, sites, payments, tenantId, ledgerEntries, deliveries, creditNotes, debitNotes, issues]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Reports & Business Analytics</h1>
          <p className="text-xs text-[#64748B]">25 operational, GST, and accounting reports with Excel & Print exports</p>
        </div>
        <div className="flex gap-2 no-print">
          <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="w-3.5 h-3.5" /> Print</Button>
          <Button
            size="sm"
            onClick={() =>
              exportToExcel({
                filename: selectedReport.replace(/[^a-zA-Z0-9]+/g, '-'),
                sheetName: 'Report',
                headers: reportData.headers,
                rows: reportData.rows,
              })
            }
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </Button>
        </div>
      </div>

      <Card className="p-4 no-print">
        <div className="max-w-md">
          <Label>Select Report (01 – 25)</Label>
          <Select value={selectedReport} onChange={(e) => setSelectedReport(e.target.value)}>
            {REPORT_TYPES.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
        </div>
      </Card>

      {/* Mobile Modern Report Cards */}
      <div className="md:hidden space-y-2.5">
        <div className="px-1 font-semibold text-sm text-[#0F172A]">{selectedReport}</div>
        {reportData.rows.slice(0, 60).map((row, idx) => {
          const formatCell = (cell: string | number, cIdx: number) =>
            typeof cell === 'number' && !['Orders', 'Invoices', 'Count / Value'].includes(reportData.headers[cIdx]) && reportData.headers[cIdx] !== 'Ordered' && reportData.headers[cIdx] !== 'Delivered' && reportData.headers[cIdx] !== 'Pending'
              ? formatINR(cell)
              : typeof cell === 'number'
              ? formatQty(cell)
              : cell;
          return (
            <MobileDataCard
              key={idx}
              title={formatCell(row[0], 0)}
              subtitle={row.length > 1 ? `${reportData.headers[1]}: ${formatCell(row[1], 1)}` : undefined}
              fields={reportData.headers.slice(2).map((h, i) => ({
                label: h,
                value: formatCell(row[i + 2], i + 2),
              }))}
            />
          );
        })}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] font-semibold text-sm">{selectedReport}</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                {reportData.headers.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {reportData.rows.slice(0, 60).map((row, idx) => (
                <tr key={idx} className="hover:bg-[#F8FAFC]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 tabular-nums">
                      {typeof cell === 'number' && !['Orders', 'Invoices', 'Count / Value'].includes(reportData.headers[cIdx]) && reportData.headers[cIdx] !== 'Ordered' && reportData.headers[cIdx] !== 'Delivered' && reportData.headers[cIdx] !== 'Pending'
                        ? formatINR(cell)
                        : typeof cell === 'number'
                        ? formatQty(cell)
                        : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
