import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { Invoice, UnitCode } from '@/types/database';
import { useAppStore } from '@/services/engine';
import { calculateGSTLine } from '@/services/businessRules';
import { formatINR, round2 } from '@/utils/formatters';
import { getBusinessDate } from '@/services/advancedRules';
import { toast } from 'sonner';

interface LineDraft {
  product_id?: string;
  product_name: string;
  hsn_sac_code: string;
  unit_code: UnitCode;
  quantity: number;
  rate: number;
  discount_pct: number;
  gst_rate_pct: number;
}

const EMPTY_LINE: LineDraft = {
  product_name: '',
  hsn_sac_code: '',
  unit_code: 'KG',
  quantity: 1,
  rate: 0,
  discount_pct: 0,
  gst_rate_pct: 0,
};

export function ManualInvoiceModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { session, tenants, customers, sites, products, deliveries, businessSettings, createManualInvoice } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const settings = businessSettings.find((b) => b.tenant_id === tenantId);
  const tCustomers = customers.filter((c) => c.tenant_id === tenantId);
  const tProducts = products.filter((p) => p.tenant_id === tenantId && !p.is_archived);

  const [customerId, setCustomerId] = useState(tCustomers[0]?.id ?? '');
  const [siteId, setSiteId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(getBusinessDate());
  const [dueDate, setDueDate] = useState(getBusinessDate(15));
  const [supplyCategory, setSupplyCategory] = useState<NonNullable<Invoice['supply_category']>>('taxable');
  const [reverseCharge, setReverseCharge] = useState(false);
  const [poReference, setPoReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [deductInventory, setDeductInventory] = useState(false);
  const [lines, setLines] = useState<LineDraft[]>([{ ...EMPTY_LINE }]);

  const selectedCustomer = tCustomers.find((c) => c.id === customerId);
  const customerSites = sites.filter((s) => s.tenant_id === tenantId && s.customer_id === customerId);
  const unbilledDelCount = deliveries.filter(
    (d) => d.tenant_id === tenantId && d.customer_id === customerId && d.billing_status !== 'billed'
  ).length;

  const isInterState = Boolean(selectedCustomer && tenant.state_code !== selectedCustomer.state_code);
  const isNonTax = ['exempt', 'nil_rated', 'non_gst'].includes(supplyCategory);

  const totals = useMemo(() => {
    let taxable = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;
    let grand = 0;
    for (const line of lines) {
      const calc = calculateGSTLine({
        quantity: line.quantity || 0,
        rate: line.rate || 0,
        discountPct: line.discount_pct || 0,
        gstRatePct: isNonTax ? 0 : line.gst_rate_pct || 0,
        isInterState,
        gstRegistered: tenant.gst_registered && !isNonTax,
        taxInclusive: settings?.tax_inclusive_pricing ?? false,
      });
      taxable = round2(taxable + calc.taxableAmount);
      cgst = round2(cgst + calc.cgstAmount);
      sgst = round2(sgst + calc.sgstAmount);
      igst = round2(igst + calc.igstAmount);
      grand = round2(grand + calc.lineTotal);
    }
    return { taxable, cgst, sgst, igst, grand };
  }, [lines, isInterState, isNonTax, tenant.gst_registered, settings?.tax_inclusive_pricing]);

  const updateLine = (idx: number, patch: Partial<LineDraft>) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const selectProduct = (idx: number, productId: string) => {
    const prod = tProducts.find((p) => p.id === productId);
    if (!prod) return;
    updateLine(idx, {
      product_id: prod.id,
      product_name: prod.name,
      hsn_sac_code: prod.hsn_sac_code,
      unit_code: prod.unit_code,
      rate: prod.default_selling_price,
      gst_rate_pct: prod.gst_rate_pct,
    });
  };

  const handleSubmit = (status: 'draft' | 'posted') => {
    if (!customerId) {
      toast.error('Please select a customer.');
      return;
    }
    const validLines = lines.filter((l) => l.product_name.trim() && l.quantity > 0);
    if (!validLines.length) {
      toast.error('Add at least one valid line item with product name and quantity > 0.');
      return;
    }

    const res = createManualInvoice({
      tenantId,
      customerId,
      siteId: siteId || undefined,
      invoiceDate,
      dueDate,
      status,
      supplyCategory,
      reverseCharge,
      poReference: poReference.trim() || undefined,
      remarks: remarks.trim() || undefined,
      deductInventory: status === 'posted' ? deductInventory : false,
      items: validLines,
    });

    if (!res.ok) {
      toast.error(res.error ?? 'Failed to create manual invoice.');
      return;
    }

    toast.success(
      status === 'posted'
        ? `Manual Invoice ${res.invoice?.invoice_number} posted to ledger!`
        : `Draft Invoice ${res.invoice?.invoice_number} saved.`
    );
    setLines([{ ...EMPTY_LINE }]);
    setPoReference('');
    setRemarks('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Create Manual Invoice (Direct Billing)" maxWidth="max-w-4xl">
      <div className="space-y-4">
        {unbilledDelCount > 0 && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Heads up: This customer has <strong>{unbilledDelCount}</strong> unbilled delivery challan(s). Make sure you are not double-billing already dispatched goods.
          </div>
        )}

        <div className="grid sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <Label>Customer *</Label>
            <Select value={customerId} onChange={(e) => { setCustomerId(e.target.value); setSiteId(''); }}>
              {tCustomers.map((c) => (
                <option key={c.id} value={c.id}>{c.business_name} ({c.city})</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Site (Optional)</Label>
            <Select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
              <option value="">Default / Billing Address</option>
              {customerSites.map((s) => (
                <option key={s.id} value={s.id}>{s.site_name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Supply Category</Label>
            <Select value={supplyCategory} onChange={(e) => setSupplyCategory(e.target.value as NonNullable<Invoice['supply_category']>)}>
              <option value="taxable">Taxable Supply</option>
              <option value="nil_rated">Nil-Rated</option>
              <option value="exempt">Exempt</option>
              <option value="non_gst">Non-GST</option>
              <option value="export">Export</option>
              <option value="sez">SEZ</option>
            </Select>
          </div>
          <div>
            <Label>Invoice Date</Label>
            <Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
          </div>
          <div>
            <Label>Due Date</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div>
            <Label>PO Reference</Label>
            <Input value={poReference} onChange={(e) => setPoReference(e.target.value)} placeholder="Optional PO #" />
          </div>
          <div className="flex items-end pb-1">
            <Badge variant={isInterState ? 'info' : 'neutral'}>
              {isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST+SGST)'}
            </Badge>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-2 py-2">Product / Service</th>
                <th className="px-2 py-2">HSN/SAC</th>
                <th className="px-2 py-2">Qty</th>
                <th className="px-2 py-2">Unit</th>
                <th className="px-2 py-2">Rate (₹)</th>
                <th className="px-2 py-2">Disc %</th>
                <th className="px-2 py-2">GST %</th>
                <th className="px-2 py-2 text-right">Line Total</th>
                <th className="px-2 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {lines.map((line, idx) => {
                const lineCalc = calculateGSTLine({
                  quantity: line.quantity || 0,
                  rate: line.rate || 0,
                  discountPct: line.discount_pct || 0,
                  gstRatePct: isNonTax ? 0 : line.gst_rate_pct || 0,
                  isInterState,
                  gstRegistered: tenant.gst_registered && !isNonTax,
                  taxInclusive: settings?.tax_inclusive_pricing ?? false,
                });
                return (
                  <tr key={idx}>
                    <td className="px-2 py-2 min-w-[200px] space-y-1">
                      <select
                        value={line.product_id ?? ''}
                        onChange={(e) => selectProduct(idx, e.target.value)}
                        className="w-full h-7 px-1.5 border border-[#CBD5E1] rounded text-[11px] bg-white"
                      >
                        <option value="">-- Pick catalogue item --</option>
                        {tProducts.map((p) => (
                          <option key={p.id} value={p.id}>{p.name} ({p.unit_code})</option>
                        ))}
                      </select>
                      <input
                        value={line.product_name}
                        onChange={(e) => updateLine(idx, { product_name: e.target.value })}
                        placeholder="Or type custom item/service"
                        className="w-full h-7 px-2 border border-[#E2E8F0] rounded text-[11px]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        value={line.hsn_sac_code}
                        onChange={(e) => updateLine(idx, { hsn_sac_code: e.target.value })}
                        placeholder="HSN"
                        className="w-20 h-7 px-1.5 border border-[#CBD5E1] rounded text-[11px]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.quantity}
                        onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                        className="w-16 h-7 px-1.5 border border-[#CBD5E1] rounded text-[11px] text-right"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        value={line.unit_code}
                        onChange={(e) => updateLine(idx, { unit_code: e.target.value as UnitCode })}
                        className="h-7 px-1 border border-[#CBD5E1] rounded text-[11px]"
                      >
                        {(['KG', 'GM', 'PCS', 'BOX', 'PACKET', 'LTR', 'BAG', 'DOZEN', 'CRATE', 'BOTTLE'] as UnitCode[]).map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.rate}
                        onChange={(e) => updateLine(idx, { rate: Number(e.target.value) })}
                        className="w-20 h-7 px-1.5 border border-[#CBD5E1] rounded text-[11px] text-right"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={line.discount_pct}
                        onChange={(e) => updateLine(idx, { discount_pct: Number(e.target.value) })}
                        className="w-14 h-7 px-1.5 border border-[#CBD5E1] rounded text-[11px] text-right"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <select
                        disabled={isNonTax}
                        value={isNonTax ? 0 : line.gst_rate_pct}
                        onChange={(e) => updateLine(idx, { gst_rate_pct: Number(e.target.value) })}
                        className="h-7 px-1 border border-[#CBD5E1] rounded text-[11px] disabled:bg-[#F1F5F9]"
                      >
                        {[0, 5, 12, 18, 28].map((r) => (
                          <option key={r} value={r}>{r}%</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatINR(lineCalc.lineTotal)}
                    </td>
                    <td className="px-2 py-2">
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-[#DC2626] hover:bg-red-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap justify-between items-start gap-4">
          <div className="space-y-2 flex-1 min-w-[240px]">
            <Button type="button" size="sm" variant="outline" onClick={() => setLines((prev) => [...prev, { ...EMPTY_LINE }])}>
              <Plus className="w-3.5 h-3.5" /> Add Line Item
            </Button>
            <div className="flex flex-wrap gap-4 pt-1 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={reverseCharge} onChange={(e) => setReverseCharge(e.target.checked)} />
                Reverse Charge Applicable
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={deductInventory} onChange={(e) => setDeductInventory(e.target.checked)} />
                Deduct Stock on Posting
              </label>
            </div>
            <div>
              <Label>Remarks / Notes</Label>
              <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Payment instructions or invoice notes" />
            </div>
          </div>

          <div className="w-full sm:w-64 p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5 text-xs">
            <div className="flex justify-between"><span>Taxable Value</span><span className="tabular-nums font-medium">{formatINR(totals.taxable)}</span></div>
            {isInterState ? (
              <div className="flex justify-between"><span>IGST</span><span className="tabular-nums">{formatINR(totals.igst)}</span></div>
            ) : (
              <>
                <div className="flex justify-between"><span>CGST</span><span className="tabular-nums">{formatINR(totals.cgst)}</span></div>
                <div className="flex justify-between"><span>SGST</span><span className="tabular-nums">{formatINR(totals.sgst)}</span></div>
              </>
            )}
            <div className="flex justify-between pt-2 border-t border-[#CBD5E1] text-sm font-bold text-[#0F172A]">
              <span>Grand Total</span>
              <span className="tabular-nums text-[#15803D]">{formatINR(totals.grand)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="button" variant="outline" onClick={() => handleSubmit('draft')}>Save Draft</Button>
          <Button type="button" onClick={() => handleSubmit('posted')}>Finalize &amp; Post Invoice</Button>
        </div>
      </div>
    </Modal>
  );
}
