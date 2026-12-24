import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileText, ImagePlus, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { AccountingReasonCode, Invoice, Issue, Product, SupplierCustomer, Tenant } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

const SEC34_REASONS: { code: AccountingReasonCode; label: string; hint: string; category: Issue['category'] }[] = [
  { code: '01_sales_return', label: '01 — Sales Return / Returned Goods', hint: 'Ind AS 115 / Goods returned to supplier', category: 'other' },
  { code: '02_post_sale_discount', label: '02 — Post-Sale Discount / Scheme', hint: 'Agreed volume/cash discount after invoice', category: 'pricing_issue' },
  { code: '03_deficiency_in_services', label: '03 — Deficiency in Services', hint: 'Incomplete or defective service delivery', category: 'poor_quality' },
  { code: '04_invoice_correction', label: '04 — Invoice Correction / Rate Diff.', hint: 'Overcharging or billing rate discrepancy', category: 'pricing_issue' },
  { code: '05_change_in_pos', label: '05 — Change in Place of Supply / Tax Error', hint: 'CGST/SGST vs IGST correction', category: 'pricing_issue' },
  { code: '06_quality_defect', label: '06 — Quality Defect / Damaged Goods', hint: 'Damaged or expired goods claim', category: 'damaged_product' },
  { code: '07_short_quantity', label: '07 — Short Quantity / Non-Delivery', hint: 'Quantity billed higher than received', category: 'short_quantity' },
];

interface DraftLine {
  key: string;
  product_id: string;
  description: string;
  hsn_sac_code: string;
  unit_code: string;
  qty: string;
  rate: string;
  gst_rate_pct: string;
}

const makeEmptyLine = (): DraftLine => ({
  key: crypto.randomUUID().slice(0, 8),
  product_id: '',
  description: '',
  hsn_sac_code: '',
  unit_code: 'PCS',
  qty: '1',
  rate: '',
  gst_rate_pct: '0',
});

function currentFYLabel(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  return m >= 4 ? `FY ${y}-${String(y + 1).slice(-2)}` : `FY ${y - 1}-${String(y).slice(-2)}`;
}

interface SupplierComplaintModalProps {
  open: boolean;
  onClose: () => void;
  supplier: Tenant;
  customer: SupplierCustomer;
  invoices: Invoice[];
  products: Product[];
  onSubmit: (params: {
    tenantId: string;
    customerId: string;
    issueType: 'standalone';
    invoiceId?: string;
    referenceInvoiceNumber?: string;
    referenceInvoiceDate?: string;
    accountingReasonCode: AccountingReasonCode;
    isInterState: boolean;
    placeOfSupplyCode: string;
    category: Issue['category'];
    description: string;
    items: {
      product_id?: string;
      description: string;
      hsn_sac_code?: string;
      unit_code?: string;
      claimed_qty: number;
      unit_rate: number;
      gst_rate_pct: number;
    }[];
    evidenceUrls: string[];
  }) => { ok: boolean; issue?: Issue; error?: string };
}

