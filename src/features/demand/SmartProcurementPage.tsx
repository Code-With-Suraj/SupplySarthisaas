import { useMemo, useState } from 'react';
import {
  Download,
  FileDown,
  RotateCcw,
  Save,
  Share2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useAppStore } from '@/services/engine';
import { useAdvancedStore } from '@/services/advancedStore';
import { computeSmartProcurement, getBusinessDate } from '@/services/advancedRules';
import {
  buildWhatsAppProcurementSegments,
  generateProcurementPDF,
  ProcurementPdfFormat,
} from '@/services/advancedDocuments';
import { exportToExcel } from '@/services/documents';
import { ProcurementPlanItem } from '@/types/database';
import { formatINR, formatQty, round2 } from '@/utils/formatters';
import { getPlanFeatures } from '@/utils/planFeatures';
import { toast } from 'sonner';

export function SmartProcurementPage() {
  const {
    session,
    tenants,
    plans,
    subscriptions,
    orders,
    products,
    inventoryItems,
    purchaseOrders,
    vendors,
  } = useAppStore();
  const { saveProcurementPlan } = useAdvancedStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const sub = subscriptions.find((s) => s.tenant_id === tenantId);
  const plan = plans.find((p) => p.code === sub?.plan_code);
  const features = getPlanFeatures(sub?.plan_code, plan);

  const [deliveryDate, setDeliveryDate] = useState(getBusinessDate(1));
  const [useAllDates, setUseAllDates] = useState(false);
  const [includePending, setIncludePending] = useState(false);
  const [safetyPct, setSafetyPct] = useState(0);
  const [wastagePct, setWastagePct] = useState(0);
  const [pdfFormat, setPdfFormat] = useState<ProcurementPdfFormat>('detailed');
  const [overrides, setOverrides] = useState<Record<string, Partial<ProcurementPlanItem>>>({});

  const tVendors = useMemo(() => vendors.filter((v) => v.tenant_id === tenantId), [vendors, tenantId]);

  const calc = useMemo(
    () =>
      computeSmartProcurement({
        orders: orders.filter((o) => o.tenant_id === tenantId),
        products: products.filter((p) => p.tenant_id === tenantId),
        inventoryItems: inventoryItems.filter((i) => i.tenant_id === tenantId),
        purchaseOrders: purchaseOrders.filter((p) => p.tenant_id === tenantId),
        vendors: tVendors,
        deliveryDate: useAllDates ? undefined : deliveryDate,
        includePendingOrders: includePending,
        defaultSafetyStockPct: safetyPct,
        defaultWastagePct: wastagePct,
      }),
    [orders, products, inventoryItems, purchaseOrders, tVendors, tenantId, useAllDates, deliveryDate, includePending, safetyPct, wastagePct]
  );

  const mergedItems: ProcurementPlanItem[] = useMemo(() => {
    return calc.items.map((it) => {
      const ov = overrides[it.product_id];
      if (!ov) return it;
      const finalQty = ov.final_qty ?? it.final_qty;
      const rate = ov.estimated_rate ?? it.estimated_rate;
      const vendorId = ov.vendor_id ?? it.vendor_id;
      const vendor = tVendors.find((v) => v.id === vendorId);
      return {
        ...it,
        ...ov,
        final_qty: finalQty,
        estimated_rate: rate,
        estimated_amount: round2(finalQty * rate),
        vendor_id: vendorId,
        vendor_name: vendor?.business_name ?? it.vendor_name,
        has_missing_rate: finalQty > 0 && rate <= 0,
      };
    });
  }, [calc.items, overrides, tVendors]);

  if (!features.smartProcurement) {
    return (
      <PlanUpgradeGate
        featureName="Smart Procurement Planning"
        description="Know exactly how much stock you need to purchase for tomorrow's deliveries after deducting usable stock & confirmed incoming POs — with print-ready Mandi & Vendor PDFs."
        requiredPlans="Growth & Business"
        currentPlanCode={sub?.plan_code}
      />
    );
  }

  const activeItems = mergedItems.filter((i) => !i.is_excluded);
  const toPurchase = activeItems.filter((i) => i.final_qty > 0);
  const alreadyAvailable = activeItems.filter((i) => i.final_qty <= 0);
  const missingRates = toPurchase.filter((i) => i.estimated_rate <= 0).length;
  const estPurchaseValue = round2(toPurchase.reduce((s, i) => s + i.final_qty * i.estimated_rate, 0));
  const planNumber = `PP-${deliveryDate.replace(/-/g, '')}`;

  const handleSaveDraft = () => {
    saveProcurementPlan({
      id: `pp-${deliveryDate}-${tenantId}`,
      tenant_id: tenantId,
      plan_number: planNumber,
      delivery_date: deliveryDate,
      status: 'draft',
      include_pending_orders: includePending,
      total_orders: calc.totalOrders,
      total_customers: calc.totalCustomers,
      total_products: activeItems.length,
      items_to_purchase: toPurchase.length,
      estimated_amount: estPurchaseValue,
      items: mergedItems,
      created_at: new Date().toISOString(),
    });
    toast.success(`Procurement plan ${planNumber} saved as draft.`);
  };

  const handlePdf = () => {
    if (!features.procurementPdf) {
      toast.error('Professional Procurement PDF requires Growth or Business plan.');
      return;
    }
    generateProcurementPDF({
      tenant,
      planNumber,
      deliveryDate,
      status: 'DRAFT',
      items: mergedItems,
      totalOrders: calc.totalOrders,
      totalCustomers: calc.totalCustomers,
      format: pdfFormat,
      preparedBy: session?.user.full_name,
    });
    toast.success(`Generated ${pdfFormat} Procurement PDF.`);
  };

  const handleWhatsAppShare = () => {
    const segments = buildWhatsAppProcurementSegments({
      title: `Daily Procurement Plan (${planNumber})`,
      deliveryDate,
      items: mergedItems,
    });
    if (segments.length > 1) {
      toast.info(`Long list split into ${segments.length} WhatsApp parts. Opening Part 1 — download PDF for complete list.`);
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(segments[0])}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[#0F172A]">Smart Procurement</h1>
            <Badge variant="success">Kal kitna maal kharidna hai?</Badge>
          </div>
          <p className="text-xs text-[#64748B]">
            Net Requirement = (Remaining Confirmed Demand + Safety Stock + Wastage) − Usable Stock − Confirmed Incoming POs
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={pdfFormat} onChange={(e) => setPdfFormat(e.target.value as ProcurementPdfFormat)} className="h-8 text-xs w-44">
            <option value="detailed">Detailed Internal PDF</option>
            <option value="mandi">Simple Mandi List</option>
            <option value="vendor">Vendor-wise (No Rates)</option>
            <option value="category">Category-wise PDF</option>
            <option value="without_rates">Without Rates PDF</option>
            <option value="compact">Compact Mobile PDF</option>
          </Select>
          <Button size="sm" onClick={handlePdf}><FileDown className="w-3.5 h-3.5" /> Download PDF</Button>
          <Button size="sm" variant="outline" onClick={handleWhatsAppShare}><Share2 className="w-3.5 h-3.5" /> WhatsApp</Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              exportToExcel({
                filename: `Smart-Procurement-${deliveryDate}`,
                sheetName: 'Procurement',
                headers: ['Code', 'Product', 'Unit', 'Demand', 'Usable Stock', 'Incoming', 'Safety', 'Net Req', 'Final Qty', 'Est Rate', 'Est Amount', 'Vendor'],
                rows: mergedItems.map((i) => [
                  i.product_code,
                  i.product_name,
                  i.unit_code,
                  i.remaining_demand,
                  i.usable_stock,
                  i.incoming_qty,
                  i.safety_stock,
                  i.net_required_qty,
                  i.final_qty,
                  i.estimated_rate,
                  i.estimated_amount,
                  i.vendor_name ?? '',
                ]),
              })
            }
          >
            <Download className="w-3.5 h-3.5" /> Excel
          </Button>
          <Button size="sm" variant="outline" onClick={handleSaveDraft}><Save className="w-3.5 h-3.5" /> Save Draft</Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Today', offset: 0 },
            { label: 'Tomorrow', offset: 1 },
            { label: 'Day After', offset: 2 },
          ].map((preset) => (
            <Button
              key={preset.label}
              size="sm"
              variant={!useAllDates && deliveryDate === getBusinessDate(preset.offset) ? 'primary' : 'outline'}
              onClick={() => { setUseAllDates(false); setDeliveryDate(getBusinessDate(preset.offset)); }}
            >
              {preset.label}
            </Button>
          ))}
          <Button size="sm" variant={useAllDates ? 'primary' : 'outline'} onClick={() => setUseAllDates(true)}>
            All Open Dates
          </Button>
        </div>
        <div>
          <Label>Custom Date</Label>
          <Input type="date" value={deliveryDate} onChange={(e) => { setUseAllDates(false); setDeliveryDate(e.target.value); }} className="h-8 text-xs" />
        </div>
        <div className="w-24">
          <Label>Safety %</Label>
          <Input type="number" min="0" value={safetyPct} onChange={(e) => setSafetyPct(Number(e.target.value))} className="h-8 text-xs" />
        </div>
        <div className="w-24">
          <Label>Wastage %</Label>
          <Input type="number" min="0" value={wastagePct} onChange={(e) => setWastagePct(Number(e.target.value))} className="h-8 text-xs" />
        </div>
        <label className="inline-flex items-center gap-1.5 text-xs pb-1.5 cursor-pointer">
          <input type="checkbox" checked={includePending} onChange={(e) => setIncludePending(e.target.checked)} />
          Include Pending Orders ({calc.pendingOrdersCount})
        </label>
        {Object.keys(overrides).length > 0 && (
          <Button size="sm" variant="outline" onClick={() => setOverrides({})}>
            <RotateCcw className="w-3.5 h-3.5" /> Restore Calculated
          </Button>
        )}
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <Card className="p-3.5">
          <p className="text-[11px] text-[#64748B]">Confirmed Orders</p>
          <p className="text-xl font-bold text-[#0F172A] tabular-nums">{calc.totalOrders}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[#64748B]">Customers / Sites</p>
          <p className="text-xl font-bold text-[#0F172A] tabular-nums">{calc.totalCustomers} / {calc.totalSites}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[#64748B]">To Purchase</p>
          <p className="text-xl font-bold text-[#D97706] tabular-nums">{toPurchase.length}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[#64748B]">Already Available</p>
          <p className="text-xl font-bold text-[#15803D] tabular-nums">{alreadyAvailable.length}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[#64748B]">Est. Purchase Value</p>
          <p className="text-xl font-bold text-[#15803D] tabular-nums">{formatINR(estPurchaseValue)}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[#64748B]">Missing Rates</p>
          <p className={`text-xl font-bold tabular-nums ${missingRates > 0 ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>{missingRates}</p>
        </Card>
      </div>

      {/* Editable Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Product</th>
                <th className="px-3 py-2.5">Unit</th>
                <th className="px-3 py-2.5 text-right">Demand</th>
                <th className="px-3 py-2.5 text-right">Stock</th>
                <th className="px-3 py-2.5 text-right">Incoming</th>
                <th className="px-3 py-2.5 text-right">Net Req</th>
                <th className="px-3 py-2.5 text-right">Final Qty</th>
                <th className="px-3 py-2.5 text-right">Est. Rate</th>
                <th className="px-3 py-2.5 text-right">Est. Amount</th>
                <th className="px-3 py-2.5">Vendor</th>
                <th className="px-3 py-2.5">Remarks</th>
                <th className="px-3 py-2.5 text-center">Exclude</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {mergedItems.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-8 text-center text-[#64748B]">
                    No active demand found for the selected date. Try clicking <strong>All Open Dates</strong> or check Pending Orders.
                  </td>
                </tr>
              ) : (
                mergedItems.map((it, idx) => (
                  <tr key={it.product_id} className={it.is_excluded ? 'opacity-45 bg-[#F8FAFC]' : it.final_qty > 0 ? '' : 'bg-emerald-50/30'}>
                    <td className="px-3 py-2 tabular-nums">{idx + 1}</td>
                    <td className="px-3 py-2 font-medium text-[#0F172A]">{it.product_name}</td>
                    <td className="px-3 py-2">{it.unit_code}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.remaining_demand)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.usable_stock)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.incoming_qty)}</td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatQty(it.net_required_qty)}</td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={it.final_qty}
                        onChange={(e) => setOverrides((p) => ({ ...p, [it.product_id]: { ...p[it.product_id], final_qty: Number(e.target.value) } }))}
                        className="w-20 h-7 px-1.5 text-right border border-[#CBD5E1] rounded tabular-nums font-semibold"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={it.estimated_rate}
                        onChange={(e) => setOverrides((p) => ({ ...p, [it.product_id]: { ...p[it.product_id], estimated_rate: Number(e.target.value) } }))}
                        className="w-20 h-7 px-1.5 text-right border border-[#CBD5E1] rounded tabular-nums"
                      />
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatINR(it.estimated_amount)}</td>
                    <td className="px-3 py-2">
                      <select
                        value={it.vendor_id ?? ''}
                        onChange={(e) => setOverrides((p) => ({ ...p, [it.product_id]: { ...p[it.product_id], vendor_id: e.target.value } }))}
                        className="h-7 px-1.5 border border-[#CBD5E1] rounded text-[11px] max-w-[130px]"
                      >
                        <option value="">Select vendor</option>
                        {tVendors.map((v) => (
                          <option key={v.id} value={v.id}>{v.business_name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={it.remarks ?? ''}
                        onChange={(e) => setOverrides((p) => ({ ...p, [it.product_id]: { ...p[it.product_id], remarks: e.target.value } }))}
                        placeholder="Note"
                        className="w-24 h-7 px-1.5 border border-[#CBD5E1] rounded text-[11px]"
                      />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={it.is_excluded}
                        onChange={(e) => setOverrides((p) => ({ ...p, [it.product_id]: { ...p[it.product_id], is_excluded: e.target.checked } }))}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

