import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileDown, FilePlus2, Plus, Receipt, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { calculateGSTLine, resolveGSTTreatment } from '@/services/businessRules';
import { Invoice, UnitCode } from '@/types/database';
import { formatDateIN, formatINR, round2 } from '@/utils/formatters';
import { downloadInvoicePDF } from '@/services/documents';
import { toast } from 'sonner';

const UNIT_OPTIONS: UnitCode[] = ['KG', 'GM', 'PCS', 'BOX', 'PACKET', 'LTR', 'BAG', 'DOZEN', 'CRATE', 'BOTTLE'];

interface ManualLineDraft {
  id: string;
  productId: string;
  productName: string;
  hsnSacCode: string;
  unitCode: UnitCode;
  quantity: string;
  rate: string;
  gstRatePct: string;
}

function emptyManualLine(): ManualLineDraft {
  return {
    id: `ml-${Math.random().toString(36).slice(2, 8)}`,
    productId: '',
    productName: '',
    hsnSacCode: '',
    unitCode: 'PCS',
    quantity: '1',
    rate: '0',
    gstRatePct: '0',
  };
}

export function InvoicesPage() {
  const {
    session,
    invoices,
    deliveries,
    customers,
    sites,
    products,
    tenants,
    businessSettings,
    generateInvoice,
    createManualInvoice,
    deleteInvoice,
  } = useAppStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const settings = businessSettings.find((b) => b.tenant_id === tenantId);
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const tProducts = useMemo(() => products.filter((p) => p.tenant_id === tenantId && !p.is_archived), [products, tenantId]);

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

  const [searchParams, setSearchParams] = useSearchParams();
  const [genOpen, setGenOpen] = useState(searchParams.get('new') === '1');
  const [manualOpen, setManualOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setGenOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Generate Invoice state
  const [custId, setCustId] = useState(tCustomers[0]?.id ?? '');
  const [billingMode, setBillingMode] = useState<Invoice['billing_mode']>('monthly_consolidated');
  const [siteId, setSiteId] = useState('');
  const [monthFilter, setMonthFilter] = useState(new Date().toISOString().slice(0, 7));
  const [selectedDelIds, setSelectedDelIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  // Manual Create Invoice state
  const [mCustId, setMCustId] = useState(tCustomers[0]?.id ?? '');
  const [mSiteId, setMSiteId] = useState('');
  const [mDate, setMDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mDiscountPct, setMDiscountPct] = useState('0');
  const [mRemarks, setMRemarks] = useState('');
  const [mLines, setMLines] = useState<ManualLineDraft[]>(() => [emptyManualLine()]);

  const tInvoices = useMemo(() => invoices.filter((i) => i.tenant_id === tenantId), [invoices, tenantId]);
  const custSites = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === custId);
  const mCustSites = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === mCustId);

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

  // Live GST Auto-Detection preview for Generate Invoice
  const genTreatment = useMemo(() => {
    const cust = tCustomers.find((c) => c.id === custId);
    const site = siteId ? custSites.find((s) => s.id === siteId) : undefined;
    const chosen = selectedDelIds.length > 0
      ? eligibleDeliveries.filter((d) => selectedDelIds.includes(d.id))
      : eligibleDeliveries;
    const items = chosen.flatMap((d) =>
      d.items.filter((di) => di.billed_qty < di.delivered_qty).map((di) => ({ gst_rate_pct: di.gst_rate_pct }))
    );
    return resolveGSTTreatment({
      gstRegistered: Boolean(tenant?.gst_registered),
      supplierStateCode: tenant?.state_code,
      supplierGstin: tenant?.gstin,
      customerStateCode: cust?.state_code,
      customerState: cust?.state,
      customerGstin: cust?.gstin,
      siteStateCode: site?.state_code,
      siteState: site?.state,
      siteGstin: site?.gstin,
      items,
    });
  }, [tCustomers, custId, siteId, custSites, selectedDelIds, eligibleDeliveries, tenant]);

  // Live GST Auto-Detection & Totals preview for Manual Create Invoice
  const manualPreview = useMemo(() => {
    const cust = tCustomers.find((c) => c.id === mCustId);
    const site = mSiteId ? mCustSites.find((s) => s.id === mSiteId) : undefined;
    const discPct = Math.max(0, Math.min(100, Number(mDiscountPct) || 0));

    const treatment = resolveGSTTreatment({
      gstRegistered: Boolean(tenant?.gst_registered),
      supplierStateCode: tenant?.state_code,
      supplierGstin: tenant?.gstin,
      customerStateCode: cust?.state_code,
      customerState: cust?.state,
      customerGstin: cust?.gstin,
      siteStateCode: site?.state_code,
      siteState: site?.state,
      siteGstin: site?.gstin,
      items: mLines.map((l) => ({ gst_rate_pct: Number(l.gstRatePct) || 0 })),
    });

    let subtotal = 0;
    let discount = 0;
    let taxable = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    let grandTotal = 0;

    for (const l of mLines) {
      const qty = Number(l.quantity) || 0;
      const rate = Number(l.rate) || 0;
      const gst = Number(l.gstRatePct) || 0;
      if (qty <= 0 || rate < 0) continue;
      const c = calculateGSTLine({
        quantity: qty,
        rate,
        discountPct: discPct,
        gstRatePct: gst,
        isInterState: treatment.isInterState,
        gstRegistered: Boolean(tenant?.gst_registered),
        taxInclusive: settings?.tax_inclusive_pricing ?? false,
      });
      subtotal = round2(subtotal + c.grossAmount);
      discount = round2(discount + c.discountAmount);
      taxable = round2(taxable + c.taxableAmount);
      cgst = round2(cgst + c.cgstAmount);
      sgst = round2(sgst + c.sgstAmount);
      igst = round2(igst + c.igstAmount);
      grandTotal = round2(grandTotal + c.lineTotal);
    }

    return { treatment, subtotal, discount, taxable, cgst, sgst, igst, grandTotal };
  }, [tCustomers, mCustId, mSiteId, mCustSites, mDiscountPct, mLines, tenant, settings]);

  const handleOpenManual = () => {
    const firstCust = tCustomers[0];
    setMCustId(firstCust?.id ?? '');
    setMSiteId('');
    setMDate(new Date().toISOString().slice(0, 10));
    setMDiscountPct(String(firstCust?.default_discount_pct ?? 0));
    setMRemarks('');
    setMLines([emptyManualLine()]);
    setManualOpen(true);
  };

  const updateManualLine = (id: string, patch: Partial<ManualLineDraft>) => {
    setMLines((prev) => prev.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  };

  const handleSelectProduct = (lineId: string, productId: string) => {
    const prod = tProducts.find((p) => p.id === productId);
    if (!prod) {
      updateManualLine(lineId, { productId: '' });
      return;
    }
    updateManualLine(lineId, {
      productId: prod.id,
      productName: prod.name,
      hsnSacCode: prod.hsn_sac_code ?? '',
      unitCode: prod.unit_code,
      rate: String(prod.default_selling_price),
      gstRatePct: String(prod.gst_rate_pct ?? 0),
    });
  };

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
    const docLabel = res.invoice?.invoice_type === 'bill_of_supply' ? 'Bill of Supply' : 'Tax Invoice';
    toast.success(`${docLabel} ${res.invoice?.invoice_number} generated & posted to ledger!`);
    setSelectedDelIds([]);
    setGenOpen(false);
  };

  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mCustId) {
      toast.error('Please select a customer.');
      return;
    }
    const items = mLines
      .filter((l) => l.productName.trim() && Number(l.quantity) > 0)
      .map((l) => ({
        productId: l.productId || undefined,
        productName: l.productName.trim(),
        hsnSacCode: l.hsnSacCode.trim() || undefined,
        unitCode: l.unitCode,
        quantity: Number(l.quantity),
        rate: Number(l.rate) || 0,
        gstRatePct: Number(l.gstRatePct) || 0,
      }));
    if (!items.length) {
      toast.error('Add at least one valid product line.');
      return;
    }
    const res = createManualInvoice({
      tenantId,
      customerId: mCustId,
      siteId: mSiteId || undefined,
      invoiceDate: mDate,
      discountPct: Number(mDiscountPct) || 0,
      remarks: mRemarks.trim() || undefined,
      items,
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Could not create invoice.');
      return;
    }
    const docLabel = res.invoice?.invoice_type === 'bill_of_supply' ? 'Bill of Supply' : 'Tax Invoice';
    toast.success(`${docLabel} ${res.invoice?.invoice_number} created & posted to ledger!`);
    setManualOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">GST &amp; Invoice Management</h1>
          <p className="text-xs text-[#64748B]">
            Auto-detects Tax Invoice vs Bill of Supply and CGST+SGST vs IGST as per Indian GST standards
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={handleOpenManual}>
            <FilePlus2 className="w-3.5 h-3.5" /> Manual Invoice
          </Button>
          <Button size="sm" onClick={() => setGenOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Generate Invoice
          </Button>
        </div>
      </div>

      {/* Mobile Invoice Cards */}
      <div className="md:hidden space-y-3">
        {paginateSlice(tInvoices, page, pageSize).map((inv) => {
          const cust = customers.find((c) => c.id === inv.customer_id)!;
          const gstTotal = inv.cgst_amount + inv.sgst_amount + inv.igst_amount;
          return (
            <MobileDataCard
              key={inv.id}
              title={cust?.business_name ?? 'Customer'}
              subtitle={`${inv.invoice_number} • ${inv.invoice_type === 'bill_of_supply' ? 'Bill of Supply' : 'Tax Invoice'} • ${formatDateIN(inv.invoice_date)}`}
              badge={<MobileStatusBadge status={inv.status} />}
              amount={formatINR(inv.grand_total)}
              fields={[
                { label: 'Due Date', value: formatDateIN(inv.due_date) },
                { label: 'Outstanding', value: <span className="text-[#D97706] font-semibold">{formatINR(inv.outstanding_amount)}</span> },
                { label: 'Taxable', value: formatINR(inv.taxable_amount) },
                { label: inv.is_inter_state ? 'IGST' : 'CGST+SGST', value: formatINR(gstTotal) },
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
                <th className="px-4 py-3 font-semibold">Type / Tax</th>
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
                const isBos = inv.invoice_type === 'bill_of_supply';
                return (
                  <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium text-[#0F172A]">{inv.invoice_number}</td>
                    <td className="px-4 py-3">
                      {formatDateIN(inv.invoice_date)}
                      <span className="block text-[10px] text-[#64748B]">Due {formatDateIN(inv.due_date)}</span>
                    </td>
                    <td className="px-4 py-3 font-medium">{cust?.business_name}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded ${isBos ? 'bg-[#F1F5F9] text-[#334155]' : 'bg-[#DCFCE7] text-[#14532D]'}`}>
                        {isBos ? 'Bill of Supply' : 'Tax Invoice'}
                      </span>
                      <span className="block text-[10px] text-[#64748B] mt-0.5">
                        {gstTotal <= 0 ? 'No GST' : inv.is_inter_state ? 'IGST' : 'CGST + SGST'}
                      </span>
                    </td>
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

      {/* Generate Invoice from Unbilled Deliveries Modal */}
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
              <Label>Delivery Site (Place of Supply)</Label>
              <Select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
                <option value="">All Sites (Customer State)</option>
                {custSites.map((s) => <option key={s.id} value={s.id}>{s.site_name} ({s.state_code || s.state})</option>)}
              </Select>
            </div>
            {billingMode === 'monthly_consolidated' && (
              <div>
                <Label>Billing Month</Label>
                <Input type="month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} />
              </div>
            )}
          </div>

          <GstAutoBanner treatment={genTreatment} />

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
            <Button type="submit">
              <Receipt className="w-3.5 h-3.5" /> Post &amp; Generate {genTreatment.invoiceType === 'bill_of_supply' ? 'Bill of Supply' : 'Tax Invoice'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Manual Create Invoice Modal */}
      <Modal open={manualOpen} onClose={() => setManualOpen(false)} title="Manual Create Invoice" maxWidth="max-w-4xl">
        <form onSubmit={handleCreateManual} className="space-y-4">
          <div className="grid sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <Label>Customer</Label>
              <Select
                value={mCustId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setMCustId(nextId);
                  setMSiteId('');
                  const nextCust = tCustomers.find((c) => c.id === nextId);
                  setMDiscountPct(String(nextCust?.default_discount_pct ?? 0));
                }}
              >
                {tCustomers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.business_name} ({c.state_code || c.state})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Place of Supply (Site)</Label>
              <Select value={mSiteId} onChange={(e) => setMSiteId(e.target.value)}>
                <option value="">Customer Billing State</option>
                {mCustSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.site_name} ({s.state_code || s.state})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Invoice Date</Label>
              <Input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} required />
            </div>
          </div>

          <GstAutoBanner treatment={manualPreview.treatment} />

          <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-2.5 py-2 font-semibold min-w-[180px]">Product (Catalog / Custom)</th>
                    <th className="px-2 py-2 font-semibold w-24">HSN/SAC</th>
                    <th className="px-2 py-2 font-semibold w-20">Unit</th>
                    <th className="px-2 py-2 font-semibold w-20 text-right">Qty</th>
                    <th className="px-2 py-2 font-semibold w-24 text-right">Rate (₹)</th>
                    <th className="px-2 py-2 font-semibold w-20 text-right">GST %</th>
                    <th className="px-2 py-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {mLines.map((line) => (
                    <tr key={line.id}>
                      <td className="px-2.5 py-2 space-y-1">
                        <Select
                          value={line.productId}
                          onChange={(e) => handleSelectProduct(line.id, e.target.value)}
                          className="h-8 text-xs"
                        >
                          <option value="">-- Custom Item --</option>
                          {tProducts.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.gst_rate_pct}% GST)
                            </option>
                          ))}
                        </Select>
                        {!line.productId && (
                          <Input
                            value={line.productName}
                            onChange={(e) => updateManualLine(line.id, { productName: e.target.value })}
                            placeholder="Item description"
                            className="h-7 text-xs"
                          />
                        )}
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          value={line.hsnSacCode}
                          onChange={(e) => updateManualLine(line.id, { hsnSacCode: e.target.value })}
                          placeholder="HSN"
                          className="h-8 text-xs font-mono"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Select
                          value={line.unitCode}
                          onChange={(e) => updateManualLine(line.id, { unitCode: e.target.value as UnitCode })}
                          className="h-8 text-xs"
                        >
                          {UNIT_OPTIONS.map((u) => (
                            <option key={u} value={u}>{u}</option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={line.quantity}
                          onChange={(e) => updateManualLine(line.id, { quantity: e.target.value })}
                          className="h-8 text-xs text-right tabular-nums"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={line.rate}
                          onChange={(e) => updateManualLine(line.id, { rate: e.target.value })}
                          className="h-8 text-xs text-right tabular-nums"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={line.gstRatePct}
                          onChange={(e) => updateManualLine(line.id, { gstRatePct: e.target.value })}
                          className="h-8 text-xs text-right tabular-nums"
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setMLines((prev) => (prev.length > 1 ? prev.filter((x) => x.id !== line.id) : prev))
                          }
                          className="text-[#94A3B8] hover:text-[#DC2626] p-1"
                          aria-label="Remove line"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-3 py-2 bg-[#F8FAFC] border-t border-[#E2E8F0]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMLines((prev) => [...prev, emptyManualLine()])}
              >
                <Plus className="w-3.5 h-3.5" /> Add Item Line
              </Button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-start">
            <div className="space-y-3">
              <div>
                <Label>Discount (%)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={mDiscountPct}
                  onChange={(e) => setMDiscountPct(e.target.value)}
                />
              </div>
              <div>
                <Label>Remarks (Optional)</Label>
                <Input
                  value={mRemarks}
                  onChange={(e) => setMRemarks(e.target.value)}
                  placeholder="PO reference, billing note, etc."
                />
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between text-[#475569]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(manualPreview.subtotal)}</span>
              </div>
              {manualPreview.discount > 0 && (
                <div className="flex justify-between text-[#475569]">
                  <span>Discount ({mDiscountPct}%)</span>
                  <span className="tabular-nums">− {formatINR(manualPreview.discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-medium text-[#0F172A] pt-1 border-t border-[#E2E8F0]">
                <span>Taxable Value</span>
                <span className="tabular-nums">{formatINR(manualPreview.taxable)}</span>
              </div>
              {manualPreview.treatment.taxMode === 'igst' ? (
                <div className="flex justify-between text-[#0F172A]">
                  <span>IGST (Inter-State)</span>
                  <span className="tabular-nums">{formatINR(manualPreview.igst)}</span>
                </div>
              ) : manualPreview.treatment.taxMode === 'cgst_sgst' ? (
                <>
                  <div className="flex justify-between text-[#0F172A]">
                    <span>CGST (Intra-State)</span>
                    <span className="tabular-nums">{formatINR(manualPreview.cgst)}</span>
                  </div>
                  <div className="flex justify-between text-[#0F172A]">
                    <span>SGST (Intra-State)</span>
                    <span className="tabular-nums">{formatINR(manualPreview.sgst)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-[#64748B]">
                  <span>GST</span>
                  <span>Exempt / ₹0.00</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#0F172A] pt-1.5 border-t border-[#CBD5E1]">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatINR(manualPreview.grandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setManualOpen(false)}>Cancel</Button>
            <Button type="submit">
              <Receipt className="w-3.5 h-3.5" /> Create {manualPreview.treatment.invoiceType === 'bill_of_supply' ? 'Bill of Supply' : 'Tax Invoice'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function GstAutoBanner({
  treatment,
}: {
  treatment: ReturnType<typeof resolveGSTTreatment>;
}) {
  const isTaxInv = treatment.invoiceType === 'tax_invoice';
  const taxLabel =
    treatment.taxMode === 'igst'
      ? 'IGST (Inter-State)'
      : treatment.taxMode === 'cgst_sgst'
      ? 'CGST + SGST (Intra-State)'
      : 'No GST (Exempt / Non-GST)';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs">
      <div className="flex items-center gap-2 font-medium text-[#14532D]">
        <Sparkles className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
        <span>
          Auto-detected:{' '}
          <strong className="uppercase">{isTaxInv ? 'TAX INVOICE' : 'BILL OF SUPPLY'}</strong>
        </span>
        <span className="text-[#15803D]">•</span>
        <span>
          Tax: <strong>{taxLabel}</strong>
        </span>
      </div>
      <span className="text-[11px] font-mono text-[#166534]">
        State {treatment.supplierStateCode || '—'} → PoS {treatment.placeOfSupplyCode || '—'}
        {treatment.placeOfSupplyState ? ` (${treatment.placeOfSupplyState})` : ''}
      </span>
    </div>
  );
}
