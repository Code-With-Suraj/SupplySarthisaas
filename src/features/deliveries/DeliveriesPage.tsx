import React, { useMemo, useState } from 'react';
import { Camera, FileDown, Truck } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { useAdvancedStore } from '@/services/advancedStore';
import { Delivery, Order } from '@/types/database';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { downloadChallanPDF } from '@/services/documents';
import { getPlanFeatures } from '@/utils/planFeatures';
import { DeliveryProofModal } from './DeliveryProofModal';
import { toast } from 'sonner';

const RATE_CHANGE_REASONS = [
  'Market rate change',
  'Purchase rate change',
  'Customer negotiation',
  'Contract revision',
  'Quality adjustment',
  'Promotional discount',
  'Correction',
  'Other',
];

export function DeliveriesPage() {
  const { session, orders, deliveries, customers, sites, tenants, plans, subscriptions, inventoryItems, businessSettings, recordDelivery } = useAppStore();
  const { deliveryProofs, recordRateHistory } = useAdvancedStore();
  const settings = businessSettings.find((b) => b.tenant_id === (session?.activeTenantId ?? 'ten-fresh-basket'));
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan);

  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [podDelivery, setPodDelivery] = useState<Delivery | null>(null);
  const [qtyMap, setQtyMap] = useState<Record<string, string>>({});
  const [rateMap, setRateMap] = useState<Record<string, string>>({});
  const [rateReason, setRateReason] = useState(RATE_CHANGE_REASONS[0]);
  const [receiverName, setReceiverName] = useState('');
  const [showRates, setShowRates] = useState(false);

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.tenant_id === tenantId && ['accepted', 'processing', 'partially_delivered'].includes(o.status)),
    [orders, tenantId]
  );

  const tDeliveries = useMemo(() => deliveries.filter((d) => d.tenant_id === tenantId), [deliveries, tenantId]);

  const openDeliverModal = (o: Order) => {
    const init: Record<string, string> = {};
    const rInit: Record<string, string> = {};
    o.items.forEach((it) => {
      init[it.id] = String(Math.max(0, it.ordered_qty - it.delivered_qty));
      rInit[it.id] = String(it.unit_rate);
    });
    setQtyMap(init);
    setRateMap(rInit);
    setRateReason(RATE_CHANGE_REASONS[0]);
    setReceiverName('');
    setActiveOrder(o);
  };

  const hasRateChanges = activeOrder
    ? activeOrder.items.some((it) => Number(rateMap[it.id] ?? it.unit_rate) !== it.unit_rate)
    : false;

  const handleRecordDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    if (hasRateChanges && !planFeatures.deliveryRateOverride) {
      toast.error('Delivery time rate override is not enabled on your plan.');
      return;
    }
    const res = recordDelivery({
      tenantId,
      orderId: activeOrder.id,
      items: activeOrder.items.map((it) => {
        const nextRate = Number(rateMap[it.id] ?? it.unit_rate);
        return {
          order_item_id: it.id,
          delivered_qty: Number(qtyMap[it.id]) || 0,
          billing_rate: Number.isFinite(nextRate) && nextRate >= 0 ? nextRate : it.unit_rate,
          rate_change_reason: nextRate !== it.unit_rate ? rateReason : undefined,
        };
      }),
      deliveryDate: new Date().toISOString().slice(0, 10),
      receiverName,
      generateChallan: true,
      challanShowRates: showRates || hasRateChanges,
      idempotencyKey: `del_${activeOrder.id}_${Date.now()}`,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    // Audit every changed delivery rate
    res.delivery?.items.forEach((di) => {
      if (di.billing_rate !== di.original_rate) {
        recordRateHistory({
          tenant_id: tenantId,
          delivery_id: res.delivery!.id,
          delivery_item_id: di.id,
          product_name: di.product_name,
          original_rate: di.original_rate,
          previous_rate: di.original_rate,
          revised_rate: di.billing_rate,
          reason: rateReason,
          approval_status: 'approved',
          changed_by_name: session?.user.full_name ?? 'Supplier',
        });
      }
    });
    toast.success(`Delivery recorded & Challan ${res.delivery?.challan_number} generated`);
    setActiveOrder(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Delivery Management</h1>
        <p className="text-xs text-[#64748B]">Record partial or full deliveries and generate delivery challans</p>
      </div>

      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] font-semibold text-sm">Orders Pending Delivery ({pendingOrders.length})</div>
        <div className="md:hidden divide-y divide-[#E2E8F0]">
          {pendingOrders.slice(0, 20).map((o) => {
            const cust = customers.find((c) => c.id === o.customer_id);
            const site = sites.find((s) => s.id === o.site_id);
            return (
              <div key={o.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F172A] truncate">{cust?.business_name}</p>
                    <p className="text-xs text-[#64748B] truncate">{o.order_number} • {site?.site_name} • {formatDateIN(o.delivery_date)}</p>
                  </div>
                  <MobileStatusBadge status={o.status} />
                </div>
                <Button size="sm" className="w-full h-10" onClick={() => openDeliverModal(o)}>
                  <Truck className="w-3.5 h-3.5" /> Record Delivery
                </Button>
              </div>
            );
          })}
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Order #</th>
                <th className="px-4 py-3 font-semibold">Customer & Site</th>
                <th className="px-4 py-3 font-semibold">Delivery Date</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pendingOrders.slice(0, 20).map((o) => {
                const cust = customers.find((c) => c.id === o.customer_id);
                const site = sites.find((s) => s.id === o.site_id);
                return (
                  <tr key={o.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium">{o.order_number}</td>
                    <td className="px-4 py-3">{cust?.business_name} • <span className="text-[#64748B]">{site?.site_name}</span></td>
                    <td className="px-4 py-3">{formatDateIN(o.delivery_date)}</td>
                    <td className="px-4 py-3"><Badge variant="info">{o.status.replace('_', ' ')}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" onClick={() => openDeliverModal(o)}>
                        <Truck className="w-3.5 h-3.5" /> Record Delivery
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] font-semibold text-sm">Recent Deliveries ({tDeliveries.length})</div>
        <div className="md:hidden p-3 space-y-3 bg-[#F8FAFC]">
          {tDeliveries.slice(0, 25).map((d) => {
            const cust = customers.find((c) => c.id === d.customer_id)!;
            const site = sites.find((s) => s.id === d.site_id);
            return (
              <MobileDataCard
                key={d.id}
                title={cust?.business_name ?? 'Customer'}
                subtitle={`${d.challan_number ?? 'No Challan'} • ${formatDateIN(d.delivery_date)}`}
                badge={<MobileStatusBadge status={d.billing_status} />}
                fields={[
                  { label: 'Order Ref', value: d.order_number },
                  { label: 'Site', value: site?.site_name ?? '—' },
                ]}
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full h-9"
                    onClick={() => downloadChallanPDF({ delivery: d, tenant, customer: cust, site, settings, showRates: Boolean(d.challan_show_rates) })}
                  >
                    <FileDown className="w-3.5 h-3.5" /> Download Challan PDF
                  </Button>
                }
              />
            );
          })}
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Challan #</th>
                <th className="px-4 py-3 font-semibold">Order Ref</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Billing</th>
                <th className="px-4 py-3 font-semibold text-right">Challan PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tDeliveries.slice(0, 25).map((d) => {
                const cust = customers.find((c) => c.id === d.customer_id)!;
                const site = sites.find((s) => s.id === d.site_id);
                return (
                  <tr key={d.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium">{d.challan_number ?? '—'}</td>
                    <td className="px-4 py-3 font-mono">{d.order_number}</td>
                    <td className="px-4 py-3">{cust?.business_name} ({site?.site_name})</td>
                    <td className="px-4 py-3">{formatDateIN(d.delivery_date)}</td>
                    <td className="px-4 py-3"><Badge variant={d.billing_status === 'billed' ? 'success' : 'warning'}>{d.billing_status}</Badge></td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      {planFeatures.digitalPod && (
                        <Button size="sm" variant="outline" onClick={() => setPodDelivery(d)}>
                          <Camera className="w-3.5 h-3.5" /> {deliveryProofs.some((p) => p.delivery_id === d.id) ? 'POD ✓' : 'POD'}
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadChallanPDF({ delivery: d, tenant, customer: cust, site, settings, showRates: Boolean(d.challan_show_rates) })}
                      >
                        <FileDown className="w-3.5 h-3.5" /> PDF
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={Boolean(activeOrder)} onClose={() => setActiveOrder(null)} title={`Record Delivery — ${activeOrder?.order_number}`} maxWidth="max-w-3xl">
        {activeOrder && (
          <form onSubmit={handleRecordDelivery} className="space-y-4">
            <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Ordered</th>
                    <th className="px-3 py-2 text-right">Remaining</th>
                    <th className="px-3 py-2 text-right">Deliver Now</th>
                    <th className="px-3 py-2 text-right">Order Rate</th>
                    <th className="px-3 py-2 text-right">Final Rate</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {activeOrder.items.map((it) => {
                    const rem = Math.max(0, it.ordered_qty - it.delivered_qty);
                    const qty = Number(qtyMap[it.id]) || 0;
                    const finalRate = Number(rateMap[it.id] ?? it.unit_rate);
                    const invCost = inventoryItems.find((x) => x.tenant_id === tenantId && x.product_id === it.product_id)?.avg_cost ?? 0;
                    const belowCost = invCost > 0 && finalRate < invCost;
                    const changed = finalRate !== it.unit_rate;
                    return (
                      <tr key={it.id} className={belowCost ? 'bg-red-50/50' : changed ? 'bg-amber-50/50' : ''}>
                        <td className="px-3 py-2 font-medium">
                          {it.product_name_snapshot} ({it.unit_code})
                          {belowCost && <span className="block text-[10px] text-[#DC2626]">Below cost ({formatINR(invCost)})</span>}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.ordered_qty)}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatQty(rem)}</td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max={rem}
                            value={qtyMap[it.id] ?? '0'}
                            onChange={(e) => setQtyMap({ ...qtyMap, [it.id]: e.target.value })}
                            className="w-20 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs tabular-nums"
                          />
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-[#64748B]">{formatINR(it.unit_rate)}</td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            disabled={!planFeatures.deliveryRateOverride}
                            value={rateMap[it.id] ?? String(it.unit_rate)}
                            onChange={(e) => setRateMap({ ...rateMap, [it.id]: e.target.value })}
                            className="w-20 h-7 px-2 text-right border border-[#CBD5E1] rounded text-xs tabular-nums disabled:bg-[#F1F5F9]"
                          />
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatINR(qty * finalRate)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {hasRateChanges && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 grid sm:grid-cols-2 gap-3 items-center">
                <p className="text-xs text-amber-900 font-medium">
                  Rate adjusted for this delivery only. Original order &amp; master rates remain unchanged.
                </p>
                <div>
                  <Label>Reason for Rate Change *</Label>
                  <Select value={rateReason} onChange={(e) => setRateReason(e.target.value)}>
                    {RATE_CHANGE_REASONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </Select>
                </div>
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Receiver Name</Label>
                <Input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="Site supervisor name" />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={showRates} onChange={(e) => setShowRates(e.target.checked)} />
                  Include rates on Delivery Challan
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setActiveOrder(null)}>Cancel</Button>
              <Button type="submit">Confirm Delivery &amp; Generate Challan</Button>
            </div>
          </form>
        )}
      </Modal>

      <DeliveryProofModal
        open={Boolean(podDelivery)}
        onClose={() => setPodDelivery(null)}
        delivery={podDelivery}
      />
    </div>
  );
}

