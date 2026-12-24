import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ImagePlus, ShieldCheck, Trash2 } from 'lucide-react';
import { Badge, Button, Label, Modal, Select } from '@/components/ui/primitives';
import { AccountingReasonCode, Issue, Order, SupplierCustomer, Tenant } from '@/types/database';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { toast } from 'sonner';

const CATEGORY_TO_REASON: Record<Issue['category'], AccountingReasonCode> = {
  damaged_product: '06_quality_defect',
  missing_product: '07_short_quantity',
  wrong_product: '01_sales_return',
  short_quantity: '07_short_quantity',
  poor_quality: '06_quality_defect',
  pricing_issue: '04_invoice_correction',
  other: 'other',
};

const REASON_LABELS: Record<AccountingReasonCode, string> = {
  '01_sales_return': 'Sec 34 — 01 Sales Return',
  '02_post_sale_discount': 'Sec 34 — 02 Post-Sale Discount',
  '03_deficiency_in_services': 'Sec 34 — 03 Deficiency in Services',
  '04_invoice_correction': 'Sec 34 — 04 Invoice / Rate Correction',
  '05_change_in_pos': 'Sec 34 — 05 Change in POS',
  '06_quality_defect': 'Sec 34 — 06 Quality Defect / Damaged',
  '07_short_quantity': 'Sec 34 — 07 Short Quantity',
  other: 'Other Accounting Adjustment',
};

interface SelectedLineState {
  selected: boolean;
  qty: string;
}

