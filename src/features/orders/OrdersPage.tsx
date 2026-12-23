import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  CreditCard,
  Eye,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import {
  calculateCreditSummary,
  calculateGSTLine,
  canSupplierPlaceOrderOnBehalf,
  resolveEffectiveDiscountPct,
  resolveEffectivePrice,
} from '@/services/businessRules';
import { Order, OrderStatus, Product } from '@/types/database';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { toast } from 'sonner';

type ItemDecisionState = Record<string, { status: 'approved' | 'rejected'; reason: string }>;

interface QuickOrderLine {
  prod: Product;
  quantity: number;
  rate: number;
  source: 'site' | 'customer' | 'default';
  lineTotal: number;
}

export function OrdersPage() {
  const {
    session,
    tenants,
    orders,
    customers,
    sites,
    products,
    categories,
    customerPrices,
    sitePrices,
    ledgerEntries,
    updateOrderStatus,
    deleteOrder,
    applyOrderItemDecision,
    placeOrder,
  } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const activeTenant = tenants.find((t) => t.id === tenantId);

  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newOpen, setNewOpen] = useState(searchParams.get('new') === '1');

  // Review / Item-wise Approve & Reject state
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [itemDecisions, setItemDecisions] = useState<ItemDecisionState>({});
  const [overallReason, setOverallReason] = useState('');

  // Quick-order (Customer-portal style) Create Order state
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const tCats = useMemo(() => categories.filter((c) => c.tenant_id === tenantId), [categories, tenantId]);
  const tProducts = useMemo(
    () => products.filter((p) => p.tenant_id === tenantId && !p.is_archived && p.is_available),
    [products, tenantId]
  );

  const [newCustId, setNewCustId] = useState(tCustomers[0]?.id ?? '');
  const custSites = useMemo(
    () => sites.filter((s) => s.tenant_id === tenantId && s.customer_id === newCustId),
    [sites, tenantId, newCustId]
  );
  const [newSiteId, setNewSiteId] = useState(custSites[0]?.id ?? '');
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatId, setProdCatId] = useState('all');
  const [cartQtyMap, setCartQtyMap] = useState<Record<string, number>>({});
  const [newDelDate, setNewDelDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [newRemarks, setNewRemarks] = useState('');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setNewOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Keep default customer/site synced when live data loads
  useEffect(() => {
    if (!newCustId && tCustomers.length > 0) {
      setNewCustId(tCustomers[0].id);
    }
  }, [newCustId, tCustomers]);

  useEffect(() => {
    if (custSites.length > 0 && !custSites.some((s) => s.id === newSiteId)) {
      setNewSiteId(custSites[0].id);
    } else if (custSites.length === 0 && newSiteId) {
      setNewSiteId('');
    }
  }, [custSites, newSiteId]);

  const openReviewModal = (order: Order) => {
    const initial: ItemDecisionState = {};
    for (const it of order.items) {
      initial[it.id] = {
        status: it.approval_status === 'rejected' ? 'rejected' : 'approved',
        reason: it.rejection_reason ?? '',
      };
    }
    setItemDecisions(initial);
    setOverallReason('');
    setReviewOrder(order);
  };

  const setAllItemsDecision = (status: 'approved' | 'rejected') => {
    if (!reviewOrder) return;
    const next: ItemDecisionState = {};
    for (const it of reviewOrder.items) {
      next[it.id] = {
        status,
        reason: status === 'rejected' ? itemDecisions[it.id]?.reason ?? '' : '',
      };
    }
    setItemDecisions(next);
  };

  const handleSaveDecision = () => {
    if (!reviewOrder) return;
    const res = applyOrderItemDecision({
      tenantId,
      orderId: reviewOrder.id,
      itemDecisions,
      overallReason,
    });
    if (!res.ok) {
      toast.error(res.error ?? 'Failed to update order decision');
      return;
    }
    if (res.status === 'rejected') {
      toast.info(`Rejected ${reviewOrder.order_number} & released reserved credit`);
    } else if ((res.rejectedCount ?? 0) > 0) {
      toast.success(
        `Partially approved ${reviewOrder.order_number} (${res.approvedCount} approved, ${res.rejectedCount} rejected)`
      );
    } else {
      toast.success(`Accepted ${reviewOrder.order_number}`);
    }
    setReviewOrder(null);
  };

  const filtered = useMemo(() => {
    return orders
      .filter((o) => o.tenant_id === tenantId)
      .filter((o) => (statusFilter === 'all' ? true : o.status === statusFilter))
      .filter((o) => {
        const cust = customers.find((c) => c.id === o.customer_id);
        return `${o.order_number} ${cust?.business_name ?? ''}`.toLowerCase().includes(search.toLowerCase());
      });
  }, [orders, tenantId, statusFilter, search, customers]);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const pagedOrders = useMemo(() => paginateSlice(filtered, page, pageSize), [filtered, page, pageSize]);

  const filteredCatalog = useMemo(() => {
    return tProducts
      .filter((p) => (prodCatId === 'all' ? true : p.category_id === prodCatId))
      .filter((p) => `${p.name} ${p.product_code}`.toLowerCase().includes(prodSearch.toLowerCase()));
  }, [tProducts, prodCatId, prodSearch]);

  const selectedCustomer = tCustomers.find((c) => c.id === newCustId);
  const selectedSite = custSites.find((s) => s.id === newSiteId);
  const orderOnBehalfPermission = useMemo(
    () => canSupplierPlaceOrderOnBehalf(selectedCustomer),
    [selectedCustomer]
  );

  const effectiveDiscount = resolveEffectiveDiscountPct({
    customerDiscountPct: selectedCustomer?.default_discount_pct ?? 0,
    siteDiscountPct: selectedSite?.site_discount_pct,
  });

  const isInterState =
    Boolean(activeTenant && selectedCustomer && activeTenant.state_code !== selectedCustomer.state_code);

  const cartSummary = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let tax = 0;
    let total = 0;
    const lines: QuickOrderLine[] = [];

    for (const [productId, qty] of Object.entries(cartQtyMap)) {
      if (qty <= 0) continue;
      const prod = tProducts.find((p) => p.id === productId);
      if (!prod || !selectedCustomer) continue;
      const { rate, source } = resolveEffectivePrice({
        product: prod,
        customerId: selectedCustomer.id,
        siteId: newSiteId || undefined,
        customerPrices,
        sitePrices,
      });
      const calc = calculateGSTLine({
        quantity: qty,
        rate,
        discountPct: effectiveDiscount.discountPct,
        gstRatePct: prod.gst_rate_pct,
        isInterState,
        gstRegistered: activeTenant?.gst_registered ?? true,
      });
      subtotal += calc.grossAmount;
      discount += calc.discountAmount;
      tax += calc.taxAmount;
      total += calc.lineTotal;
      lines.push({ prod, quantity: qty, rate, source, lineTotal: calc.lineTotal });
    }

    return { lines, subtotal, discount, tax, total };
  }, [
    cartQtyMap,
    tProducts,
    selectedCustomer,
    newSiteId,
    customerPrices,
    sitePrices,
    effectiveDiscount.discountPct,
    isInterState,
    activeTenant?.gst_registered,
  ]);

  const creditSummary = useMemo(() => {
    if (!selectedCustomer) return null;
    return calculateCreditSummary({
      creditLimit: selectedCustomer.credit_limit,
      creditLimitEnabled: selectedCustomer.credit_limit_enabled,
      ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === tenantId),
      orders: orders.filter((o) => o.tenant_id === tenantId),
      customerId: selectedCustomer.id,
    });
  }, [selectedCustomer, ledgerEntries, orders, tenantId]);

  const setProductQty = (productId: string, qty: number) => {
    const cleanQty = Math.max(0, Number.isFinite(qty) ? qty : 0);
    setCartQtyMap((prev) => {
      if (cleanQty === 0) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return { ...prev, [productId]: cleanQty };
    });
  };

  const resetNewOrderModal = () => {
    setCartQtyMap({});
    setProdSearch('');
    setProdCatId('all');
    setNewRemarks('');
  };

  const handleBulkAccept = () => {
    selectedIds.forEach((id) => updateOrderStatus(tenantId, id, 'accepted'));
    toast.success(`Accepted ${selectedIds.length} orders`);
    setSelectedIds([]);
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) {
      toast.error('Please select a customer.');
      return;
    }
    if (!orderOnBehalfPermission.allowed) {
      toast.error(
        orderOnBehalfPermission.reason ??
          'This customer has not granted permission to place orders on their behalf.'
      );
      return;
    }
    const targetSiteId = newSiteId || custSites[0]?.id || '';
    if (!targetSiteId) {
      toast.error('Please add a delivery site for this customer first.');
      return;
    }
    if (cartSummary.lines.length === 0) {
      toast.error('Please add at least one product quantity.');
      return;
    }
    const res = placeOrder({
      tenantId,
      customerId: selectedCustomer.id,
      siteId: targetSiteId,
      deliveryDate: newDelDate,
      items: cartSummary.lines.map((l) => ({ product_id: l.prod.id, quantity: l.quantity })),
      remarks: newRemarks.trim() || undefined,
      source: 'supplier_admin',
      idempotencyKey: `sup_${Date.now()}`,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Order ${res.order?.order_number} created (${cartSummary.lines.length} items)`);
    resetNewOrderModal();
    setNewOpen(false);
  };

  const statusTone = (s: OrderStatus) => {
    if (s === 'delivered') return 'success';
    if (s === 'pending') return 'warning';
    if (s === 'rejected' || s === 'cancelled') return 'danger';
    return 'info';
  };

  // Review modal computed preview
  const reviewPreview = useMemo(() => {
    if (!reviewOrder) return { approvedCount: 0, rejectedCount: 0, approvedTotal: 0, rejectedTotal: 0 };
    let approvedCount = 0;
    let rejectedCount = 0;
    let approvedTotal = 0;
    let rejectedTotal = 0;
    for (const it of reviewOrder.items) {
      const st = itemDecisions[it.id]?.status ?? 'approved';
      if (st === 'rejected') {
        rejectedCount += 1;
        rejectedTotal += it.line_total;
      } else {
        approvedCount += 1;
        approvedTotal += it.line_total;
      }
    }
    return { approvedCount, rejectedCount, approvedTotal, rejectedTotal };
  }, [reviewOrder, itemDecisions]);

  const reviewCustomer = reviewOrder ? customers.find((c) => c.id === reviewOrder.customer_id) : undefined;
  const reviewSite = reviewOrder ? sites.find((s) => s.id === reviewOrder.site_id) : undefined;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Order Management</h1>
          <p className="text-xs text-[#64748B]">{filtered.length} orders • Atomic credit reservation &amp; site pricing</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <Button size="sm" variant="outline" onClick={handleBulkAccept}>
              <Check className="w-3.5 h-3.5" /> Bulk Accept ({selectedIds.length})
            </Button>
          )}
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> New Order
          </Button>
        </div>
      </div>

      <Card className="p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap gap-2.5 sm:gap-3">
          <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order # or customer..." className="pl-9 rounded-xl sm:rounded-lg" />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="hidden sm:block w-48">
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="partially_delivered">Partially Delivered</option>
            <option value="delivered">Delivered</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>
        {/* Mobile Status Filter Chips */}
        <div className="flex sm:hidden gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-0.5 px-0.5">
          {[
            { value: 'all', label: 'All' },
            { value: 'pending', label: 'Pending' },
            { value: 'accepted', label: 'Accepted' },
            { value: 'partially_delivered', label: 'Partial' },
            { value: 'delivered', label: 'Delivered' },
            { value: 'rejected', label: 'Rejected' },
            { value: 'cancelled', label: 'Cancelled' },
          ].map((chip) => {
            const active = statusFilter === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => {
                  setStatusFilter(chip.value);
                  setPage(1);
                }}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors touch-press ${
                  active
                    ? 'bg-[#15803D] text-white shadow-sm'
                    : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Mobile Modern Card View */}
      <div className="md:hidden space-y-3">
        {pagedOrders.length === 0 ? (
          <Card className="p-8 text-center text-xs text-[#64748B]">
            No orders match your filters.
          </Card>
        ) : (
          pagedOrders.map((o) => {
            const cust = customers.find((c) => c.id === o.customer_id);
            const site = sites.find((s) => s.id === o.site_id);
            const isSelected = selectedIds.includes(o.id);
            return (
              <MobileDataCard
                key={o.id}
                onClick={() => openReviewModal(o)}
                className={isSelected ? 'ring-2 ring-[#15803D]/40 border-[#15803D]' : ''}
                title={
                  <span className="inline-flex items-center gap-2">
                    {o.status === 'pending' && (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, o.id] : prev.filter((x) => x !== o.id)
                          )
                        }
                        className="w-4 h-4 rounded accent-[#15803D]"
                      />
                    )}
                    <span className="font-mono font-bold text-[#15803D]">{o.order_number}</span>
                  </span>
                }
                subtitle={
                  <span className="flex flex-col gap-0.5 mt-1">
                    <span className="text-[13px] font-semibold text-[#0F172A]">
                      {cust?.business_name ?? 'Customer'}
                    </span>
                    {site?.site_name && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                        <MapPin className="w-3 h-3 text-[#15803D] shrink-0" />
                        <span className="truncate">{site.site_name}</span>
                      </span>
                    )}
                  </span>
                }
                badge={<Badge variant={statusTone(o.status)}>{o.status.replace('_', ' ')}</Badge>}
                amount={formatINR(o.total_amount)}
                amountLabel="Total"
                fields={[
                  { label: 'Delivery Date', value: formatDateIN(o.delivery_date) },
                  {
                    label: 'Items',
                    value: `${o.items.length} item${o.items.length === 1 ? '' : 's'}`,
                  },
                ]}
                actions={
                  <div className="flex flex-wrap items-center gap-2 w-full">
                    <button
                      type="button"
                      onClick={() => openReviewModal(o)}
                      className="flex-1 min-w-[76px] inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-slate-100 text-[#0F172A] text-xs font-semibold hover:bg-slate-200 touch-press"
                    >
                      <Eye className="w-3.5 h-3.5" /> {o.status === 'pending' ? 'Review' : 'View'}
                    </button>
                    {o.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            updateOrderStatus(tenantId, o.id, 'accepted');
                            toast.success(`Accepted ${o.order_number}`);
                          }}
                          className="flex-1 min-w-[76px] inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl bg-[#15803D] text-white text-xs font-semibold hover:bg-[#14532D] touch-press"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateOrderStatus(tenantId, o.id, 'rejected', 'Rejected by supplier');
                            toast.info(`Rejected ${o.order_number} & released reserved credit`);
                          }}
                          className="inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl bg-red-50 text-[#DC2626] border border-red-200 text-xs font-semibold hover:bg-red-100 touch-press"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {o.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => {
                          updateOrderStatus(tenantId, o.id, 'cancelled', 'Cancelled');
                          toast.info(`Cancelled ${o.order_number}`);
                        }}
                        className="inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl border border-[#E2E8F0] text-[#475569] text-xs font-semibold hover:bg-[#F8FAFC] touch-press"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Delete order ${o.order_number}`}
                      onClick={async () => {
                        if (!window.confirm(`Delete order ${o.order_number}?`)) return;
                        const res = await deleteOrder(tenantId, o.id);
                        if (res.ok) {
                          toast.success(`Deleted order ${o.order_number}`);
                        } else {
                          toast.error(res.error ?? 'Could not delete order.');
                        }
                      }}
                      className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-red-100 bg-red-50/70 text-[#DC2626] hover:bg-red-100 touch-press shrink-0"
                      title="Delete order"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                }
              />
            );
          })
        )}
        <Card className="overflow-hidden">
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      </div>

      {/* Desktop Table View */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 w-8"></th>
                <th className="px-4 py-3 font-semibold">Order #</th>
                <th className="px-4 py-3 font-semibold">Customer &amp; Site</th>
                <th className="px-4 py-3 font-semibold">Delivery Date</th>
                <th className="px-4 py-3 font-semibold">Items</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedOrders.map((o) => {
                const cust = customers.find((c) => c.id === o.customer_id);
                const site = sites.find((s) => s.id === o.site_id);
                return (
                  <tr key={o.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3">
                      {o.status === 'pending' && (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(o.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) => (e.target.checked ? [...prev, o.id] : prev.filter((x) => x !== o.id)))
                          }
                        />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openReviewModal(o)}
                        className="font-mono font-semibold text-[#15803D] hover:underline"
                      >
                        {o.order_number}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-[#0F172A]">{cust?.business_name}</span>
                      <span className="block text-[11px] text-[#64748B]">{site?.site_name}</span>
                    </td>
                    <td className="px-4 py-3">{formatDateIN(o.delivery_date)}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openReviewModal(o)}
                        className="text-[#475569] hover:text-[#15803D] hover:underline font-medium"
                      >
                        {o.items.length} item{o.items.length === 1 ? '' : 's'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(o.total_amount)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={statusTone(o.status)}>{o.status.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openReviewModal(o)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 text-[#334155] font-medium hover:bg-slate-200"
                      >
                        <Eye className="w-3 h-3" /> {o.status === 'pending' ? 'Review' : 'View'}
                      </button>
                      {o.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              updateOrderStatus(tenantId, o.id, 'accepted');
                              toast.success(`Accepted ${o.order_number}`);
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-1 rounded bg-emerald-50 text-[#15803D] font-medium hover:bg-emerald-100"
                          >
                            <Check className="w-3 h-3" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateOrderStatus(tenantId, o.id, 'rejected', 'Rejected by supplier');
                              toast.info(`Rejected ${o.order_number} & released reserved credit`);
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-1 rounded bg-red-50 text-[#DC2626] font-medium hover:bg-red-100"
                          >
                            <X className="w-3 h-3" /> Reject
                          </button>
                        </>
                      )}
                      {o.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => {
                            updateOrderStatus(tenantId, o.id, 'cancelled', 'Cancelled');
                            toast.info(`Cancelled ${o.order_number}`);
                          }}
                          className="text-[#64748B] hover:text-[#DC2626]"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={`Delete order ${o.order_number}`}
                        onClick={async () => {
                          if (!window.confirm(`Delete order ${o.order_number}?`)) return;
                          const res = await deleteOrder(tenantId, o.id);
                          if (res.ok) {
                            toast.success(`Deleted order ${o.order_number}`);
                          } else {
                            toast.error(res.error ?? 'Could not delete order.');
                          }
                        }}
                        className="inline-flex items-center p-1 rounded text-[#DC2626] hover:bg-red-50"
                        title="Delete order"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
          totalItems={filtered.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>

      {/* Order Review & Item-wise Approve / Reject Modal */}
      <Modal
        open={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        title={reviewOrder ? `Review Order — ${reviewOrder.order_number}` : 'Review Order'}
        maxWidth="max-w-3xl"
      >
        {reviewOrder && (
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div>
                <p className="text-[11px] text-[#64748B]">Customer</p>
                <p className="font-semibold text-[#0F172A]">{reviewCustomer?.business_name ?? '—'}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Delivery Site</p>
                <p className="font-semibold text-[#0F172A]">{reviewSite?.site_name ?? '—'}</p>
                {reviewSite?.address && <p className="text-[10px] text-[#64748B] truncate">{reviewSite.address}</p>}
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Delivery Date</p>
                <p className="font-semibold text-[#0F172A]">{formatDateIN(reviewOrder.delivery_date)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#64748B]">Order Status</p>
                <Badge variant={statusTone(reviewOrder.status)} className="mt-0.5">
                  {reviewOrder.status.replace('_', ' ')}
                </Badge>
              </div>
            </div>

            {reviewOrder.remarks && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                <strong>Customer Remarks:</strong> {reviewOrder.remarks}
              </div>
            )}

            {reviewOrder.rejection_reason && (
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-800">
                <strong>Decision Note:</strong> {reviewOrder.rejection_reason}
              </div>
            )}

            {reviewOrder.status === 'pending' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[#475569]">
                  Select <strong>Approve</strong> or <strong>Reject</strong> for each item below before saving:
                </p>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => setAllItemsDecision('approved')}>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" /> Approve All
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setAllItemsDecision('rejected')}>
                    <X className="w-3.5 h-3.5 text-[#DC2626]" /> Reject All
                  </Button>
                </div>
              </div>
            )}

            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Product</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Qty</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Rate</th>
                      <th className="px-3 py-2.5 font-semibold text-right">GST</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Line Total</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Item Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {reviewOrder.items.map((it) => {
                      const decision = itemDecisions[it.id] ?? { status: 'approved', reason: '' };
                      const isRejected = decision.status === 'rejected';
                      return (
                        <React.Fragment key={it.id}>
                          <tr className={isRejected ? 'bg-red-50/40' : 'hover:bg-[#F8FAFC]'}>
                            <td className="px-3 py-2.5">
                              <p className={`font-semibold ${isRejected ? 'line-through text-[#64748B]' : 'text-[#0F172A]'}`}>
                                {it.product_name_snapshot}
                              </p>
                              <p className="text-[10px] text-[#64748B]">
                                {it.unit_code} • <span className="capitalize">{it.rate_source} rate</span>
                              </p>
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums font-medium">
                              {formatQty(it.ordered_qty)}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(it.unit_rate)}</td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{it.gst_rate_pct}%</td>
                            <td className="px-3 py-2.5 text-right tabular-nums font-semibold">
                              {formatINR(it.line_total)}
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              {reviewOrder.status === 'pending' ? (
                                <div className="inline-flex rounded-lg border border-[#E2E8F0] overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setItemDecisions((prev) => ({
                                        ...prev,
                                        [it.id]: { status: 'approved', reason: '' },
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                      !isRejected
                                        ? 'bg-[#15803D] text-white'
                                        : 'bg-white text-[#475569] hover:bg-emerald-50'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setItemDecisions((prev) => ({
                                        ...prev,
                                        [it.id]: { status: 'rejected', reason: prev[it.id]?.reason ?? '' },
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                      isRejected
                                        ? 'bg-[#DC2626] text-white'
                                        : 'bg-white text-[#475569] hover:bg-red-50'
                                    }`}
                                  >
                                    <X className="w-3 h-3" /> Reject
                                  </button>
                                </div>
                              ) : (
                                <Badge variant={it.approval_status === 'rejected' ? 'danger' : 'success'}>
                                  {it.approval_status ?? 'approved'}
                                </Badge>
                              )}
                            </td>
                          </tr>
                          {reviewOrder.status === 'pending' && isRejected && (
                            <tr className="bg-red-50/40">
                              <td colSpan={6} className="px-3 pb-2.5 pt-0">
                                <Input
                                  value={decision.reason}
                                  onChange={(e) =>
                                    setItemDecisions((prev) => ({
                                      ...prev,
                                      [it.id]: { status: 'rejected', reason: e.target.value },
                                    }))
                                  }
                                  placeholder={`Reason for rejecting ${it.product_name_snapshot} (e.g. out of stock)`}
                                  className="h-8 text-xs bg-white"
                                />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {reviewOrder.status === 'pending' && (
              <div>
                <Label>Overall Remark (optional)</Label>
                <Input
                  value={overallReason}
                  onChange={(e) => setOverallReason(e.target.value)}
                  placeholder="Optional note for customer..."
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
              <div className="flex flex-wrap gap-4 text-xs">
                <div>
                  <span className="text-[#64748B] block">Approved ({reviewPreview.approvedCount})</span>
                  <span className="font-bold text-sm text-[#15803D] tabular-nums">
                    {formatINR(reviewPreview.approvedTotal)}
                  </span>
                </div>
                {reviewPreview.rejectedCount > 0 && (
                  <div>
                    <span className="text-[#64748B] block">Rejected ({reviewPreview.rejectedCount})</span>
                    <span className="font-bold text-sm text-[#DC2626] tabular-nums">
                      -{formatINR(reviewPreview.rejectedTotal)}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setReviewOrder(null)}>
                  Close
                </Button>
                {reviewOrder.status === 'pending' && (
                  <Button
                    type="button"
                    variant={reviewPreview.approvedCount === 0 ? 'danger' : 'primary'}
                    onClick={handleSaveDecision}
                  >
                    {reviewPreview.approvedCount === 0
                      ? 'Reject Entire Order'
                      : reviewPreview.rejectedCount > 0
                        ? `Approve ${reviewPreview.approvedCount} Item(s)`
                        : 'Approve Full Order'}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Customer-Portal Style Multi-Item Quick Order Modal */}
      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Create Order — Quick Order Catalogue"
        maxWidth="max-w-5xl"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3 p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <div>
              <Label>Customer</Label>
              <Select
                value={newCustId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setNewCustId(cid);
                  const firstSite = sites.find((s) => s.tenant_id === tenantId && s.customer_id === cid);
                  setNewSiteId(firstSite?.id ?? '');
                }}
              >
                {tCustomers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.business_name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#15803D]" /> Delivery Site
              </Label>
              {custSites.length === 0 ? (
                <p className="text-xs text-[#DC2626] mt-2">
                  No delivery site added for this customer. Add one in Customers → Sites first.
                </p>
              ) : (
                <Select value={newSiteId} onChange={(e) => setNewSiteId(e.target.value)}>
                  {custSites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.site_name}
                    </option>
                  ))}
                </Select>
              )}
            </div>
          </div>

          {selectedCustomer && orderOnBehalfPermission.status === 'blocked' && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
              <ShieldOff className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
              <div>
                <p className="font-semibold">Order-on-Behalf Permission Not Granted</p>
                <p className="mt-0.5 text-[#B45309]">
                  {selectedCustomer.business_name} has not allowed your business to place orders on their behalf. Ask them to enable it from <strong>Buyer Portal → Account → Supplier Order Permissions</strong>.
                </p>
              </div>
            </div>
          )}

          {selectedCustomer && orderOnBehalfPermission.status === 'allowed' && (
            <div className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#14532D]">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#15803D]" />
              <span>
                <strong>Permission Granted:</strong> {selectedCustomer.business_name} allows you to place orders on their behalf. This order will be tagged &ldquo;Placed by Supplier&rdquo;.
              </span>
            </div>
          )}

          <div className="grid lg:grid-cols-3 gap-4">
            {/* Left: Quick Order Catalogue */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
                  <Input
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="Search products..."
                    className="pl-9"
                  />
                </div>
                <Select value={prodCatId} onChange={(e) => setProdCatId(e.target.value)} className="w-44">
                  <option value="all">All Categories</option>
                  {tCats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0] max-h-[360px] overflow-y-auto bg-white">
                {filteredCatalog.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#64748B]">No products match your search.</div>
                ) : (
                  filteredCatalog.map((p) => {
                    const { rate, source } = resolveEffectivePrice({
                      product: p,
                      customerId: newCustId,
                      siteId: newSiteId || undefined,
                      customerPrices,
                      sitePrices,
                    });
                    const qty = cartQtyMap[p.id] ?? 0;
                    return (
                      <div
                        key={p.id}
                        className={`p-3 flex items-center justify-between gap-3 ${
                          qty > 0 ? 'bg-emerald-50/50' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0F172A] truncate">{p.name}</p>
                          <p className="text-xs text-[#64748B]">
                            {p.unit_code} •{' '}
                            <span className="font-bold text-[#15803D] tabular-nums">{formatINR(rate)}</span>
                            {source !== 'default' && (
                              <Badge variant="default" className="ml-1.5 text-[10px]">
                                {source} price
                              </Badge>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            aria-label={`Decrease ${p.name}`}
                            onClick={() => setProductQty(p.id, Math.max(0, qty - p.qty_increment))}
                            className="w-8 h-8 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center hover:bg-[#F1F5F9]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            aria-label={`Quantity for ${p.name}`}
                            value={qty || ''}
                            placeholder="0"
                            onChange={(e) => setProductQty(p.id, Number(e.target.value) || 0)}
                            className="w-16 h-8 text-center border border-[#E2E8F0] rounded-lg text-xs font-semibold tabular-nums bg-white"
                          />
                          <button
                            type="button"
                            aria-label={`Increase ${p.name}`}
                            onClick={() => setProductQty(p.id, qty + p.qty_increment)}
                            className="w-8 h-8 rounded-lg bg-[#15803D] text-white flex items-center justify-center hover:bg-[#14532D]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right: Live Order Summary */}
            <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC] flex flex-col gap-3 h-fit">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold flex items-center gap-1.5 text-[#0F172A]">
                  <ShoppingCart className="w-4 h-4 text-[#15803D]" /> Order Summary
                </h4>
                <Badge variant="info">{cartSummary.lines.length} items</Badge>
              </div>

              {cartSummary.lines.length > 0 ? (
                <div className="max-h-36 overflow-y-auto divide-y divide-[#E2E8F0] bg-white rounded-lg border border-[#E2E8F0] px-2.5">
                  {cartSummary.lines.map(({ prod, quantity, lineTotal }) => (
                    <div key={prod.id} className="py-2 flex items-center justify-between gap-2 text-[11px]">
                      <div className="min-w-0">
                        <p className="font-semibold truncate text-[#0F172A]">{prod.name}</p>
                        <p className="text-[#64748B]">{formatQty(quantity)} {prod.unit_code}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-bold tabular-nums">{formatINR(lineTotal)}</span>
                        <button
                          type="button"
                          onClick={() => setProductQty(prod.id, 0)}
                          className="text-slate-400 hover:text-[#DC2626]"
                          aria-label={`Remove ${prod.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[#64748B] bg-white p-3 rounded-lg border border-dashed border-[#CBD5E1] text-center">
                  Add quantities from the catalogue to build this order.
                </p>
              )}

              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Subtotal</span>
                  <span className="tabular-nums">{formatINR(cartSummary.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Discount ({effectiveDiscount.discountPct}%)</span>
                  <span className="tabular-nums text-[#16A34A]">-{formatINR(cartSummary.discount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Estimated GST</span>
                  <span className="tabular-nums">{formatINR(cartSummary.tax)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E2E8F0] text-sm font-bold">
                  <span>Estimated Total</span>
                  <span className="tabular-nums text-[#15803D]">{formatINR(cartSummary.total)}</span>
                </div>
              </div>

              {creditSummary && (
                <div
                  className={`p-2 rounded-lg border text-[11px] flex items-center justify-between ${
                    selectedCustomer?.credit_limit_enabled && cartSummary.total > creditSummary.available
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-white border-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <CreditCard className="w-3.5 h-3.5" /> Available Credit
                  </span>
                  <strong className="tabular-nums">{formatINR(creditSummary.available)}</strong>
                </div>
              )}

              <div>
                <Label>Delivery Date</Label>
                <Input type="date" value={newDelDate} onChange={(e) => setNewDelDate(e.target.value)} required />
              </div>
              <div>
                <Label>Order Remarks</Label>
                <Input
                  value={newRemarks}
                  onChange={(e) => setNewRemarks(e.target.value)}
                  placeholder="Morning 6 AM slot"
                />
              </div>

              <div className="flex gap-2 pt-2 border-t border-[#E2E8F0]">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setNewOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={
                    cartSummary.lines.length === 0 ||
                    custSites.length === 0 ||
                    !orderOnBehalfPermission.allowed
                  }
                >
                  Place Order ({cartSummary.lines.length})
                </Button>
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
