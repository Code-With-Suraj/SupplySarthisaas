import { useMemo, useState } from 'react';
import { Download, FileDown, Share2 } from 'lucide-react';
import { Button, Card, Label, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { computeLedgerWithRunningBalance } from '@/services/businessRules';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { downloadLedgerStatementPDF, exportToExcel } from '@/services/documents';

export function LedgerPage() {
  const { session, customers, tenants, businessSettings, ledgerEntries } = useAppStore();
  const settings = businessSettings.find((b) => b.tenant_id === (session?.activeTenantId ?? 'ten-fresh-basket'));
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;

  const tCustomers = customers.filter((c) => c.tenant_id === tenantId);
  const [customerId, setCustomerId] = useState(tCustomers[0]?.id ?? '');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const customer = tCustomers.find((c) => c.id === customerId);

  const entries = useMemo(() => {
    const raw = ledgerEntries
      .filter((e) => e.tenant_id === tenantId && e.customer_id === customerId)
      .sort((a, b) => a.entry_date.localeCompare(b.entry_date) || a.created_at.localeCompare(b.created_at));
    return computeLedgerWithRunningBalance(raw);
  }, [ledgerEntries, tenantId, customerId]);
  const pagedEntries = useMemo(() => paginateSlice(entries, page, pageSize), [entries, page, pageSize]);

  const totalDebit = entries.reduce((s, e) => s + e.debit, 0);
  const totalCredit = entries.reduce((s, e) => s + e.credit, 0);
  const closing = entries.length ? entries[entries.length - 1].running_balance : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Customer Receivables Ledger</h1>
          <p className="text-xs text-[#64748B]">Immutable append-only ledger • Closing = Opening + Debit - Credit</p>
        </div>
        {customer && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => downloadLedgerStatementPDF({ entries, tenant, customer, settings })}>
              <FileDown className="w-3.5 h-3.5" /> Statement PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportToExcel({
                  filename: `Ledger-${customer.customer_code}`,
                  sheetName: 'Ledger',
                  headers: ['Date', 'Doc No', 'Particulars', 'Debit', 'Credit', 'Balance'],
                  rows: entries.map((e) => [e.entry_date, e.doc_number, e.particulars, e.debit, e.credit, e.running_balance]),
                })
              }
            >
              <Download className="w-3.5 h-3.5" /> Excel
            </Button>
            <a
              href={`https://wa.me/${customer.mobile}?text=${encodeURIComponent(`Dear ${customer.business_name}, your current ledger closing balance with ${tenant.name} is ${formatINR(closing)}.`)}`}
              target="_blank"
              rel="noreferrer"
            >
              <Button size="sm"><Share2 className="w-3.5 h-3.5" /> WhatsApp Balance</Button>
            </a>
          </div>
        )}
      </div>

      <Card className="p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="w-full sm:w-72">
          <Label>Select Customer</Label>
          <Select value={customerId} onChange={(e) => { setCustomerId(e.target.value); setPage(1); }}>
            {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name} ({c.customer_code})</option>)}
          </Select>
        </div>
        <div className="flex flex-wrap gap-6 text-xs">
          <div><span className="text-[#64748B] block">Total Debit</span><span className="font-bold text-sm tabular-nums">{formatINR(totalDebit)}</span></div>
          <div><span className="text-[#64748B] block">Total Credit</span><span className="font-bold text-sm tabular-nums text-[#16A34A]">{formatINR(totalCredit)}</span></div>
          <div><span className="text-[#64748B] block">Closing Balance</span><span className="font-bold text-sm tabular-nums text-[#15803D]">{formatINR(closing)}</span></div>
        </div>
      </Card>

      {/* Mobile Ledger Timeline Cards */}
      <div className="md:hidden space-y-2.5">
        {pagedEntries.map((e) => (
          <MobileDataCard
            key={e.id}
            title={e.particulars}
            subtitle={`${e.doc_number} • ${formatDateIN(e.entry_date)}`}
            amount={formatINR(e.running_balance)}
            amountLabel="Balance"
            fields={[
              { label: 'Debit (Dr)', value: e.debit > 0 ? formatINR(e.debit) : '—' },
              {
                label: 'Credit (Cr)',
                value: e.credit > 0 ? <span className="text-[#16A34A] font-semibold">{formatINR(e.credit)}</span> : '—',
              },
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
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Document #</th>
                <th className="px-4 py-3 font-semibold">Particulars</th>
                <th className="px-4 py-3 font-semibold text-right">Debit</th>
                <th className="px-4 py-3 font-semibold text-right">Credit</th>
                <th className="px-4 py-3 font-semibold text-right">Running Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedEntries.map((e) => (
                <tr key={e.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3">{formatDateIN(e.entry_date)}</td>
                  <td className="px-4 py-3 font-mono">{e.doc_number}</td>
                  <td className="px-4 py-3 font-medium">{e.particulars}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{e.debit > 0 ? formatINR(e.debit) : '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#16A34A]">{e.credit > 0 ? formatINR(e.credit) : '—'}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-bold">{formatINR(e.running_balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={entries.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>
    </div>
  );
}
