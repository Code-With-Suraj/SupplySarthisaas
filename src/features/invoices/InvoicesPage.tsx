import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileDown, Plus, Receipt, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { Invoice } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { downloadInvoicePDF } from '@/services/documents';
import { getPlanFeatures } from '@/utils/planFeatures';
import { ManualInvoiceModal } from './ManualInvoiceModal';
import { toast } from 'sonner';

export function InvoicesPage() {
  const { session, invoices, deliveries, customers, sites, tenants, plans, subscriptions, businessSettings, generateInvoice, deleteInvoice } = useAppStore();
  const [manualOpen, setManualOpen] = useState(false);

  const handleDeleteInvoice = async (inv: Invoice) => {
    if (!window.confirm(`Delete invoice ${inv.invoice_number}? Linked challans will become unbilled and the ledger entry will be removed.`)) {
      return;
    }
    const res = await deleteInvoice(tenantId, inv.id);
    if (res.ok) {
      toast.success(`Deleted invoice ${inv.invoice_number}`);
    } else {
      toast.error(res.error ?? 'Could not delete invoice.');
    }
  };
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const settings = businessSettings.find((b) => b.tenant_id === tenantId);
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan);

  const [searchParams, setSearchParams] = useSearchParams();
  const [genOpen, setGenOpen] = useState(searchParams.get('new') === '1');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setGenOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const tCustomers = customers.filter((c) => c.tenant_id === tenantId);
  const [custId, setCustId] = useState(tCustomers[0]?.id ?? '');
  const [billingMode, setBillingMode] = useState<Invoice['billing_mode']>('monthly_consolidated');
  const [siteId, setSiteId] = useState('');
  const [monthFilter, setMonthFilter] = useState(new Date().toISOString().slice(0, 7));
  const [selectedDelIds, setSelectedDelIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const tInvoices = useMemo(() => invoices.filter((i) => i.tenant_id === tenantId), [invoices, tenantId]);
  const custSites = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === custId);

  const eligibleDeliveries = useMemo(() => {
    return deliveries.filter(
      (d) =>
        d.tenant_id === tenantId &&
        d.customer_id === custId &&
        d.billing_status !== 'billed' &&
        (siteId ? d.site_id === siteId : true) &&
        (billingMode === 'monthly_consolidated' && monthFilter ? d.delivery_date.startsWith(monthFilter) : true)
    );
  }, [deliveries, tenantId, custId, siteId, billingMode, monthFilter]);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const ids = selectedDelIds.length > 0 ? selectedDelIds : eligibleDeliveries.map((d) => d.id);
    if (!ids.length) {
      toast.error('No unbilled deliveries found for the selected criteria.');
      return;
    }
    const res = generateInvoice({
      tenantId,
      customerId: custId,
      deliveryIds: ids,
      billingMode,
      invoiceDate: new Date().toISOString().slice(0, 10),
      siteId: siteId || undefined,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Invoice ${res.invoice?.invoice_number} generated & posted to ledger!`);
    setSelectedDelIds([]);
    setGenOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">GST & Invoice Management</h1>
          <p className="text-xs text-[#64748B]">Daily, Monthly Consolidated & Selected Delivery invoicing with duplicate billing protection</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {planFeatures.manualInvoice && (
            <Button size="sm" variant="outline" onClick={() => setManualOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> Create Manual Invoice
            </Button>
          )}
          <Button size="sm" onClick={() => setGenOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Generate Invoice
          </Button>
        </div>
      </div>

      <ManualInvoiceModal open={manualOpen} onClose={() => setManualOpen(false)} />

      {/* Mobile Invoice Cards */}
      <div className="md:hidden space-y-3">
        {paginateSlice(tInvoices, page, pageSize).map((inv) => {
          const cust = customers.find((c) => c.id === inv.customer_id)!;
          const gstTotal = inv.cgst_amount + inv.sgst_amount + inv.igst_amount;
          return (
            <MobileDataCard
              key={inv.id}
              title={cust?.business_name ?? 'Customer'}
              subtitle={`${inv.invoice_number} • ${formatDateIN(inv.invoice_date)}`}
              badge={<MobileStatusBadge status={inv.status} />}
              amount={formatINR(inv.grand_total)}
              fields={[
                { label: 'Due Date', value: formatDateIN(inv.due_date) },
                { label: 'Outstanding', value: <span className="text-[#D97706] font-semibold">{formatINR(inv.outstanding_amount)}</span> },
                { label: 'Taxable', value: formatINR(inv.taxable_amount) },
                { label: 'GST', value: formatINR(gstTotal) },
              ]}
              actions={
                <div className="grid grid-cols-2 gap-2 w-full">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9"
                    onClick={() => {
                      const site = sites.find((s) => s.id === inv.site_id);
                      downloadInvoicePDF({ invoice: inv, tenant, customer: cust, site, settings });
                    }}
                  >
                    <FileDown className="w-3.5 h-3.5" /> A4 PDF
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 text-[#DC2626] border-red-200 hover:bg-red-50"
                    onClick={() => void handleDeleteInvoice(inv)}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </Button>
                </div>
              }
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
                <th className="px-4 py-3 font-semibold">Invoice #</th>
                <th className="px-4 py-3 font-semibold">Date / Due</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Mode</th>
                <th className="px-4 py-3 font-semibold text-right">Taxable</th>
                <th className="px-4 py-3 font-semibold text-right">GST</th>
                <th className="px-4 py-3 font-semibold text-right">Grand Total</th>
                <th className="px-4 py-3 font-semibold text-right">Outstanding</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {paginateSlice(tInvoices, page, pageSize).map((inv) => {
                const cust = customers.find((c) => c.id === inv.customer_id)!;
                const gstTotal = inv.cgst_amount + inv.sgst_amount + inv.igst_amount;
                return (
                  <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium text-[#0F172A]">{inv.invoice_number}</td>
                    <td className="px-4 py-3">
                      {formatDateIN(inv.invoice_date)}
                      <span className="block text-[10px] text-[#64748B]">Due {formatDateIN(inv.due_date)}</span>
                    </td>
                    <td className="px-4 py-3 font-medium">{cust?.business_name}</td>
                    <td className="px-4 py-3 capitalize">{inv.billing_mode.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatINR(inv.taxable_amount)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatINR(gstTotal)}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(inv.grand_total)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#D97706]">{formatINR(inv.outstanding_amount)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={inv.status === 'paid' ? 'success' : inv.status === 'overdue' ? 'danger' : 'info'}>
                        {inv.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const site = sites.find((s) => s.id === inv.site_id);
                          downloadInvoicePDF({ invoice: inv, tenant, customer: cust, site, settings });
                        }}
                      >
                        <FileDown className="w-3.5 h-3.5" /> A4 PDF
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Delete invoice ${inv.invoice_number}`}
                        className="text-[#DC2626] border-red-200 hover:bg-red-50"
                        onClick={() => void handleDeleteInvoice(inv)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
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
          totalItems={tInvoices.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>

      <Modal open={genOpen} onClose={() => setGenOpen(false)} title="Generate GST Invoice" maxWidth="max-w-2xl">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Customer</Label>
              <Select value={custId} onChange={(e) => { setCustId(e.target.value); setSiteId(''); setSelectedDelIds([]); }}>
                {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Billing Mode</Label>
              <Select value={billingMode} onChange={(e) => setBillingMode(e.target.value as Invoice['billing_mode'])}>
                <option value="monthly_consolidated">Monthly Consolidated</option>
                <option value="daily">Daily Invoice</option>
                <option value="selected_deliveries">Selected Deliveries</option>
              </Select>
            </div>
            <div>
              <Label>Delivery Site (Optional)</Label>
              <Select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
                <option value="">All Sites</option>
                {custSites.map((s) => <option key={s.id} value={s.id}>{s.site_name}</option>)}
              </Select>
            </div>
            {billingMode === 'monthly_consolidated' && (
              <div>
                <Label>Billing Month</Label>
                <Input type="month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} />
              </div>
            )}
          </div>

          <div className="border border-[#E2E8F0] rounded-lg max-h-56 overflow-y-auto">
            <div className="px-3 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold flex justify-between">
              <span>Eligible Unbilled Deliveries ({eligibleDeliveries.length})</span>
              <span className="text-[#15803D]">{selectedDelIds.length || eligibleDeliveries.length} selected</span>
            </div>
            {eligibleDeliveries.length === 0 ? (
              <p className="p-4 text-xs text-[#64748B] text-center">No unbilled deliveries match the filter.</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {eligibleDeliveries.map((d) => {
                  const val = d.items.reduce((s, it) => s + it.delivered_qty * it.billing_rate, 0);
                  return (
                    <label key={d.id} className="flex items-center justify-between px-3 py-2 text-xs hover:bg-[#F8FAFC] cursor-pointer">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedDelIds.includes(d.id)}
                          onChange={(e) =>
                            setSelectedDelIds((prev) => (e.target.checked ? [...prev, d.id] : prev.filter((x) => x !== d.id)))
                          }
                        />
                        <span className="font-mono">{d.challan_number ?? d.order_number}</span>
                        <span className="text-[#64748B]">({formatDateIN(d.delivery_date)})</span>
                      </span>
                      <span className="font-semibold tabular-nums">{formatINR(val)}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setGenOpen(false)}>Cancel</Button>
            <Button type="submit"><Receipt className="w-3.5 h-3.5" /> Post & Generate Invoice</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

