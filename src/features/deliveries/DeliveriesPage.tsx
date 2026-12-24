import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, FileDown, ShieldCheck, Truck } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { Order } from '@/types/database';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { downloadChallanPDF } from '@/services/documents';
import { getPlanFeatures } from '@/utils/planFeatures';
import { toast } from 'sonner';

export function DeliveriesPage() {
  const {
    session,
    orders,
    deliveries,
    customers,
    sites,
    tenants,
    businessSettings,
    subscriptions,
    plans,
    recordDelivery,
    updateOrderStatus,
  } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const settings = businessSettings.find((b) => b.tenant_id === tenantId);
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan);

  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [finalizingOrder, setFinalizingOrder] = useState<Order | null>(null);
  const [finalizeRemark, setFinalizeRemark] = useState('');
  const [qtyMap, setQtyMap] = useState<Record<string, string>>({});
  const [receiverName, setReceiverName] = useState('');
  const [showRates, setShowRates] = useState(false);
  const [podConfirmed, setPodConfirmed] = useState(false);
  const [podSignatureName, setPodSignatureName] = useState('');
  const [podPhotoUrl, setPodPhotoUrl] = useState<string>('');
  const [podRemarks, setPodRemarks] = useState('');

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.tenant_id === tenantId && ['accepted', 'processing', 'partially_delivered'].includes(o.status)),
    [orders, tenantId]
  );

  const tDeliveries = useMemo(() => deliveries.filter((d) => d.tenant_id === tenantId), [deliveries, tenantId]);

  const openDeliverModal = (o: Order) => {
    const init: Record<string, string> = {};
    o.items.forEach((it) => {
      init[it.id] = String(Math.max(0, it.ordered_qty - it.delivered_qty));
    });
    setQtyMap(init);
    setReceiverName('');
    setPodConfirmed(planFeatures.digitalPod);
    setPodSignatureName('');
    setPodPhotoUrl('');
    setPodRemarks('');
    setActiveOrder(o);
  };

  const handlePodPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Please upload a POD photo smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPodPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRecordDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    const res = recordDelivery({
      tenantId,
      orderId: activeOrder.id,
      items: activeOrder.items.map((it) => ({
        order_item_id: it.id,
        delivered_qty: Number(qtyMap[it.id]) || 0,
      })),
      deliveryDate: new Date().toISOString().slice(0, 10),
      receiverName,
      remarks: podRemarks.trim() || undefined,
      generateChallan: true,
      challanShowRates: showRates,
      podConfirmed: planFeatures.digitalPod ? podConfirmed : false,
      podSignatureName: planFeatures.digitalPod ? podSignatureName || receiverName : undefined,
      podPhotoUrl: planFeatures.digitalPod ? podPhotoUrl || undefined : undefined,
      idempotencyKey: `del_${activeOrder.id}_${Date.now()}`,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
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
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1 h-10" onClick={() => openDeliverModal(o)}>
                    <Truck className="w-3.5 h-3.5" /> Record Delivery
                  </Button>
                  {o.status === 'partially_delivered' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-10 border-[#15803D]/40 text-[#15803D] hover:bg-emerald-50"
                      onClick={() => {
                        setFinalizeRemark('');
                        setFinalizingOrder(o);
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Finalize
                    </Button>
                  )}
                </div>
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
                      <div className="inline-flex items-center justify-end gap-2">
                        {o.status === 'partially_delivered' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-[#15803D]/40 text-[#15803D] hover:bg-emerald-50"
                            onClick={() => {
                              setFinalizeRemark('');
                              setFinalizingOrder(o);
                            }}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Finalize
                          </Button>
                        )}
                        <Button size="sm" onClick={() => openDeliverModal(o)}>
                          <Truck className="w-3.5 h-3.5" /> Record Delivery
                        </Button>
                      </div>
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
                  {
                    label: 'POD',
                    value: d.pod_confirmed ? (
                      <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Verified{d.pod_signature_name ? ` (${d.pod_signature_name})` : ''}
                      </span>
                    ) : (
                      <span className="text-[#94A3B8]">Pending</span>
                    ),
                  },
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
                <th className="px-4 py-3 font-semibold">POD</th>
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
                    <td className="px-4 py-3">
                      {d.pod_confirmed ? (
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3 mr-1 inline" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge variant="neutral">—</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3"><Badge variant={d.billing_status === 'billed' ? 'success' : 'warning'}>{d.billing_status}</Badge></td>
                    <td className="px-4 py-3 text-right">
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

      <Modal open={Boolean(activeOrder)} onClose={() => setActiveOrder(null)} title={`Record Delivery — ${activeOrder?.order_number}`} maxWidth="max-w-2xl">
        {activeOrder && (
          <form onSubmit={handleRecordDelivery} className="space-y-4">
            <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Ordered</th>
                    <th className="px-3 py-2 text-right">Prev Del</th>
                    <th className="px-3 py-2 text-right">Remaining</th>
                    <th className="px-3 py-2 text-right">Deliver Now</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {activeOrder.items.map((it) => {
                    const rem = Math.max(0, it.ordered_qty - it.delivered_qty);
                    return (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-medium">{it.product_name_snapshot} ({it.unit_code})</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.ordered_qty)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.delivered_qty)}</td>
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
                        <td className="px-3 py-2 text-right tabular-nums">{formatINR(it.unit_rate)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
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

            {planFeatures.digitalPod ? (
              <div className="p-3.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4]/60 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
                    <ShieldCheck className="w-4 h-4 text-[#15803D]" /> Digital Proof of Delivery (POD)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={podConfirmed}
                      onChange={(e) => setPodConfirmed(e.target.checked)}
                      className="accent-[#15803D]"
                    />
                    Confirm POD
                  </label>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Receiver Sign-off Name</Label>
                    <Input
                      value={podSignatureName}
                      onChange={(e) => setPodSignatureName(e.target.value)}
                      placeholder="Type receiver name as e-sign"
                    />
                  </div>
                  <div>
                    <Label>POD Photo (optional, max 2 MB)</Label>
                    <label className="flex items-center justify-center gap-2 h-9 px-3 border border-dashed border-[#86EFAC] bg-white rounded-md text-xs text-[#15803D] cursor-pointer hover:bg-[#F0FDF4]">
                      <Camera className="w-3.5 h-3.5" />
                      {podPhotoUrl ? 'Photo Attached (Change)' : 'Upload / Capture Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={handlePodPhotoChange}
                      />
                    </label>
                  </div>
                </div>
                {podPhotoUrl && (
                  <div className="flex items-center gap-3">
                    <img
                      src={podPhotoUrl}
                      alt="POD Preview"
                      className="h-14 w-14 rounded-md object-cover border border-[#BBF7D0]"
                    />
                    <button
                      type="button"
                      onClick={() => setPodPhotoUrl('')}
                      className="text-xs text-[#DC2626] hover:underline"
                    >
                      Remove photo
                    </button>
                  </div>
                )}
                <div>
                  <Label>Delivery / POD Remarks</Label>
                  <Input
                    value={podRemarks}
                    onChange={(e) => setPodRemarks(e.target.value)}
                    placeholder="e.g., Received in good condition at kitchen gate"
                  />
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[11px] text-[#64748B]">
                Digital Proof of Delivery (POD) is currently disabled for your plan by the platform administrator.
              </div>
            )}
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setActiveOrder(null)}>Cancel</Button>
              <Button type="submit">Confirm Delivery & Generate Challan</Button>
            </div>
          </form>
        )}
      </Modal>
      <Modal
        open={Boolean(finalizingOrder)}
        onClose={() => setFinalizingOrder(null)}
        title={`Finalize Delivery — ${finalizingOrder?.order_number ?? ''}`}
        maxWidth="max-w-lg"
      >
        {finalizingOrder && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const res = updateOrderStatus(
                tenantId,
                finalizingOrder.id,
                'delivered',
                finalizeRemark.trim() || undefined
              );
              if (!res.ok) {
                toast.error(res.error ?? 'Could not finalize order.');
                return;
              }
              toast.success(`Order ${finalizingOrder.order_number} marked as Delivered (finalized)!`);
              setFinalizingOrder(null);
            }}
            className="space-y-4 text-xs"
          >
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[#92400E]">
              This will mark this <strong>Partially Delivered</strong> order as <strong>Delivered</strong> with the already-recorded quantities and release any remaining reserved credit. The Buyer Portal will update immediately.
            </p>

            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Ordered</th>
                    <th className="px-3 py-2 text-right">Delivered</th>
                    <th className="px-3 py-2 text-right">Short</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {finalizingOrder.items.map((it) => {
                    const short = Math.max(0, it.ordered_qty - it.delivered_qty);
                    return (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-medium text-[#0F172A]">{it.product_name_snapshot}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.ordered_qty)} {it.unit_code}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-[#15803D] font-semibold">{formatQty(it.delivered_qty)} {it.unit_code}</td>
                        <td className={`px-3 py-2 text-right tabular-nums ${short > 0 ? 'text-[#B45309] font-semibold' : 'text-[#64748B]'}`}>
                          {formatQty(short)} {it.unit_code}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div>
              <Label>Finalization Note (Optional)</Label>
              <Input
                value={finalizeRemark}
                onChange={(e) => setFinalizeRemark(e.target.value)}
                placeholder="e.g. Short supply closed as per buyer confirmation"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setFinalizingOrder(null)}>
                Cancel
              </Button>
              <Button type="submit">
                <CheckCircle2 className="w-3.5 h-3.5" /> Finalize as Delivered
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