interface OrderComplaintModalProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
  supplier: Tenant;
  customer: SupplierCustomer;
  linkedInvoice?: { id: string; invoice_number: string; invoice_date: string };
  onSubmit: (params: {
    tenantId: string;
    customerId: string;
    orderId: string;
    issueType: 'order_linked';
    invoiceId?: string;
    referenceInvoiceNumber?: string;
    referenceInvoiceDate?: string;
    accountingReasonCode: AccountingReasonCode;
    isInterState: boolean;
    placeOfSupplyCode: string;
    category: Issue['category'];
    description: string;
    items: {
      product_id: string;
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

export function OrderComplaintModal({
  open,
  onClose,
  order,
  supplier,
  customer,
  linkedInvoice,
  onSubmit,
}: OrderComplaintModalProps) {
  const [category, setCategory] = useState<Issue['category']>('damaged_product');
  const [description, setDescription] = useState('');
  const [evidence, setEvidence] = useState<string[]>([]);
  const [lineState, setLineState] = useState<Record<string, SelectedLineState>>({});

  useEffect(() => {
    if (!order || !open) return;
    const next: Record<string, SelectedLineState> = {};
    order.items.forEach((it, idx) => {
      const eligible = it.delivered_qty > 0 ? it.delivered_qty : it.ordered_qty;
      next[it.id] = {
        selected: idx === 0,
        qty: String(Math.min(1, eligible)),
      };
    });
    setLineState(next);
    setCategory('damaged_product');
    setDescription('');
    setEvidence([]);
  }, [order, open]);

  const isInterState = Boolean(supplier.state_code && customer.state_code && supplier.state_code !== customer.state_code);
  const accountingReasonCode = CATEGORY_TO_REASON[category];

  const summary = useMemo(() => {
    if (!order) return { selectedCount: 0, subtotal: 0, tax: 0, total: 0, cgst: 0, sgst: 0, igst: 0 };
    let selectedCount = 0;
    let subtotal = 0;
    let tax = 0;
    for (const it of order.items) {
      const st = lineState[it.id];
      if (!st?.selected) continue;
      const q = Math.max(0, Number(st.qty) || 0);
      if (q <= 0) continue;
      selectedCount += 1;
      const lineSub = Math.round(q * it.unit_rate * 100) / 100;
      const lineTax = Math.round(lineSub * (it.gst_rate_pct / 100) * 100) / 100;
      subtotal = Math.round((subtotal + lineSub) * 100) / 100;
      tax = Math.round((tax + lineTax) * 100) / 100;
    }
    const cgst = isInterState ? 0 : Math.round((tax / 2) * 100) / 100;
    const sgst = isInterState ? 0 : Math.round((tax - cgst) * 100) / 100;
    const igst = isInterState ? tax : 0;
    return {
      selectedCount,
      subtotal,
      tax,
      cgst,
      sgst,
      igst,
      total: Math.round((subtotal + tax) * 100) / 100,
    };
  }, [order, lineState, isInterState]);

  if (!order) return null;

  const allSelected = order.items.length > 0 && order.items.every((it) => lineState[it.id]?.selected);

  const toggleAll = () => {
    const nextVal = !allSelected;
    const next: Record<string, SelectedLineState> = {};
    order.items.forEach((it) => {
      const eligible = it.delivered_qty > 0 ? it.delivered_qty : it.ordered_qty;
      next[it.id] = {
        selected: nextVal,
        qty: lineState[it.id]?.qty || String(Math.min(1, eligible)),
      };
    });
    setLineState(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenItems = order.items
      .filter((it) => lineState[it.id]?.selected)
      .map((it) => {
        const eligible = it.delivered_qty > 0 ? it.delivered_qty : it.ordered_qty;
        const qty = Number(lineState[it.id]?.qty) || 0;
        return { it, eligible, qty };
      });

    if (chosenItems.length === 0) {
      toast.error('Please select at least one product from this order.');
      return;
    }

    for (const row of chosenItems) {
      if (row.qty <= 0 || row.qty > row.eligible) {
        toast.error(`Claimed qty for "${row.it.product_name_snapshot}" must be between 0.01 and ${formatQty(row.eligible)} ${row.it.unit_code}.`);
        return;
      }
    }

    const res = onSubmit({
      tenantId: supplier.id,
      customerId: customer.id,
      orderId: order.id,
      issueType: 'order_linked',
      invoiceId: linkedInvoice?.id,
      referenceInvoiceNumber: linkedInvoice?.invoice_number,
      referenceInvoiceDate: linkedInvoice?.invoice_date,
      accountingReasonCode,
      isInterState,
      placeOfSupplyCode: customer.state_code,
      category,
      description: description.trim(),
      items: chosenItems.map(({ it, qty }) => ({
        product_id: it.product_id,
        description: it.product_name_snapshot,
        hsn_sac_code: it.hsn_sac_code,
        unit_code: it.unit_code,
        claimed_qty: qty,
        unit_rate: it.unit_rate,
        gst_rate_pct: it.gst_rate_pct,
      })),
      evidenceUrls: evidence,
    });

    if (!res.ok) {
      toast.error(res.error ?? 'Could not submit complaint.');
      return;
    }
    toast.success(`Complaint ${res.issue?.issue_number} submitted for ${chosenItems.length} product(s)!`);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Submit Complaint — ${order.order_number}`}
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Header meta bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2.5 text-xs">
          <div className="space-y-0.5">
            <p className="font-semibold text-[#0F172A]">{supplier.name}</p>
            <p className="text-[#64748B]">
              Delivery: {formatDateIN(order.delivery_date)}
              {linkedInvoice ? ` • Inv: ${linkedInvoice.invoice_number}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="info">Order-Linked Claim</Badge>
            <Badge variant="default" className="text-[10px]">
              {REASON_LABELS[accountingReasonCode]}
            </Badge>
          </div>
        </div>

        {/* Category */}
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label>Complaint Category</Label>
            <Select value={category} onChange={(e) => setCategory(e.target.value as Issue['category'])}>
              <option value="damaged_product">Damaged Product</option>
              <option value="missing_product">Missing Product</option>
              <option value="wrong_product">Wrong Product</option>
              <option value="short_quantity">Short Quantity</option>
              <option value="poor_quality">Poor Quality</option>
              <option value="pricing_issue">Pricing Issue</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <div className="flex items-end">
            <div className="w-full rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-[#14532D] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>
                Tax Mode: <strong>{isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST + SGST)'}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Multi-product selector */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Label className="mb-0">Select Affected Product(s) in This Order</Label>
              <Badge variant={summary.selectedCount > 0 ? 'success' : 'warning'} className="text-[10px]">
                {summary.selectedCount} of {order.items.length} selected
              </Badge>
            </div>
            <button
              type="button"
              onClick={toggleAll}
              className="text-[11px] font-semibold text-[#15803D] hover:underline"
            >
              {allSelected ? 'Clear Selection' : 'Select All'}
            </button>
          </div>

          <div className="border border-[#E2E8F0] rounded-xl overflow-hidden divide-y divide-[#E2E8F0] max-h-64 overflow-y-auto">
            {order.items.map((it) => {
              const eligible = it.delivered_qty > 0 ? it.delivered_qty : it.ordered_qty;
              const st = lineState[it.id] ?? { selected: false, qty: '1' };
              const q = st.selected ? Math.max(0, Number(st.qty) || 0) : 0;
              const lineSub = Math.round(q * it.unit_rate * 100) / 100;
              const lineTax = Math.round(lineSub * (it.gst_rate_pct / 100) * 100) / 100;
              const lineTotal = Math.round((lineSub + lineTax) * 100) / 100;

              return (
                <div
                  key={it.id}
                  className={`p-3 flex flex-wrap items-center justify-between gap-3 transition-colors text-xs ${
                    st.selected ? 'bg-emerald-50/40' : 'bg-white hover:bg-[#F8FAFC]'
                  }`}
                >
                  <label className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={st.selected}
                      onChange={(e) =>
                        setLineState((prev) => ({
                          ...prev,
                          [it.id]: {
                            selected: e.target.checked,
                            qty: prev[it.id]?.qty || String(Math.min(1, eligible)),
                          },
                        }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#15803D]"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] truncate">{it.product_name_snapshot}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {it.delivered_qty > 0
                          ? `Delivered: ${formatQty(it.delivered_qty)} ${it.unit_code}`
                          : `Ordered: ${formatQty(it.ordered_qty)} ${it.unit_code}`}
                        {' • '}
                        {formatINR(it.unit_rate)}/{it.unit_code}
                        {it.gst_rate_pct > 0 ? ` • GST ${it.gst_rate_pct}%` : ' • GST 0%'}
                        {it.hsn_sac_code ? ` • HSN ${it.hsn_sac_code}` : ''}
                      </p>
                    </div>
                  </label>

                  {st.selected && (
                    <div className="flex items-center gap-3 shrink-0">
                      <div>
                        <span className="block text-[10px] text-[#64748B]">Claim Qty (max {formatQty(eligible)})</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max={eligible}
                          value={st.qty}
                          onChange={(e) =>
                            setLineState((prev) => ({
                              ...prev,
                              [it.id]: { ...st, qty: e.target.value },
                            }))
                          }
                          aria-label={`Claimed quantity for ${it.product_name_snapshot}`}
                          className="w-24 h-8 px-2 text-right border border-[#15803D]/50 bg-white rounded-lg text-xs font-semibold tabular-nums"
                        />
                      </div>
                      <div className="w-24 text-right">
                        <span className="block text-[10px] text-[#64748B]">Est. Claim</span>
                        <span className="font-bold text-[#15803D] tabular-nums">{formatINR(lineTotal)}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Description */}
        <div>
          <Label>Issue Description</Label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            required
            placeholder="Describe the damage, shortage, or quality issue clearly..."
            className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
          />
        </div>

        {/* Evidence upload */}
        <div className="space-y-2">
          <Label>Evidence Photos (Optional)</Label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-medium text-[#475569] cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5 text-[#15803D]" />
              Add Photo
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
              <div key={idx} className="relative group w-12 h-12 rounded-lg overflow-hidden border border-[#E2E8F0]">
                <img src={src} alt={`Evidence ${idx + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setEvidence((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                  aria-label="Remove photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Summary footer */}
        <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 text-[#14532D]">
            <p className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
              Auto Credit Note on Supplier Approval
            </p>
            <p className="text-[11px] text-[#166534]">
              Taxable: {formatINR(summary.subtotal)}
              {isInterState
                ? ` • IGST: ${formatINR(summary.igst)}`
                : ` • CGST: ${formatINR(summary.cgst)} • SGST: ${formatINR(summary.sgst)}`}
            </p>
          </div>
          <div className="text-right">
            <span className="block text-[10px] uppercase tracking-wide text-[#166534] font-semibold">
              Estimated Claim Total
            </span>
            <span className="text-lg font-bold text-[#15803D] tabular-nums">{formatINR(summary.total)}</span>
          </div>
        </div>

        {summary.selectedCount === 0 && (
          <p className="text-[11px] text-[#B45309] inline-flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Select at least one product to enable submission.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={summary.selectedCount === 0}>
            Submit Complaint
          </Button>
        </div>
      </form>
    </Modal>
  );
}
