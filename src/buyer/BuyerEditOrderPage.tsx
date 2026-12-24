import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import {
  calculateCreditSummary,
  calculateGSTLine,
  getBuyerOrderModificationStatus,
  resolveEffectiveDiscountPct,
  resolveEffectivePrice,
  toISTDateString,
} from '@/services/businessRules';
import { formatDateIN, formatINR, formatQty, round2 } from '@/utils/formatters';
import { toast } from 'sonner';

const QUICK_REMARK_CHIPS = [
  'Morning 6 AM slot',
  'Call before delivery',
  'Deliver at back gate',
  'Unload near kitchen store',
];

export function BuyerEditOrderPage() {
  const { orderId = '' } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const store = useAppStore();

  const buyerOrgId = store.session?.account.buyerOrgId;
  const connected = store.customers.filter((c) => c.buyer_org_id === buyerOrgId);
  const activeTenantId = store.session?.activeBuyerSupplierTenantId ?? connected[0]?.tenant_id ?? '';
  const activeSupplier = store.tenants.find((t) => t.id === activeTenantId);
  const activeCustomer = connected.find((c) => c.tenant_id === activeTenantId);

  const order = store.orders.find(
    (o) => o.id === orderId && o.tenant_id === activeTenantId && o.customer_id === activeCustomer?.id
  );
  const site = order ? store.sites.find((s) => s.id === order.site_id) : undefined;
  const settings = store.businessSettings.find((b) => b.tenant_id === activeTenantId);
  const hasDeliveries = Boolean(
    order && store.deliveries.some((d) => d.tenant_id === activeTenantId && d.order_id === order.id)
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [deliveryDate, setDeliveryDate] = useState('');
  const [remarks, setRemarks] = useState('');
  const [editItems, setEditItems] = useState<{ product_id: string; quantity: number }[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [showAddDropdown, setShowAddDropdown] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Initialize form state from loaded order
  useEffect(() => {
    if (!order) return;
    setDeliveryDate(order.delivery_date.slice(0, 10));
    setRemarks(order.remarks ?? '');
    setEditItems(order.items.map((it) => ({ product_id: it.product_id, quantity: it.ordered_qty })));
  }, [order?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tick countdown every 15 seconds
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const availableProducts = useMemo(
    () =>
      store.products.filter(
        (p) => p.tenant_id === activeTenantId && !p.is_archived && p.is_available
      ),
    [store.products, activeTenantId]
  );

  const filteredAddProducts = useMemo(() => {
    const selectedIds = new Set(editItems.map((it) => it.product_id));
    const q = productSearch.trim().toLowerCase();
    return availableProducts
      .filter((p) => !selectedIds.has(p.id))
      .filter((p) => !q || `${p.name} ${p.product_code} ${p.hsn_sac_code}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [availableProducts, editItems, productSearch]);

  if (!order || !activeCustomer || !activeSupplier) {
    return (
      <div className="max-w-3xl mx-auto py-12 text-center space-y-4">
        <Card className="p-8 rounded-2xl space-y-3">
          <Package className="w-10 h-10 text-[#94A3B8] mx-auto" />
          <h1 className="text-lg font-bold text-[#0F172A]">Order Not Found</h1>
          <p className="text-xs text-[#64748B]">
            This order may have been deleted or belongs to a different supplier account.
          </p>
          <Link to="/buyer/orders">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  const todayIst = toISTDateString(new Date(nowMs));
  const modStatus = getBuyerOrderModificationStatus({
    order,
    settings,
    hasDeliveries,
    nowMs,
  });

  const totalWindowMs = Math.max(1, modStatus.windowMinutes * 60 * 1000);
  const progressPct = modStatus.allowed
    ? Math.min(100, Math.max(2, (modStatus.remainingMs / totalWindowMs) * 100))
    : 0;

  const { discountPct } = resolveEffectiveDiscountPct({
    customerDiscountPct: activeCustomer.default_discount_pct,
    siteDiscountPct: site?.site_discount_pct,
  });
  const isInterState = activeSupplier.state_code !== activeCustomer.state_code;

  let subtotal = 0;
  let discountTotal = 0;
  let taxTotal = 0;
  let grandTotal = 0;

  const originalQtyMap = new Map<string, number>(
    order.items.map((it) => [it.product_id, it.ordered_qty])
  );

  const previewLines = editItems.map((ci) => {
    const prod = store.products.find((p) => p.id === ci.product_id);
    const snap = order.items.find((x) => x.product_id === ci.product_id);
    const origQty = originalQtyMap.get(ci.product_id);
    if (!prod) {
      return {
        product_id: ci.product_id,
        name: snap?.product_name_snapshot ?? 'Product',
        code: '',
        hsn: snap?.hsn_sac_code ?? '',
        unit_code: snap?.unit_code ?? 'KG',
        image_url: undefined as string | undefined,
        min_order_qty: 1,
        qty_increment: 1,
        rate: snap?.unit_rate ?? 0,
        rate_source: snap?.rate_source ?? 'default',
        quantity: ci.quantity,
        origQty,
        lineTotal: 0,
      };
    }
    const { rate, source } = resolveEffectivePrice({
      product: prod,
      customerId: activeCustomer.id,
      siteId: order.site_id,
      customerPrices: store.customerPrices,
      sitePrices: store.sitePrices,
    });
    const calc = calculateGSTLine({
      quantity: ci.quantity,
      rate,
      discountPct,
      gstRatePct: prod.gst_rate_pct,
      isInterState,
      gstRegistered: activeSupplier.gst_registered,
      taxInclusive: settings?.tax_inclusive_pricing ?? false,
    });
    subtotal = round2(subtotal + calc.grossAmount);
    discountTotal = round2(discountTotal + calc.discountAmount);
    taxTotal = round2(taxTotal + calc.taxAmount);
    grandTotal = round2(grandTotal + calc.lineTotal);
    return {
      product_id: prod.id,
      name: prod.name,
      code: prod.product_code,
      hsn: prod.hsn_sac_code,
      unit_code: prod.unit_code,
      image_url: prod.image_url,
      min_order_qty: prod.min_order_qty,
      qty_increment: prod.qty_increment,
      rate,
      rate_source: source,
      quantity: ci.quantity,
      origQty,
      lineTotal: calc.lineTotal,
    };
  });

  const credit = calculateCreditSummary({
    creditLimit: activeCustomer.credit_limit,
    creditLimitEnabled: activeCustomer.credit_limit_enabled,
    ledgerEntries: store.ledgerEntries.filter((l) => l.tenant_id === activeTenantId),
    orders: store.orders.filter((o) => o.tenant_id === activeTenantId),
    customerId: activeCustomer.id,
  });
  const effectiveAvailable = round2(credit.available + order.reserved_credit_amount);
  const creditUsagePct =
    credit.creditLimitEnabled && effectiveAvailable > 0
      ? Math.min(100, (grandTotal / effectiveAvailable) * 100)
      : grandTotal > 0 && credit.creditLimitEnabled
        ? 100
        : 0;
  const isOverCreditLimit = credit.creditLimitEnabled && grandTotal > effectiveAvailable;

  const totalDelta = round2(grandTotal - order.total_amount);

  const handleQtyChange = (productId: string, nextQty: number) => {
    setEditItems((prev) =>
      prev.map((it) =>
        it.product_id === productId
          ? { ...it, quantity: Number.isFinite(nextQty) && nextQty >= 0 ? round2(nextQty) : 0 }
          : it
      )
    );
  };

  const handleAddProduct = (productId: string) => {
    const prod = availableProducts.find((p) => p.id === productId);
    if (!prod) return;
    setEditItems((prev) => [
      ...prev,
      { product_id: prod.id, quantity: Math.max(prod.min_order_qty, prod.qty_increment) },
    ]);
    setProductSearch('');
    setShowAddDropdown(false);
    toast.success(`Added ${prod.name}`);
  };

  const handleRemoveProduct = (productId: string) => {
    if (editItems.length <= 1) {
      toast.info('Order must contain at least one product.');
      return;
    }
    setEditItems((prev) => prev.filter((it) => it.product_id !== productId));
  };

  const handleAppendRemarkChip = (chip: string) => {
    setRemarks((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}, ${chip}`;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modStatus.allowed) {
      toast.error(modStatus.reason ?? 'Edit window has expired.');
      return;
    }
    if (editItems.length === 0) {
      toast.error('Order must contain at least one product.');
      return;
    }
    const invalidLine = previewLines.find((l) => l.quantity < l.min_order_qty || l.quantity <= 0);
    if (invalidLine) {
      toast.error(
        `Quantity for ${invalidLine.name} must be at least ${formatQty(invalidLine.min_order_qty)} ${invalidLine.unit_code}.`
      );
      return;
    }
    if (isOverCreditLimit) {
      toast.error(
        `Updated total (${formatINR(grandTotal)}) exceeds available credit (${formatINR(effectiveAvailable)}).`
      );
      return;
    }

    setIsSaving(true);
    try {
      const res = await store.buyerEditOrder({
        tenantId: activeTenantId,
        orderId: order.id,
        deliveryDate,
        remarks: remarks.trim() || undefined,
        items: editItems,
      });
      if (!res.ok) {
        toast.error(res.error ?? 'Could not update order.');
        return;
      }
      toast.success(`Order ${order.order_number} updated successfully!`);
      navigate('/buyer/orders');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await store.buyerDeleteOrder(activeTenantId, order.id);
      if (!res.ok) {
        toast.error(res.error ?? 'Could not delete order.');
        return;
      }
      toast.success(`Order ${order.order_number} deleted.`);
      setShowDeleteModal(false);
      navigate('/buyer/orders');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-6xl mx-auto space-y-5 pb-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <Link
            to="/buyer/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#15803D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Orders
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              Edit Order{' '}
              <span className="font-mono text-[#15803D]">{order.order_number}</span>
            </h1>
            <Badge variant="warning" className="capitalize">
              {order.status.replace('_', ' ')}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E2E8F0] px-2.5 py-0.5 text-[#334155]">
              <MapPin className="w-3 h-3 text-[#15803D]" />
              {site?.site_name ?? 'Delivery Site'}
            </span>
            <span>•</span>
            <span>Supplier: <strong className="text-[#0F172A]">{activeSupplier.name}</strong></span>
            <span>•</span>
            <span>Placed {formatDateIN(order.order_date)}</span>
          </div>
        </div>

        {/* Live Countdown Pill */}
        <div
          className={`w-full sm:w-auto sm:min-w-[260px] rounded-2xl border p-3.5 shadow-sm ${
            modStatus.allowed
              ? 'bg-[#F0FDF4] border-[#BBF7D0]'
              : 'bg-[#FEF2F2] border-[#FECACA]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span
              className={`inline-flex items-center gap-1.5 ${
                modStatus.allowed ? 'text-[#14532D]' : 'text-[#991B1B]'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              {modStatus.isSameDayDelivery ? 'Same-day Window' : 'Next-day+ Window'}
            </span>
            <span
              className={`tabular-nums ${
                modStatus.allowed ? 'text-[#15803D]' : 'text-[#DC2626]'
              }`}
            >
              {modStatus.allowed ? modStatus.remainingLabel : 'Expired'}
            </span>
          </div>
          {modStatus.allowed ? (
            <>
              <div className="mt-2 h-1.5 w-full rounded-full bg-[#DCFCE7] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#15803D] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[10px] text-[#166534]">
                Allowed within {modStatus.windowLabel} of order placement (IST).
              </p>
            </>
          ) : (
            <p className="mt-1.5 text-[11px] text-[#991B1B]">{modStatus.reason}</p>
          )}
        </div>
      </div>

      {/* Main 2-column Layout */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left Column — 8 cols */}
        <div className="lg:col-span-8 space-y-5">
          {/* Delivery Details Card */}
          <Card className="p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">Delivery Details</h2>
                  <p className="text-[11px] text-[#64748B]">Update delivery date or drop-off instructions</p>
                </div>
              </div>
              <span className="text-[11px] text-[#64748B]">
                Original: <strong className="text-[#0F172A]">{formatDateIN(order.delivery_date)}</strong>
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label>Delivery Date (IST)</Label>
                <Input
                  type="date"
                  min={todayIst}
                  value={deliveryDate}
                  disabled={!modStatus.allowed}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Delivery Site</Label>
                <div className="h-10 px-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] flex items-center gap-2 text-xs text-[#334155]">
                  <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  <span className="truncate font-medium">{site?.site_name ?? '—'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Order Remarks / Slot Note</Label>
              <Input
                value={remarks}
                disabled={!modStatus.allowed}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Morning 6 AM slot, call security before entry"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_REMARK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={!modStatus.allowed}
                    onClick={() => handleAppendRemarkChip(chip)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:border-[#15803D]/40 hover:bg-[#F0FDF4] hover:text-[#15803D] transition-colors disabled:opacity-50"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Order Items Card */}
          <Card className="rounded-2xl overflow-visible">
            <div className="p-5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                    Order Items
                    <span className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#334155] text-[11px] font-semibold">
                      {previewLines.length}
                    </span>
                  </h2>
                  <p className="text-[11px] text-[#64748B]">Adjust quantities, remove items, or add more products</p>
                </div>
              </div>

              {/* Inline Searchable Add Product Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
                <Input
                  value={productSearch}
                  disabled={!modStatus.allowed}
                  onFocus={() => setShowAddDropdown(true)}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setShowAddDropdown(true);
                  }}
                  placeholder="+ Add product..."
                  className="pl-8 h-9 text-xs rounded-xl"
                />
                {showAddDropdown && modStatus.allowed && (
                  <div className="absolute right-0 mt-1.5 w-full sm:w-72 rounded-xl bg-white border border-[#E2E8F0] shadow-lg z-30 overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 border-b border-[#F1F5F9] text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
                      <span>Available Products</span>
                      <button
                        type="button"
                        onClick={() => setShowAddDropdown(false)}
                        className="text-[#64748B] hover:text-[#0F172A]"
                      >
                        Close
                      </button>
                    </div>
                    {filteredAddProducts.length === 0 ? (
                      <div className="p-3 text-xs text-[#64748B] text-center">
                        No more matching products.
                      </div>
                    ) : (
                      <div className="max-h-56 overflow-y-auto divide-y divide-[#F1F5F9]">
                        {filteredAddProducts.map((p) => {
                          const { rate } = resolveEffectivePrice({
                            product: p,
                            customerId: activeCustomer.id,
                            siteId: order.site_id,
                            customerPrices: store.customerPrices,
                            sitePrices: store.sitePrices,
                          });
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleAddProduct(p.id)}
                              className="w-full px-3 py-2.5 text-left hover:bg-[#F0FDF4] flex items-center justify-between gap-2 text-xs transition-colors"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#0F172A] truncate">{p.name}</p>
                                <p className="text-[10px] text-[#64748B]">
                                  {formatINR(rate)}/{p.unit_code} • Min {formatQty(p.min_order_qty)}
                                </p>
                              </div>
                              <Plus className="w-4 h-4 text-[#15803D] shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {previewLines.map((line) => {
                const qtyDelta =
                  line.origQty != null ? round2(line.quantity - line.origQty) : null;
                const isNew = line.origQty == null;
                const belowMin = line.quantity < line.min_order_qty;

                return (
                  <div
                    key={line.product_id}
                    className={`p-4 sm:px-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
                      isNew ? 'bg-[#F0FDF4]/50' : 'hover:bg-[#F8FAFC]/70'
                    }`}
                  >
                    {/* Product Info */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] overflow-hidden flex items-center justify-center shrink-0">
                        {line.image_url ? (
                          <img
                            src={line.image_url}
                            alt={line.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package className="w-5 h-5 text-[#15803D]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">
                            {line.name}
                          </p>
                          {isNew && (
                            <Badge variant="success" className="text-[9px]">New</Badge>
                          )}
                          {!isNew && qtyDelta !== null && qtyDelta !== 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums ${
                                qtyDelta > 0
                                  ? 'bg-[#DCFCE7] text-[#15803D]'
                                  : 'bg-[#FEF3C7] text-[#B45309]'
                              }`}
                            >
                              {qtyDelta > 0 ? '+' : ''}
                              {formatQty(qtyDelta)} {line.unit_code}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-[#64748B]">
                          <span className="font-medium text-[#334155] tabular-nums">
                            {formatINR(line.rate)} / {line.unit_code}
                          </span>
                          {line.rate_source !== 'default' && (
                            <span className="px-1.5 py-0.2 rounded bg-[#F0FDF4] text-[#15803D] text-[10px] font-medium capitalize">
                              {line.rate_source} rate
                            </span>
                          )}
                          {line.hsn && <span>• HSN {line.hsn}</span>}
                        </div>
                        {belowMin && (
                          <p className="text-[10px] font-medium text-[#DC2626] mt-0.5">
                            Minimum order qty: {formatQty(line.min_order_qty)} {line.unit_code}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Stepper + Total + Delete */}
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-white p-0.5 shadow-sm">
                        <button
                          type="button"
                          disabled={!modStatus.allowed}
                          aria-label={`Decrease ${line.name}`}
                          onClick={() =>
                            handleQtyChange(
                              line.product_id,
                              Math.max(line.min_order_qty, line.quantity - line.qty_increment)
                            )
                          }
                          className="w-7 h-7 rounded-full flex items-center justify-center text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-40"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          step="0.5"
                          min={line.min_order_qty}
                          disabled={!modStatus.allowed}
                          aria-label={`Quantity for ${line.name}`}
                          value={line.quantity}
                          onChange={(e) => handleQtyChange(line.product_id, Number(e.target.value))}
                          className="w-14 h-7 text-center text-xs font-bold tabular-nums text-[#0F172A] focus:outline-none bg-transparent"
                        />
                        <button
                          type="button"
                          disabled={!modStatus.allowed}
                          aria-label={`Increase ${line.name}`}
                          onClick={() =>
                            handleQtyChange(line.product_id, line.quantity + line.qty_increment)
                          }
                          className="w-7 h-7 rounded-full flex items-center justify-center bg-[#15803D] text-white hover:bg-[#14532D] disabled:opacity-40"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[82px]">
                        <p className="text-sm font-bold text-[#0F172A] tabular-nums">
                          {formatINR(line.lineTotal)}
                        </p>
                        <p className="text-[10px] text-[#64748B]">
                          Min {formatQty(line.min_order_qty)} {line.unit_code}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!modStatus.allowed || editItems.length <= 1}
                        aria-label={`Remove ${line.name}`}
                        onClick={() => handleRemoveProduct(line.product_id)}
                        className="p-2 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right Column — 4 cols Sticky Summary Sidebar */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <Card className="p-5 rounded-2xl space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Previous Total</p>
                <p className="text-sm font-semibold text-[#334155] tabular-nums line-through decoration-[#CBD5E1]">
                  {formatINR(order.total_amount)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium text-[#64748B]">Delta</p>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    totalDelta > 0
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : totalDelta < 0
                        ? 'bg-[#FEF3C7] text-[#B45309]'
                        : 'bg-[#F1F5F9] text-[#64748B]'
                  }`}
                >
                  {totalDelta === 0
                    ? 'No change'
                    : `${totalDelta > 0 ? '+' : ''}${formatINR(totalDelta)}`}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Subtotal</span>
                <span className="font-medium tabular-nums">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Contract Discount ({discountPct}%)</span>
                <span className="font-medium tabular-nums text-[#15803D]">
                  -{formatINR(discountTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Estimated GST</span>
                <span className="font-medium tabular-nums">{formatINR(taxTotal)}</span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-[#E2E8F0]">
                <span className="text-sm font-bold text-[#0F172A]">Updated Total</span>
                <span className="text-xl font-bold tabular-nums text-[#15803D]">
                  {formatINR(grandTotal)}
                </span>
              </div>
            </div>

            {/* Credit Limit Health Meter */}
            {credit.creditLimitEnabled && (
              <div
                className={`rounded-xl p-3 border space-y-2 ${
                  isOverCreditLimit
                    ? 'bg-[#FEF2F2] border-[#FECACA]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#334155]">
                    <CreditCard className="w-3.5 h-3.5 text-[#15803D]" />
                    Credit Limit Health
                  </span>
                  <span
                    className={`font-bold ${
                      isOverCreditLimit ? 'text-[#DC2626]' : 'text-[#15803D]'
                    }`}
                  >
                    {isOverCreditLimit ? 'Exceeds Limit' : 'Within Limit'}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isOverCreditLimit ? 'bg-[#DC2626]' : 'bg-[#15803D]'
                    }`}
                    style={{ width: `${creditUsagePct}%` }}
                  />
                </div>
                <p className="text-[10px] text-[#64748B] flex justify-between tabular-nums">
                  <span>Available (incl. order)</span>
                  <strong className="text-[#0F172A]">{formatINR(effectiveAvailable)}</strong>
                </p>
                {isOverCreditLimit && (
                  <p className="text-[10px] text-[#991B1B] inline-flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    Reduce items by {formatINR(round2(grandTotal - effectiveAvailable))} to stay within limit.
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <Button
                type="submit"
                className="w-full h-10 text-sm font-semibold rounded-xl"
                disabled={isSaving || !modStatus.allowed || isOverCreditLimit}
              >
                <Check className="w-4 h-4" />
                {isSaving ? 'Saving Changes...' : 'Save Changes'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full h-9 text-xs rounded-xl"
                onClick={() => navigate('/buyer/orders')}
              >
                Discard Changes
              </Button>
            </div>

            {modStatus.allowed && (
              <div className="pt-2 border-t border-[#F1F5F9] text-center">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Order Instead
                </button>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title={`Delete Order — ${order.order_number}`}
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5 text-[#991B1B] space-y-1">
            <p className="font-semibold">Permanently delete this order?</p>
            <p>
              Order <strong className="font-mono">{order.order_number}</strong> will be deleted and its reserved credit ({formatINR(order.total_amount)}) will be released immediately.
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setShowDeleteModal(false)}>
              Keep Order
            </Button>
            <Button
              type="button"
              className="bg-[#DC2626] hover:bg-[#B91C1C] text-white"
              disabled={isDeleting || !modStatus.allowed}
              onClick={handleConfirmDelete}
            >
              <Trash2 className="w-3.5 h-3.5" /> {isDeleting ? 'Deleting...' : 'Delete Order'}
            </Button>
          </div>
        </div>
      </Modal>
    </form>
  );
}