export function SupplierComplaintModal({
  open,
  onClose,
  supplier,
  customer,
  invoices,
  products,
  onSubmit,
}: SupplierComplaintModalProps) {
  const [reasonCode, setReasonCode] = useState<AccountingReasonCode>('04_invoice_correction');
  const [manualInvoiceMode, setManualInvoiceMode] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [manualInvoiceNumber, setManualInvoiceNumber] = useState('');
  const [manualInvoiceDate, setManualInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState<string[]>([]);
  const [lines, setLines] = useState<DraftLine[]>([makeEmptyLine()]);

  useEffect(() => {
    if (!open) return;
    setReasonCode('04_invoice_correction');
    setManualInvoiceMode(invoices.length === 0);
    setSelectedInvoiceId(invoices[0]?.id ?? '');
    setManualInvoiceNumber('');
    setManualInvoiceDate(new Date().toISOString().slice(0, 10));
    setDescription('');
    setEvidence([]);
    setLines([makeEmptyLine()]);
  }, [open, invoices]);

  const linkedInvoice = useMemo(
    () => (!manualInvoiceMode ? invoices.find((inv) => inv.id === selectedInvoiceId) : undefined),
    [manualInvoiceMode, invoices, selectedInvoiceId]
  );

  const isInterState = linkedInvoice
    ? linkedInvoice.is_inter_state
    : Boolean(supplier.state_code && customer.state_code && supplier.state_code !== customer.state_code);

  const activeReason = SEC34_REASONS.find((r) => r.code === reasonCode) ?? SEC34_REASONS[0];

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const ln of lines) {
      const q = Math.max(0, Number(ln.qty) || 0);
      const r = Math.max(0, Number(ln.rate) || 0);
      const g = Math.max(0, Number(ln.gst_rate_pct) || 0);
      const sub = Math.round(q * r * 100) / 100;
      const t = Math.round(sub * (g / 100) * 100) / 100;
      subtotal = Math.round((subtotal + sub) * 100) / 100;
      tax = Math.round((tax + t) * 100) / 100;
    }
    const cgst = isInterState ? 0 : Math.round((tax / 2) * 100) / 100;
    const sgst = isInterState ? 0 : Math.round((tax - cgst) * 100) / 100;
    const igst = isInterState ? tax : 0;
    return {
      subtotal,
      tax,
      cgst,
      sgst,
      igst,
      total: Math.round((subtotal + tax) * 100) / 100,
    };
  }, [lines, isInterState]);

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((prev) => prev.map((ln) => (ln.key === key ? { ...ln, ...patch } : ln)));
  };

  const handleProductPick = (key: string, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) {
      updateLine(key, { product_id: '' });
      return;
    }
    updateLine(key, {
      product_id: prod.id,
      description: prod.name,
      hsn_sac_code: prod.hsn_sac_code || '',
      unit_code: prod.unit_code || 'PCS',
      rate: String(prod.default_selling_price || ''),
      gst_rate_pct: String(prod.gst_rate_pct ?? 0),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lines
      .map((ln) => ({
        ...ln,
        qtyNum: Number(ln.qty) || 0,
        rateNum: Number(ln.rate) || 0,
        gstNum: Number(ln.gst_rate_pct) || 0,
      }))
      .filter((ln) => ln.description.trim() && ln.qtyNum > 0 && ln.rateNum > 0);

    if (validLines.length === 0) {
      toast.error('Add at least one line item with description, quantity, and rate greater than zero.');
      return;
    }

    const refInvNo = linkedInvoice ? linkedInvoice.invoice_number : manualInvoiceNumber.trim() || undefined;
    const refInvDate = linkedInvoice ? linkedInvoice.invoice_date : (manualInvoiceNumber.trim() ? manualInvoiceDate : undefined);

    const res = onSubmit({
      tenantId: supplier.id,
      customerId: customer.id,
      issueType: 'standalone',
      invoiceId: linkedInvoice?.id,
      referenceInvoiceNumber: refInvNo,
      referenceInvoiceDate: refInvDate,
      accountingReasonCode: reasonCode,
      isInterState,
      placeOfSupplyCode: customer.state_code,
      category: activeReason.category,
      description: description.trim() || activeReason.label,
      items: validLines.map((ln) => ({
        product_id: ln.product_id || undefined,
        description: ln.description.trim(),
        hsn_sac_code: ln.hsn_sac_code.trim() || undefined,
        unit_code: ln.unit_code.trim() || 'PCS',
        claimed_qty: ln.qtyNum,
        unit_rate: ln.rateNum,
        gst_rate_pct: ln.gstNum,
      })),
      evidenceUrls: evidence,
    });

    if (!res.ok) {
      toast.error(res.error ?? 'Could not raise supplier complaint.');
      return;
    }
    toast.success(`Supplier complaint ${res.issue?.issue_number} raised! Credit Note will auto-generate on approval.`);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Raise Supplier Complaint (Accounting Standard / Sec 34)"
      maxWidth="max-w-5xl"
    >
      <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-5">
        {/* Left: Form */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 text-xs">
            <div>
              <p className="font-semibold text-[#14532D]">{supplier.name}</p>
              <p className="text-[11px] text-[#166534]">
                {supplier.gstin ? `GSTIN: ${supplier.gstin}` : 'Unregistered Supplier'} • Standalone Claim
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="success">{currentFYLabel()}</Badge>
              <Badge variant="info">Auto Credit Note</Badge>
            </div>
          </div>

          {/* Card 1: Invoice ref & Section 34 reason */}
          <Card className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#15803D]" />
                Reference Invoice &amp; Section 34 Reason
              </h3>
              {invoices.length > 0 && (
                <button
                  type="button"
                  onClick={() => setManualInvoiceMode((v) => !v)}
                  className="text-[11px] font-semibold text-[#15803D] hover:underline"
                >
                  {manualInvoiceMode ? 'Select from Posted Invoices' : 'Enter Manual Invoice Ref'}
                </button>
              )}
            </div>

            {!manualInvoiceMode && invoices.length > 0 ? (
              <div>
                <Label>Original Tax Invoice (Optional)</Label>
                <Select value={selectedInvoiceId} onChange={(e) => setSelectedInvoiceId(e.target.value)}>
                  <option value="">— No specific invoice linked —</option>
                  {invoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.invoice_number} • {formatDateIN(inv.invoice_date)} • {formatINR(inv.grand_total)}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label>Original Invoice No. (Optional)</Label>
                  <Input
                    value={manualInvoiceNumber}
                    onChange={(e) => setManualInvoiceNumber(e.target.value)}
                    placeholder="e.g. INV-2026-0118"
                  />
                </div>
                <div>
                  <Label>Original Invoice Date</Label>
                  <Input
                    type="date"
                    value={manualInvoiceDate}
                    onChange={(e) => setManualInvoiceDate(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div>
              <Label>Accounting Standard / CGST Sec 34 Reason Code</Label>
              <Select value={reasonCode} onChange={(e) => setReasonCode(e.target.value as AccountingReasonCode)}>
                {SEC34_REASONS.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label}
                  </option>
                ))}
              </Select>
              <p className="text-[11px] text-[#64748B] mt-1">{activeReason.hint}</p>
            </div>
          </Card>

          {/* Card 2: Claim Line Items */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#0F172A]">Claim Line Items (Products / Services)</h3>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setLines((prev) => [...prev, makeEmptyLine()])}
              >
                <Plus className="w-3.5 h-3.5" /> Add Line
              </Button>
            </div>

            <div className="space-y-3">
              {lines.map((ln, idx) => {
                const sub = Math.round((Number(ln.qty) || 0) * (Number(ln.rate) || 0) * 100) / 100;
                const tx = Math.round(sub * ((Number(ln.gst_rate_pct) || 0) / 100) * 100) / 100;
                const tot = Math.round((sub + tx) * 100) / 100;
                return (
                  <div key={ln.key} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#64748B]">Line #{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#15803D] tabular-nums">{formatINR(tot)}</span>
                        {lines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setLines((prev) => prev.filter((x) => x.key !== ln.key))}
                            className="p-1 rounded text-[#DC2626] hover:bg-red-50"
                            aria-label="Remove line"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2">
                      <div>
                        <Label className="text-[10px]">Pick Product (Optional)</Label>
                        <Select
                          value={ln.product_id}
                          onChange={(e) => handleProductPick(ln.key, e.target.value)}
                          className="h-8 text-xs bg-white"
                        >
                          <option value="">Custom / Service / Discount</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.unit_code})
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div>
                        <Label className="text-[10px]">Description *</Label>
                        <Input
                          value={ln.description}
                          onChange={(e) => updateLine(ln.key, { description: e.target.value })}
                          placeholder="e.g. Rate difference on Rice / Volume discount"
                          className="h-8 text-xs bg-white"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <div>
                        <Label className="text-[10px]">HSN / SAC</Label>
                        <Input
                          value={ln.hsn_sac_code}
                          onChange={(e) => updateLine(ln.key, { hsn_sac_code: e.target.value })}
                          placeholder="e.g. 1006"
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[10px]">Qty *</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={ln.qty}
                          onChange={(e) => updateLine(ln.key, { qty: e.target.value })}
                          className="h-8 text-xs bg-white text-right tabular-nums"
                          required
                        />
                      </div>
                      <div>
                        <Label className="text-[10px]">Unit</Label>
                        <Input
                          value={ln.unit_code}
                          onChange={(e) => updateLine(ln.key, { unit_code: e.target.value })}
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[10px]">Rate (₹) *</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={ln.rate}
                          onChange={(e) => updateLine(ln.key, { rate: e.target.value })}
                          placeholder="0.00"
                          className="h-8 text-xs bg-white text-right tabular-nums"
                          required
                        />
                      </div>
                      <div>
                        <Label className="text-[10px]">GST %</Label>
                        <Select
                          value={ln.gst_rate_pct}
                          onChange={(e) => updateLine(ln.key, { gst_rate_pct: e.target.value })}
                          className="h-8 text-xs bg-white"
                        >
                          {[0, 5, 12, 18, 28].map((g) => (
                            <option key={g} value={String(g)}>
                              {g}%
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Card 3: Details & Evidence */}
          <Card className="p-4 space-y-3">
            <div>
              <Label>Detailed Remarks / Justification</Label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                required
                placeholder="Explain the basis of this claim (e.g. debit note reference, email agreement, weighbridge slip)..."
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-medium text-[#475569] cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5 text-[#15803D]" />
                Attach Proof
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []).slice(0, 3);
                    files.forEach((f) => {
                      const reader = new FileReader();
                      reader.onload = () => {
                        setEvidence((prev) => [...prev.slice(0, 2), String(reader.result)]);
                      };
                      reader.readAsDataURL(f);
                    });
                  }}
                />
              </label>
              {evidence.map((src, idx) => (
                <div key={idx} className="relative group w-11 h-11 rounded-lg overflow-hidden border border-[#E2E8F0]">
                  <img src={src} alt={`Attachment ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setEvidence((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center"
                    aria-label="Remove attachment"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right: Live Credit Note Preview & Timeline */}
        <div className="space-y-4">
          <Card className="p-4 space-y-3 border-emerald-200 bg-white">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#0F172A]">Estimated Credit Note</h3>
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#64748B]">
                <span>Financial Year</span>
                <span className="font-semibold text-[#0F172A]">{currentFYLabel()}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Ref Invoice</span>
                <span className="font-mono font-medium text-[#0F172A]">
                  {linkedInvoice?.invoice_number || manualInvoiceNumber.trim() || '—'}
                </span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Tax Mode</span>
                <span className="font-medium text-[#0F172A]">{isInterState ? 'IGST (Inter-State)' : 'CGST + SGST'}</span>
              </div>
              <div className="border-t border-[#E2E8F0] my-2 pt-2 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Taxable Value</span>
                  <span className="font-medium tabular-nums">{formatINR(totals.subtotal)}</span>
                </div>
                {isInterState ? (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">IGST</span>
                    <span className="font-medium tabular-nums">{formatINR(totals.igst)}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">CGST</span>
                      <span className="font-medium tabular-nums">{formatINR(totals.cgst)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">SGST</span>
                      <span className="font-medium tabular-nums">{formatINR(totals.sgst)}</span>
                    </div>
                  </>
                )}
              </div>
              <div className="border-t border-[#E2E8F0] pt-2.5 flex justify-between items-baseline">
                <span className="font-bold text-[#0F172A]">Total Claim</span>
                <span className="text-lg font-bold text-[#15803D] tabular-nums">{formatINR(totals.total)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-4 space-y-2.5 bg-[#F8FAFC]">
            <h3 className="text-xs font-bold text-[#0F172A]">Automatic Credit Note Workflow</h3>
            <ol className="space-y-2 text-[11px]">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-[#15803D] text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                  1
                </span>
                <div>
                  <p className="font-semibold text-[#0F172A]">You Raise Complaint</p>
                  <p className="text-[#64748B]">With invoice ref, Sec 34 reason &amp; GST breakdown.</p>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-white border border-[#CBD5E1] text-[#475569] font-bold flex items-center justify-center shrink-0 text-[10px]">
                  2
                </span>
                <div>
                  <p className="font-semibold text-[#0F172A]">Supplier Reviews &amp; Approves</p>
                  <p className="text-[#64748B]">Supplier can approve full or partial quantities.</p>
                </div>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-[#15803D] font-bold flex items-center justify-center shrink-0 text-[10px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
                <div>
                  <p className="font-semibold text-[#15803D]">Credit Note Auto-Posted</p>
                  <p className="text-[#64748B]">GST Credit Note &amp; ledger entry are created atomically.</p>
                </div>
              </li>
            </ol>
          </Card>

          <div className="flex flex-col gap-2">
            <Button type="submit" className="w-full" disabled={totals.total <= 0}>
              Submit Supplier Complaint
            </Button>
            <Button type="button" variant="outline" className="w-full" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
