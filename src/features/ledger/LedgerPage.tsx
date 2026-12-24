import { useMemo, useState } from 'react';
import { Download, FileDown, MapPin, Share2 } from 'lucide-react';
import { Button, Card, Label, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { downloadLedgerStatementPDF, exportToExcel } from '@/services/documents';
import { buildLedgerSiteMap } from '@/utils/ledgerSite';
import {
  computePeriodLedgerWithOpeningBalance,
  getFYDateRange,
  getFYMonths,
  getIndianFYCode,
  listAvailableFYs,
} from '@/utils/financialYear';

export function LedgerPage() {
  const {
    session,
    customers,
    tenants,
    sites,
    invoices,
    creditNotes,
    debitNotes,
    issues,
    orders,
    businessSettings,
    ledgerEntries,
  } = useAppStore();
  const settings = businessSettings.find((b) => b.tenant_id === (session?.activeTenantId ?? 'ten-fresh-basket'));
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;

  const tCustomers = customers.filter((c) => c.tenant_id === tenantId);
  const [customerId, setCustomerId] = useState(tCustomers[0]?.id ?? '');
  const [siteFilterId, setSiteFilterId] = useState('all');
  const [selectedFY, setSelectedFY] = useState<string>(() => getIndianFYCode());
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const customer = tCustomers.find((c) => c.id === customerId);

  const customerSites = useMemo(
    () => sites.filter((s) => s.tenant_id === tenantId && s.customer_id === customerId),
    [sites, tenantId, customerId]
  );

  const rawCustomerEntries = useMemo(
    () =>
      ledgerEntries
        .filter((e) => e.tenant_id === tenantId && e.customer_id === customerId)
        .sort((a, b) => a.entry_date.localeCompare(b.entry_date) || a.created_at.localeCompare(b.created_at)),
    [ledgerEntries, tenantId, customerId]
  );

  const availableFYs = useMemo(
    () => listAvailableFYs(rawCustomerEntries.map((e) => e.entry_date)),
    [rawCustomerEntries]
  );

  const fyMonths = useMemo(() => (selectedFY === 'all' ? [] : getFYMonths(selectedFY)), [selectedFY]);

  const activeRange = useMemo(() => {
    if (selectedFY === 'all') {
      return { fromDate: '', toDate: '', label: 'All Periods' };
    }
    if (selectedMonth !== 'all') {
      const m = fyMonths.find((x) => x.value === selectedMonth);
      if (m) return { fromDate: m.fromDate, toDate: m.toDate, label: `FY ${selectedFY} • ${m.label}` };
    }
    return getFYDateRange(selectedFY);
  }, [selectedFY, selectedMonth, fyMonths]);

  const entrySiteMap = useMemo(
    () =>
      buildLedgerSiteMap({
        entries: rawCustomerEntries,
        invoices: invoices.filter((i) => i.tenant_id === tenantId),
        creditNotes: creditNotes.filter((c) => c.tenant_id === tenantId),
        debitNotes: debitNotes.filter((d) => d.tenant_id === tenantId),
        issues: issues.filter((i) => i.tenant_id === tenantId),
        orders: orders.filter((o) => o.tenant_id === tenantId),
        sites: customerSites,
      }),
    [rawCustomerEntries, invoices, creditNotes, debitNotes, issues, orders, customerSites, tenantId]
  );

  const siteNameByEntryId = useMemo(() => {
    const rec: Record<string, string> = {};
    entrySiteMap.forEach((site, entryId) => {
      rec[entryId] = site.site_name;
    });
    return rec;
  }, [entrySiteMap]);

  const siteScopedRaw = useMemo(() => {
    if (siteFilterId === 'all') return rawCustomerEntries;
    return rawCustomerEntries.filter((e) => entrySiteMap.get(e.id)?.id === siteFilterId);
  }, [rawCustomerEntries, siteFilterId, entrySiteMap]);

  const periodResult = useMemo(
    () => computePeriodLedgerWithOpeningBalance(siteScopedRaw, activeRange.fromDate, activeRange.toDate),
    [siteScopedRaw, activeRange.fromDate, activeRange.toDate]
  );

  const { openingBalance, entries, totalDebit, totalCredit, closingBalance: closing } = periodResult;
  const pagedEntries = useMemo(() => paginateSlice(entries, page, pageSize), [entries, page, pageSize]);
  const exportSuffix = selectedFY === 'all' ? 'All' : selectedMonth !== 'all' ? selectedMonth : `FY-${selectedFY}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Customer Receivables Ledger</h1>
          <p className="text-xs text-[#64748B]">
            Accounting-standard FY (Apr–Mar) &amp; Month-wise ledger • {activeRange.label}
          </p>
        </div>
        {customer && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadLedgerStatementPDF({
                  entries,
                  tenant,
                  customer,
                  settings,
                  siteNameByEntryId,
                  periodLabel: activeRange.label,
                  openingBalance,
                })
              }
            >
              <FileDown className="w-3.5 h-3.5" /> Statement PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportToExcel({
                  filename: `Ledger-${customer.customer_code}-${exportSuffix}`,
                  sheetName: 'Ledger',
                  headers: ['Date', 'Doc No', 'Particulars', 'Buyer Site', 'Debit', 'Credit', 'Balance'],
                  rows: [
                    ['', '—', `Opening Balance b/f (${activeRange.label})`, '', openingBalance > 0 ? openingBalance : '', openingBalance < 0 ? Math.abs(openingBalance) : '', openingBalance],
                    ...entries.map((e) => [
                      e.entry_date,
                      e.doc_number,
                      e.particulars,
                      siteNameByEntryId[e.id] ?? '',
                      e.debit,
                      e.credit,
                      e.running_balance,
                    ]),
                  ],
                })
              }
            >
              <Download className="w-3.5 h-3.5" /> Excel
            </Button>
            <a
              href={`https://wa.me/${customer.mobile}?text=${encodeURIComponent(`Dear ${customer.business_name}, your ledger closing balance (${activeRange.label}) with ${tenant.name} is ${formatINR(closing)}.`)}`}
              target="_blank"
              rel="noreferrer"
            >
              <Button size="sm"><Share2 className="w-3.5 h-3.5" /> WhatsApp Balance</Button>
            </a>
          </div>
        )}
      </div>

      <Card className="p-4 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-60">
            <Label>Select Customer</Label>
            <Select
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value);
                setSiteFilterId('all');
                setPage(1);
              }}
            >
              {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name} ({c.customer_code})</option>)}
            </Select>
          </div>
          <div className="w-full sm:w-40">
            <Label>Financial Year</Label>
            <Select
              value={selectedFY}
              onChange={(e) => {
                setSelectedFY(e.target.value);
                setSelectedMonth('all');
                setPage(1);
              }}
            >
              {availableFYs.map((fy) => (
                <option key={fy} value={fy}>FY {fy}</option>
              ))}
              <option value="all">All FYs</option>
            </Select>
          </div>
          {selectedFY !== 'all' && (
            <div className="w-full sm:w-44">
              <Label>Month (Apr–Mar)</Label>
              <Select
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">Full FY ({selectedFY})</option>
                {fyMonths.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </Select>
            </div>
          )}
          {customerSites.length > 0 && (
            <div className="w-full sm:w-48">
              <Label>Buyer Site</Label>
              <Select value={siteFilterId} onChange={(e) => { setSiteFilterId(e.target.value); setPage(1); }}>
                <option value="all">All Sites ({customerSites.length})</option>
                {customerSites.map((s) => (
                  <option key={s.id} value={s.id}>{s.site_name}</option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#F1F5F9] text-xs">
          <div>
            <span className="text-[#64748B] block">Opening Bal. (b/f)</span>
            <span className="font-bold text-sm tabular-nums text-[#334155]">
              {formatINR(Math.abs(openingBalance))} {openingBalance >= 0 ? 'Dr' : 'Cr'}
            </span>
          </div>
          <div><span className="text-[#64748B] block">Period Debit (Dr)</span><span className="font-bold text-sm tabular-nums">{formatINR(totalDebit)}</span></div>
          <div><span className="text-[#64748B] block">Period Credit (Cr)</span><span className="font-bold text-sm tabular-nums text-[#16A34A]">{formatINR(totalCredit)}</span></div>
          <div>
            <span className="text-[#64748B] block">Closing Bal. (c/f)</span>
            <span className="font-bold text-sm tabular-nums text-[#15803D]">
              {formatINR(Math.abs(closing))} {closing >= 0 ? 'Dr' : 'Cr'}
            </span>
          </div>
        </div>
      </Card>

      {/* Mobile Ledger Timeline Cards */}
      <div className="md:hidden space-y-2.5">
        {pagedEntries.map((e) => {
          const site = entrySiteMap.get(e.id);
          return (
            <MobileDataCard
              key={e.id}
              title={e.particulars}
              subtitle={`${e.doc_number} • ${formatDateIN(e.entry_date)}`}
              amount={`${formatINR(Math.abs(e.running_balance))} ${e.running_balance >= 0 ? 'Dr' : 'Cr'}`}
              amountLabel="Balance"
              fields={[
                {
                  label: 'Buyer Site',
                  value: site ? (
                    <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                      <MapPin className="w-3 h-3 shrink-0" /> {site.site_name}
                    </span>
                  ) : '—',
                },
                { label: 'Debit (Dr)', value: e.debit > 0 ? formatINR(e.debit) : '—' },
                {
                  label: 'Credit (Cr)',
                  value: e.credit > 0 ? <span className="text-[#16A34A] font-semibold">{formatINR(e.credit)}</span> : '—',
                },
              ]}
            />
          );
        })}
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
                <th className="px-4 py-3 font-semibold">Buyer Site</th>
                <th className="px-4 py-3 font-semibold text-right">Debit</th>
                <th className="px-4 py-3 font-semibold text-right">Credit</th>
                <th className="px-4 py-3 font-semibold text-right">Running Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              <tr className="bg-[#F8FAFC] font-medium text-[#334155]">
                <td className="px-4 py-2.5 whitespace-nowrap">{activeRange.fromDate ? formatDateIN(activeRange.fromDate) : '—'}</td>
                <td className="px-4 py-2.5 font-mono text-[#94A3B8]">—</td>
                <td className="px-4 py-2.5">Opening Balance b/f ({activeRange.label})</td>
                <td className="px-4 py-2.5 text-[#94A3B8]">—</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{openingBalance > 0 ? formatINR(openingBalance) : '—'}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-[#16A34A]">{openingBalance < 0 ? formatINR(Math.abs(openingBalance)) : '—'}</td>
                <td className="px-4 py-2.5 text-right tabular-nums font-bold">
                  {formatINR(Math.abs(openingBalance))} {openingBalance >= 0 ? 'Dr' : 'Cr'}
                </td>
              </tr>
              {pagedEntries.map((e) => {
                const site = entrySiteMap.get(e.id);
                return (
                  <tr key={e.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(e.entry_date)}</td>
                    <td className="px-4 py-3 font-mono">{e.doc_number}</td>
                    <td className="px-4 py-3 font-medium">{e.particulars}</td>
                    <td className="px-4 py-3">
                      {site ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-[#15803D] whitespace-nowrap">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {site.site_name}
                        </span>
                      ) : (
                        <span className="text-[#94A3B8]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{e.debit > 0 ? formatINR(e.debit) : '—'}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#16A34A]">{e.credit > 0 ? formatINR(e.credit) : '—'}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold">
                      {formatINR(Math.abs(e.running_balance))} {e.running_balance >= 0 ? 'Dr' : 'Cr'}
                    </td>
                  </tr>
                );
              })}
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
