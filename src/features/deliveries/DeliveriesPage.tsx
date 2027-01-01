import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, FileDown, PackageCheck, ShieldAlert, ShieldCheck, Truck, Warehouse } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { Delivery, DeliveryItem, Order } from '@/types/database';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { downloadChallanPDF } from '@/services/documents';
import { getPlanFeatures } from '@/utils/planFeatures';
import { roleHasPermission } from '@/utils/rbac';
import { sbRecordWarehouseDispatch, sbVerifyDeliveryReturn } from '@/services/supabaseSync';
import { supabase } from '@/lib/supabase';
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
    inventoryItems,
    recordDelivery,
    updateOrderStatus,
    syncFromSupabase,
  } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const activeRole = session?.account.tenantMemberships?.find((m) => m.tenant_id === tenantId)?.role_code ?? 'read_only';
  const canManageDispatch = roleHasPermission(activeRole, 'manage_dispatch');
  const settings = businessSettings.find((b) => b.tenant_id === tenantId);
  const tenant = tenants.find((t) => t.id === tenantId)!;
  const activeSub = subscriptions.find((s) => s.tenant_id === tenantId);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);

  const [tab, setTab] = useState<'dispatch' | 'returns' | 'completed'>('dispatch');
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [dispatchOrder, setDispatchOrder] = useState<Order | null>(null);
  const [dispatchQtyMap, setDispatchQtyMap] = useState<Record<string, string>>({});
  const [dispatchRemarks, setDispatchRemarks] = useState('');
  const [dispatchSubmitting, setDispatchSubmitting] = useState(false);

  const [verifyItem, setVerifyItem] = useState<{ delivery: Delivery; item: DeliveryItem } | null>(null);
  const [verifyReturnQty, setVerifyReturnQty] = useState('');
  const [verifyWastageQty, setVerifyWastageQty] = useState('');
  const [verifyRemarks, setVerifyRemarks] = useState('');
  const [verifySubmitting, setVerifySubmitting] = useState(false);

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

  const pendingReturns = useMemo(() => {
    const rows: { delivery: Delivery; item: DeliveryItem }[] = [];
    for (const d of tDeliveries) {
      for (const it of d.items) {
        if (it.return_verification_status === 'pending' && (it.pending_return_qty ?? 0) > 0) {
          rows.push({ delivery: d, item: it });
        }
      }
    }
    return rows;
  }, [tDeliveries]);

  const openDispatchModal = (o: Order) => {
    const init: Record<string, string> = {};
    o.items.forEach((it) => {
      const rem = Math.max(0, it.ordered_qty - (it.dispatched_qty ?? 0));
      init[it.id] = String(rem);
    });
    setDispatchQtyMap(init);
    setDispatchRemarks('');
    setDispatchOrder(o);
  };

  const handleConfirmDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchOrder) return;
    const items = dispatchOrder.items
      .map((it) => ({
        order_item_id: it.id,
        dispatched_qty: Number(dispatchQtyMap[it.id]) || 0,
      }))
      .filter((x) => x.dispatched_qty > 0);
    if (items.length === 0) {
      toast.error('Please enter a dispatch quantity greater than 0.');
      return;
    }
    if (!supabase) {
      toast.error('Supabase connection is required for warehouse dispatch.');
      return;
    }
    setDispatchSubmitting(true);
    try {
      const res = await sbRecordWarehouseDispatch({
        tenantId,
        orderId: dispatchOrder.id,
        items,
        remarks: dispatchRemarks.trim() || undefined,
      });
      if (!res.ok) {
        toast.error(res.error ?? 'Failed to record warehouse dispatch.');
        return;
      }
      await syncFromSupabase(tenantId);
      toast.success(`Warehouse stock out recorded for ${dispatchOrder.order_number}`);
      setDispatchOrder(null);
    } finally {
      setDispatchSubmitting(false);
    }
  };

  const openVerifyReturnModal = (delivery: Delivery, item: DeliveryItem) => {
    setVerifyItem({ delivery, item });
    setVerifyReturnQty(String(item.pending_return_qty ?? 0));
    setVerifyWastageQty('0');
    setVerifyRemarks('');
  };

  const handleConfirmVerifyReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyItem) return;
    const retQty = Number(verifyReturnQty) || 0;
    const wastQty = Number(verifyWastageQty) || 0;
    const pendingQty = verifyItem.item.pending_return_qty ?? 0;
    if (Math.round((retQty + wastQty) * 10000) !== Math.round(pendingQty * 10000)) {
      toast.error(`Returned (${retQty}) + Wastage (${wastQty}) must equal Pending Return (${pendingQty}).`);
      return;
    }
    if (!supabase) {
      toast.error('Supabase connection is required to verify returns.');
      return;
    }
    setVerifySubmitting(true);
    try {
      const res = await sbVerifyDeliveryReturn({
        tenantId,
        deliveryItemId: verifyItem.item.id,
        verifiedReturnQty: retQty,
        verifiedWastageQty: wastQty,
        remarks: verifyRemarks.trim() || undefined,
      });
      if (!res.ok) {
        toast.error(res.error ?? 'Failed to verify returned stock.');
        return;
      }
      await syncFromSupabase(tenantId);
      toast.success(`Return verified! ${formatQty(retQty)} returned to warehouse, ${formatQty(wastQty)} logged as wastage.`);
      setVerifyItem(null);
    } finally {
      setVerifySubmitting(false);
    }
  };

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
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Deliveries &amp; Warehouse Dispatch</h1>
        <p className="text-xs text-[#64748B]">
          Track warehouse stock outward, delivery handoffs &amp; pending return verifications
        </p>
      </div>

      {/* Stitch Design: Top 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Ready to Dispatch / Deliver</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums mt-1">{pendingOrders.length}</p>
          </div>
          <span className="h-10 w-10 rounded-xl bg-amber-50 text-amber-700 inline-flex items-center justify-center">
            <Warehouse className="w-5 h-5" />
          </span>
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Pending Returns Verification</p>
            <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1">{pendingReturns.length}</p>
          </div>
          <span className="h-10 w-10 rounded-xl bg-orange-50 text-orange-700 inline-flex items-center justify-center">
            <PackageCheck className="w-5 h-5" />
          </span>
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Completed Deliveries</p>
            <p className="text-2xl font-bold text-[#047857] tabular-nums mt-1">{tDeliveries.length}</p>
          </div>
          <span className="h-10 w-10 rounded-xl bg-emerald-50 text-[#047857] inline-flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </span>
        </Card>
      </div>

      {/* Stitch Design: 3-Tab Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          type="button"
          onClick={() => setTab('dispatch')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'dispatch' ? 'bg-[#047857] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'
          }`}
        >
          Ready for Dispatch / Delivery ({pendingOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('returns')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
            tab === 'returns' ? 'bg-[#047857] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'
          }`}
        >
          Pending Returns
          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
            tab === 'returns' ? 'bg-white/20 text-white' : pendingReturns.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-[#E2E8F0] text-[#64748B]'
          }`}>
            {pendingReturns.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('completed')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'completed' ? 'bg-[#047857] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'
          }`}
        >
          Completed Deliveries ({tDeliveries.length})
        </button>
      </div>

      {tab === 'dispatch' && (
      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] font-semibold text-sm">Orders Pending Dispatch / Delivery ({pendingOrders.length})</div>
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
                <div className="flex flex-wrap gap-2">
                  {canManageDispatch && (
                    <Button size="sm" variant="outline" className="h-10" onClick={() => openDispatchModal(o)}>
                      <Warehouse className="w-3.5 h-3.5" /> Dispatch Stock
                    </Button>
                  )}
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
                        {canManageDispatch && (
                          <Button size="sm" variant="outline" onClick={() => openDispatchModal(o)}>
                            <Warehouse className="w-3.5 h-3.5" /> Dispatch Stock
                          </Button>
                        )}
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
      )}

      {tab === 'returns' && (
      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold text-sm text-[#0F172A]">Pending Returns Verification ({pendingReturns.length})</p>
            <p className="text-[11px] text-[#64748B]">
              Returned stock is added back to warehouse inventory only after verification by Dispatch Executive.
            </p>
          </div>
          {!canManageDispatch && (
            <Badge variant="warning">View Only — Dispatch Executive required to verify</Badge>
          )}
        </div>
        {pendingReturns.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#64748B]">
            No delivery returns pending verification. Everything is reconciled!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order #</th>
                  <th className="px-4 py-3 font-semibold">Challan #</th>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Customer &amp; Site</th>
                  <th className="px-4 py-3 font-semibold text-right">Dispatched</th>
                  <th className="px-4 py-3 font-semibold text-right">Delivered</th>
                  <th className="px-4 py-3 font-semibold text-right">Pending Return</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {pendingReturns.map(({ delivery, item }) => {
                  const cust = customers.find((c) => c.id === delivery.customer_id);
                  const site = sites.find((s) => s.id === delivery.site_id);
                  return (
                    <tr key={item.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono font-medium">{delivery.order_number}</td>
                      <td className="px-4 py-3 font-mono">{delivery.challan_number ?? '—'}</td>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">{item.product_name} ({item.unit_code})</td>
                      <td className="px-4 py-3 text-[#475569]">{cust?.business_name} • {site?.site_name}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatQty(item.dispatched_qty ?? 0)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatQty(item.delivered_qty)}</td>
                      <td className="px-4 py-3 text-right">
                        <Badge variant="warning">{formatQty(item.pending_return_qty ?? 0)} {item.unit_code}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          disabled={!canManageDispatch}
                          onClick={() => openVerifyReturnModal(delivery, item)}
                        >
                          <PackageCheck className="w-3.5 h-3.5" /> Verify Return
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      )}

      {tab === 'completed' && (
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
      )}

      {/* Warehouse Dispatch (Stock Out) Modal */}
      <Modal
        open={Boolean(dispatchOrder)}
        onClose={() => { if (!dispatchSubmitting) setDispatchOrder(null); }}
        title={`Warehouse Dispatch (Stock Out) — ${dispatchOrder?.order_number ?? ''}`}
        maxWidth="max-w-2xl"
      >
        {dispatchOrder && (
          <form onSubmit={handleConfirmDispatch} className="space-y-4">
            <p className="text-xs text-[#64748B]">
              Enter the actual quantity leaving the warehouse. Stock will be deducted immediately and logged in the Stock Movement Ledger.
            </p>
            <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Ordered</th>
                    <th className="px-3 py-2 text-right">Already Out</th>
                    <th className="px-3 py-2 text-right">On Hand</th>
                    <th className="px-3 py-2 text-right">Dispatch Now</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {dispatchOrder.items.map((it) => {
                    const inv = inventoryItems.find((i) => i.tenant_id === tenantId && i.product_id === it.product_id);
                    const onHand = inv?.stock_qty ?? 0;
                    const qtyNow = Number(dispatchQtyMap[it.id]) || 0;
                    const isLow = qtyNow > onHand;
                    return (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-medium text-[#0F172A]">
                          {it.product_name_snapshot} ({it.unit_code})
                          {isLow && (
                            <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700">
                              <ShieldAlert className="w-3 h-3" /> Exceeds stock
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.ordered_qty)}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-[#64748B]">{formatQty(it.dispatched_qty ?? 0)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatQty(onHand)}</td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={dispatchQtyMap[it.id] ?? '0'}
                            onChange={(e) => setDispatchQtyMap({ ...dispatchQtyMap, [it.id]: e.target.value })}
                            className="w-20 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs tabular-nums"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div>
              <Label>Dispatch Remarks (Optional)</Label>
              <Input
                value={dispatchRemarks}
                onChange={(e) => setDispatchRemarks(e.target.value)}
                placeholder="e.g. Loaded in Vehicle DL-01-AB-1234"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" disabled={dispatchSubmitting} onClick={() => setDispatchOrder(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={dispatchSubmitting}>
                {dispatchSubmitting ? 'Recording...' : 'Confirm Stock Out'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Verify Return Modal (Dispatch Executive Only) */}
      <Modal
        open={Boolean(verifyItem)}
        onClose={() => { if (!verifySubmitting) setVerifyItem(null); }}
        title={`Verify Returned Stock — ${verifyItem?.item.product_name ?? ''}`}
      >
        {verifyItem && (
          <form onSubmit={handleConfirmVerifyReturn} className="space-y-4">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[#64748B]">Dispatched</p>
                <p className="font-bold text-[#0F172A] tabular-nums">{formatQty(verifyItem.item.dispatched_qty ?? 0)} {verifyItem.item.unit_code}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Delivered</p>
                <p className="font-bold text-[#0F172A] tabular-nums">{formatQty(verifyItem.item.delivered_qty)} {verifyItem.item.unit_code}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Pending Return</p>
                <p className="font-bold text-amber-700 tabular-nums">{formatQty(verifyItem.item.pending_return_qty ?? 0)} {verifyItem.item.unit_code}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Good / Returned to Warehouse</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={verifyReturnQty}
                  onChange={(e) => {
                    const ret = Number(e.target.value) || 0;
                    const pending = verifyItem.item.pending_return_qty ?? 0;
                    setVerifyReturnQty(e.target.value);
                    setVerifyWastageQty(String(Math.max(0, Number((pending - ret).toFixed(4)))));
                  }}
                />
                <p className="text-[10px] text-[#047857] mt-1">Added back to sellable stock</p>
              </div>
              <div>
                <Label>Wastage / Shortage</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={verifyWastageQty}
                  onChange={(e) => setVerifyWastageQty(e.target.value)}
                />
                <p className="text-[10px] text-[#64748B] mt-1">Logged as wastage only</p>
              </div>
            </div>
            <div>
              <Label>Verification Remarks</Label>
              <Input
                value={verifyRemarks}
                onChange={(e) => setVerifyRemarks(e.target.value)}
                placeholder="e.g. Checked condition, 2 KG bruised"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" disabled={verifySubmitting} onClick={() => setVerifyItem(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={verifySubmitting}>
                {verifySubmitting ? 'Verifying...' : 'Confirm & Update Stock'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={Boolean(activeOrder)} onClose={() => setActiveOrder(null)} title={`Record Delivery — ${activeOrder?.order_number}`} maxWidth="max-w-2xl">
        {activeOrder && (
          <form onSubmit={handleRecordDelivery} className="space-y-4">
            <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">Product</th>
                    <th className="px-3 py-2 text-right">Ordered</th>
                    <th className="px-3 py-2 text-right">Dispatched</th>
                    <th className="px-3 py-2 text-right">Prev Del</th>
                    <th className="px-3 py-2 text-right">Remaining</th>
                    <th className="px-3 py-2 text-right">Deliver Now</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {activeOrder.items.map((it) => {
                    const rem = Math.max(0, it.ordered_qty - it.delivered_qty);
                    const disp = it.dispatched_qty ?? 0;
                    const delNow = Number(qtyMap[it.id]) || 0;
                    const variance = disp > it.delivered_qty ? Math.max(0, disp - (it.delivered_qty + delNow)) : 0;
                    return (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-medium">
                          {it.product_name_snapshot} ({it.unit_code})
                          {variance > 0 && (
                            <span className="block text-[10px] font-semibold text-amber-700 mt-0.5">
                              Variance: {formatQty(variance)} {it.unit_code} → Pending Dispatch Executive return verification
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.ordered_qty)}</td>
                        <td className="px-3 py-2 text-right tabular-nums font-medium text-[#047857]">{formatQty(disp)}</td>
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

