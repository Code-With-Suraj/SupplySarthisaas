import { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import { Badge, Button, Card, Select } from '@/components/ui/primitives';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { RecoveryGuard } from '@/features/recovery/components/RecoveryGuard';
import {
  exportRecoveryReportExcel,
  exportRecoveryReportPDF,
  RecoveryReportExportPayload,
} from '@/features/recovery/recoveryExports';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

type ReportKey =
  | 'customer_outstanding'
  | 'invoice_ageing'
  | 'daily_collection'
  | 'expected_collection'
  | 'payment_commitment'
  | 'broken_promise'
  | 'followup_history'
  | 'staff_performance'
  | 'payment_behavior'
  | 'credit_utilization'
  | 'reminder_delivery'
  | 'disputed_outstanding';

const REPORT_LIST: Array<{ key: ReportKey; label: string }> = [
  { key: 'customer_outstanding', label: '1. Customer Outstanding Report' },
  { key: 'invoice_ageing', label: '2. Invoice-wise Ageing Report' },
  { key: 'daily_collection', label: '3. Daily Collection Report' },
  { key: 'expected_collection', label: '4. Expected Collection Report' },
  { key: 'payment_commitment', label: '5. Payment Commitment Report' },
  { key: 'broken_promise', label: '6. Broken Promise Report' },
  { key: 'followup_history', label: '7. Follow-up History Report' },
  { key: 'staff_performance', label: '8. Collection Executive Performance' },
  { key: 'payment_behavior', label: '9. Customer Payment Behavior' },
  { key: 'credit_utilization', label: '10. Credit Limit Utilization' },
  { key: 'reminder_delivery', label: '11. Reminder Delivery Report' },
  { key: 'disputed_outstanding', label: '12. Disputed Outstanding Report' },
];

function RecoveryReportsContent() {
  const {
    tenant,
    customerRows,
    reconciledCommitments,
    followUps,
    reminderLogs,
    payments,
    access,
    hasPermission,
    today,
  } = useRecoveryData();
  const [selectedReport, setSelectedReport] = useState<ReportKey>('customer_outstanding');

  const canExport = access.recoveryReportExports.allowed && hasPermission('export_recovery_reports');

  const reportData = useMemo<{ columns: string[]; rows: Array<Array<string | number>>; totalsRow?: Array<string | number> }>(() => {
    switch (selectedReport) {
      case 'customer_outstanding': {
        const rows = customerRows
          .filter((r) => r.summary.netOutstanding > 0)
          .map((r) => [
            r.summary.customer.business_name,
            r.summary.unpaidInvoiceBalance,
            r.summary.customerAdvances,
            r.summary.netOutstanding,
            r.summary.overdueOutstanding,
            r.summary.disputedOutstanding,
          ]);
        return {
          columns: ['Customer', 'Unpaid Inv', 'Advances', 'Net Outstanding', 'Overdue', 'Disputed'],
          rows,
          totalsRow: [
            'Total',
            rows.reduce((s, r) => s + Number(r[1]), 0),
            rows.reduce((s, r) => s + Number(r[2]), 0),
            rows.reduce((s, r) => s + Number(r[3]), 0),
            rows.reduce((s, r) => s + Number(r[4]), 0),
            rows.reduce((s, r) => s + Number(r[5]), 0),
          ],
        };
      }
      case 'invoice_ageing': {
        const rows: Array<Array<string | number>> = [];
        customerRows.forEach((r) =>
          r.summary.invoiceRows.forEach((ir) => {
            rows.push([
              r.summary.customer.business_name,
              ir.invoice.invoice_number,
              formatDateIN(ir.dueDate),
              ir.daysOverdue > 0 ? `${ir.daysOverdue}d overdue` : 'Not due',
              ir.bucketKey,
              ir.effectiveOutstanding,
            ]);
          })
        );
        return {
          columns: ['Customer', 'Invoice #', 'Due Date', 'Status', 'Bucket', 'Outstanding'],
          rows,
          totalsRow: ['Total', '', '', '', '', rows.reduce((s, r) => s + Number(r[5]), 0)],
        };
      }
      case 'daily_collection': {
        const rows = payments
          .filter((p) => p.status === 'posted')
          .map((p) => {
            const c = customerRows.find((r) => r.summary.customer.id === p.customer_id);
            return [formatDateIN(p.payment_date), p.receipt_number, c?.summary.customer.business_name ?? '—', p.payment_mode.toUpperCase(), p.amount];
          });
        return {
          columns: ['Date', 'Receipt #', 'Customer', 'Mode', 'Amount'],
          rows,
          totalsRow: ['Total', '', '', '', rows.reduce((s, r) => s + Number(r[4]), 0)],
        };
      }
      case 'expected_collection':
      case 'payment_commitment': {
        const rows = reconciledCommitments.map((c) => {
          const cust = customerRows.find((r) => r.summary.customer.id === c.customer_id);
          return [cust?.summary.customer.business_name ?? '—', formatDateIN(c.promised_date), c.promised_amount, c.received_amount, c.remaining_amount, c.status];
        });
        return {
          columns: ['Customer', 'Promised Date', 'Promised', 'Received', 'Remaining', 'Status'],
          rows,
          totalsRow: [
            'Total',
            '',
            rows.reduce((s, r) => s + Number(r[2]), 0),
            rows.reduce((s, r) => s + Number(r[3]), 0),
            rows.reduce((s, r) => s + Number(r[4]), 0),
            '',
          ],
        };
      }
      case 'broken_promise': {
        const rows = reconciledCommitments
          .filter((c) => c.status === 'broken')
          .map((c) => {
            const cust = customerRows.find((r) => r.summary.customer.id === c.customer_id);
            return [cust?.summary.customer.business_name ?? '—', formatDateIN(c.promised_date), c.promised_amount, c.received_amount, c.remaining_amount];
          });
        return {
          columns: ['Customer', 'Promised Date', 'Promised', 'Received', 'Shortfall'],
          rows,
          totalsRow: ['Total', '', rows.reduce((s, r) => s + Number(r[2]), 0), rows.reduce((s, r) => s + Number(r[3]), 0), rows.reduce((s, r) => s + Number(r[4]), 0)],
        };
      }
      case 'followup_history': {
        const rows = followUps.map((f) => {
          const cust = customerRows.find((r) => r.summary.customer.id === f.customer_id);
          return [formatDateIN(f.followup_date), cust?.summary.customer.business_name ?? '—', f.contact_method, f.customer_response.replace(/_/g, ' '), f.remarks];
        });
        return { columns: ['Date', 'Customer', 'Method', 'Response', 'Remarks'], rows };
      }
      case 'staff_performance': {
        const map = new Map<string, { fu: number; cm: number; col: number }>();
        followUps.forEach((f) => {
          const k = f.assigned_staff_name || f.created_by;
          const v = map.get(k) ?? { fu: 0, cm: 0, col: 0 };
          v.fu += 1;
          map.set(k, v);
        });
        reconciledCommitments.forEach((c) => {
          const k = c.assigned_executive_name || c.created_by;
          const v = map.get(k) ?? { fu: 0, cm: 0, col: 0 };
          v.cm += 1;
          v.col += c.received_amount;
          map.set(k, v);
        });
        return {
          columns: ['Executive', 'Follow-ups', 'Commitments', 'Collected vs Promise'],
          rows: Array.from(map.entries()).map(([k, v]) => [k, v.fu, v.cm, v.col]),
        };
      }
      case 'payment_behavior': {
        return {
          columns: ['Customer', 'Overdue Days', 'Broken Promises', 'Priority Score', 'Level'],
          rows: customerRows.map((r) => [
            r.summary.customer.business_name,
            r.summary.oldestDueDays,
            r.brokenPromiseCount,
            r.priority.score,
            r.priority.level,
          ]),
        };
      }
      case 'credit_utilization': {
        return {
          columns: ['Customer', 'Credit Limit', 'Net Outstanding', 'Utilization %'],
          rows: customerRows
            .filter((r) => r.summary.customer.credit_limit_enabled)
            .map((r) => [
              r.summary.customer.business_name,
              r.summary.customer.credit_limit,
              r.summary.netOutstanding,
              `${r.summary.creditUtilizationPct.toFixed(1)}%`,
            ]),
        };
      }
      case 'reminder_delivery': {
        return {
          columns: ['Date', 'Customer', 'Channel', 'Status', 'Provider Ref'],
          rows: reminderLogs.map((r) => [
            formatDateIN(r.reminder_date),
            r.customer_name,
            r.channel,
            r.status,
            r.provider_reference || r.failure_reason || '—',
          ]),
        };
      }
      case 'disputed_outstanding': {
        const rows = customerRows
          .filter((r) => r.summary.disputedOutstanding > 0)
          .map((r) => [r.summary.customer.business_name, r.summary.unpaidInvoiceBalance, r.summary.disputedOutstanding]);
        return {
          columns: ['Customer', 'Unpaid Invoice Total', 'Disputed Amount'],
          rows,
          totalsRow: ['Total', rows.reduce((s, r) => s + Number(r[1]), 0), rows.reduce((s, r) => s + Number(r[2]), 0)],
        };
      }
    }
  }, [selectedReport, customerRows, payments, reconciledCommitments, followUps, reminderLogs]);

  const activeTitle = REPORT_LIST.find((r) => r.key === selectedReport)?.label ?? 'Recovery Report';

  const makePayload = (): RecoveryReportExportPayload => ({
    title: activeTitle,
    periodLabel: `As of ${formatDateIN(today)}`,
    tenant,
    columns: reportData.columns,
    rows: reportData.rows,
    totalsRow: reportData.totalsRow,
    filename: `supplysarthi-${selectedReport}-${today}`,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Recovery Reports &amp; Exports</h1>
          <p className="text-xs text-[#64748B]">
            12 analytical receivables reports with print-safe PDF &amp; Excel exports
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!canExport}
            onClick={() => {
              exportRecoveryReportPDF(makePayload());
              toast.success('PDF exported');
            }}
          >
            <FileDown className="w-3.5 h-3.5" /> Export PDF
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!canExport}
            onClick={() => {
              void exportRecoveryReportExcel(makePayload());
              toast.success('Excel exported');
            }}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
          </Button>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5" /> Print
          </Button>
        </div>
      </div>

      {!canExport && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Report exports require the <strong>Recovery Report Exports</strong> feature entitlement and the{' '}
          <strong>export_recovery_reports</strong> permission.
        </div>
      )}

      <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <Select
          value={selectedReport}
          onChange={(e) => setSelectedReport(e.target.value as ReportKey)}
          className="w-full sm:w-80 h-9 text-xs"
        >
          {REPORT_LIST.map((r) => (
            <option key={r.key} value={r.key}>{r.label}</option>
          ))}
        </Select>
        <Badge variant="neutral">{reportData.rows.length} row(s)</Badge>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                {reportData.columns.map((c) => (
                  <th key={c} className="px-4 py-3 font-semibold whitespace-nowrap">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportData.columns.length} className="px-4 py-10 text-center text-[#64748B]">
                    No data available for this report yet.
                  </td>
                </tr>
              ) : reportData.rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#F8FAFC]">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                      {typeof cell === 'number' && !['Overdue Days', 'Broken Promises', 'Priority Score', 'Follow-ups', 'Commitments'].includes(reportData.columns[ci])
                        ? formatINR(cell)
                        : String(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {reportData.totalsRow && reportData.rows.length > 0 && (
              <tfoot className="bg-[#F1F5F9] font-bold border-t border-[#CBD5E1]">
                <tr>
                  {reportData.totalsRow.map((cell, ci) => (
                    <td key={ci} className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                      {typeof cell === 'number' ? formatINR(cell) : String(cell)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>
    </div>
  );
}

export function RecoveryReportsPage() {
  return (
    <RecoveryGuard requiredPermission="view_recovery_dashboard">
      <RecoveryReportsContent />
    </RecoveryGuard>
  );
}
