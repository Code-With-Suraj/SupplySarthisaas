import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  Download,
  Eye,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button, Card, Input, Label, Select } from '@/components/ui/primitives';
import { PlanLimitBanner, PlanLimitModal } from '@/components/ui/PlanLimitBanner';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { useAppStore } from '@/services/engine';
import { evaluatePlanLimits } from '@/utils/planLimits';
import { Order } from '@/types/database';
import { formatINR } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import { toast } from 'sonner';
import { OrderSummaryCards } from './components/OrderSummaryCards';
import { OrderStatusBadge } from './components/OrderStatusBadge';
import { OrderActionsMenu } from './components/OrderActionsMenu';
import { OrderMobileCard } from './components/OrderMobileCard';
import { OrderFilterBottomSheet } from './components/OrderFilterBottomSheet';
import { OrderDetailsDrawer, type ItemDecisionState } from './components/OrderDetailsDrawer';
import { OrderDeleteDialog } from './components/OrderDeleteDialog';
import { OrderEmptyState, OrderLoadingSkeleton } from './components/OrderEmptyState';
import { CreateOrderWorkspace } from './components/create-order/CreateOrderWorkspace';
import {
  countActiveFilters,
  type DatePreset,
  exportOrdersToCsv,
  formatDeliveryDateSmart,
  getDateRangeForPreset,
  getLocalDateISO,
  INITIAL_ORDER_FILTERS,
  type OrderFilterState,
  type OrderSortKey,
} from './components/orderUiHelpers';

const DATE_PRESET_LABELS: Record<DatePreset, string> = {
  all: 'All Dates',
  today: 'Today',
  tomorrow: 'Tomorrow',
  yesterday: 'Yesterday',
  this_week: 'This Week',
  this_month: 'This Month',
  custom: 'Custom Range',
};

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
    plans,
    subscriptions,
    tenantMembers,
    invitations,
    syncStatus,
    syncFromSupabase,
    hasPermission,
    updateOrderStatus,
    deleteOrder,
    applyOrderItemDecision,
    placeOrder,
  } = useAppStore();

  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const activeTenant = tenants.find((t) => t.id === tenantId);
  const planLimits = evaluatePlanLimits({
    tenantId,
    plans,
    subscriptions,
    customers,
    orders,
    tenantMembers,
    invitations,
  });
  const currentPlanName = planLimits.currentPlan?.name ?? planLimits.currentPlanCode.toUpperCase();
  const [limitModalOpen, setLimitModalOpen] = useState(false);

  const openNewOrder = () => {
    if (planLimits.orders.status === 'reached') {
      setLimitModalOpen(true);
      return;
    }
    setNewOpen(true);
  };

  const canCreate = hasPermission('create_orders');
  const canApprove = hasPermission('approve_orders');
  const canCancel = hasPermission('cancel_orders');

  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState<OrderFilterState>(() => ({
    ...INITIAL_ORDER_FILTERS,
    search: searchParams.get('q') ?? '',
  }));
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [desktopMoreFiltersOpen, setDesktopMoreFiltersOpen] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newOpen, setNewOpen] = useState(searchParams.get('new') === '1');
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Review / Item-wise Approve & Reject drawer state
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [itemDecisions, setItemDecisions] = useState<ItemDecisionState>({});
  const [overallReason, setOverallReason] = useState('');

  // Quick-order Create Order state
  const tCustomers = useMemo(() => customers.filter((c) => c.tenant_id === tenantId), [customers, tenantId]);
  const tSites = useMemo(() => sites.filter((s) => s.tenant_id === tenantId), [sites, tenantId]);
  const tCats = useMemo(() => categories.filter((c) => c.tenant_id === tenantId), [categories, tenantId]);
  const tProducts = useMemo(
    () => products.filter((p) => p.tenant_id === tenantId && !p.is_archived && p.is_available),
    [products, tenantId]
  );

  const customerMap = useMemo(() => new Map(tCustomers.map((c) => [c.id, c])), [tCustomers]);
  const siteMap = useMemo(() => new Map(tSites.map((s) => [s.id, s])), [tSites]);
  const customerNameById = useMemo(() => new Map(tCustomers.map((c) => [c.id, c.business_name])), [tCustomers]);
  const siteNameById = useMemo(() => new Map(tSites.map((s) => [s.id, s.site_name])), [tSites]);

  // Debounce search input (200ms) for smooth mobile typing
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      if (canCreate) setNewOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, canCreate]);

  const tenantOrders = useMemo(
    () => orders.filter((o) => o.tenant_id === tenantId),
    [orders, tenantId]
  );

  // Real summary metrics calculated across ALL matching tenant orders (outside pagination)
  const summaryStats = useMemo(() => {
    const todayIso = getLocalDateISO(0);
    let pendingOrders = 0;
    let todaysDeliveries = 0;
    let accepted = 0;
    let partial = 0;
    let delivered = 0;
    let cancelled = 0;
    let rejected = 0;
    for (const o of tenantOrders) {
      if (o.status === 'pending') pendingOrders += 1;
      else if (o.status === 'accepted') accepted += 1;
      else if (o.status === 'partially_delivered') partial += 1;
      else if (o.status === 'delivered') delivered += 1;
      else if (o.status === 'cancelled') cancelled += 1;
      else if (o.status === 'rejected') rejected += 1;
      if ((o.delivery_date || '').slice(0, 10) === todayIso && o.status !== 'cancelled' && o.status !== 'rejected') {
        todaysDeliveries += 1;
      }
    }
    return {
      total: tenantOrders.length,
      pending: pendingOrders,
      todaysDeliveries,
      accepted,
      partial,
      delivered,
      cancelled,
      rejected,
    };
  }, [tenantOrders]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const { from, to } = getDateRangeForPreset(filters.datePreset, filters.dateFrom, filters.dateTo);

    const list = tenantOrders
      .filter((o) => (filters.status === 'all' ? true : o.status === filters.status))
      .filter((o) => (filters.customerId === 'all' ? true : o.customer_id === filters.customerId))
      .filter((o) => (filters.siteId === 'all' ? true : o.site_id === filters.siteId))
      .filter((o) => {
        const d = (o.delivery_date || '').slice(0, 10);
        if (from && d < from) return false;
        if (to && d > to) return false;
        return true;
      })
      .filter((o) => {
        if (!q) return true;
        const custName = customerNameById.get(o.customer_id) ?? '';
        const siteName = siteNameById.get(o.site_id) ?? '';
        return `${o.order_number} ${custName} ${siteName}`.toLowerCase().includes(q);
      });

    return [...list].sort((a, b) => {
      switch (filters.sortBy) {
        case 'oldest':
          return (a.order_date + a.order_number).localeCompare(b.order_date + b.order_number);
        case 'delivery_asc':
          return (a.delivery_date || '').localeCompare(b.delivery_date || '');
        case 'delivery_desc':
          return (b.delivery_date || '').localeCompare(a.delivery_date || '');
        case 'amount_desc':
          return b.total_amount - a.total_amount;
        case 'amount_asc':
          return a.total_amount - b.total_amount;
        case 'newest':
        default:
          return (b.created_at_iso ?? b.created_at ?? b.order_number).localeCompare(
            a.created_at_iso ?? a.created_at ?? a.order_number
          );
      }
    });
  }, [tenantOrders, filters, debouncedSearch, customerNameById, siteNameById]);

  const matchingOrderValue = useMemo(
    () => filtered.reduce((acc, o) => acc + o.total_amount, 0),
    [filtered]
  );

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filters.status, filters.datePreset, filters.dateFrom, filters.dateTo, filters.customerId, filters.siteId, filters.sortBy]);

  const pagedOrders = useMemo(() => paginateSlice(filtered, page, pageSize), [filtered, page, pageSize]);

  const activeFilterCount = countActiveFilters(filters);
  const hasAnyActiveFilter = Boolean(filters.search.trim()) || filters.status !== 'all' || activeFilterCount > 0;

  const activeSummaryCard: 'all' | 'pending' | 'today' | null =
    filters.status === 'pending'
      ? 'pending'
      : filters.datePreset === 'today' && filters.status === 'all'
        ? 'today'
        : filters.status === 'all' && filters.datePreset === 'all'
          ? 'all'
          : null;

  const handleSummaryCardClick = (card: 'all' | 'pending' | 'today') => {
    if (card === 'all') {
      setFilters((prev) => ({ ...prev, status: 'all', datePreset: 'all', dateFrom: '', dateTo: '' }));
    } else if (card === 'pending') {
      setFilters((prev) => ({ ...prev, status: 'pending', datePreset: 'all', dateFrom: '', dateTo: '' }));
    } else if (card === 'today') {
      setFilters((prev) => ({ ...prev, status: 'all', datePreset: 'today', dateFrom: '', dateTo: '' }));
    }
  };

  const clearAllFilters = () => {
    setFilters(INITIAL_ORDER_FILTERS);
    setSelectedIds([]);
  };

  const copyOrderId = (orderNumber: string) => {
    void navigator.clipboard.writeText(orderNumber);
    toast.success(`Copied ${orderNumber}`);
  };

  const openReviewDrawer = (order: Order) => {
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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteOrder(tenantId, deleteTarget.id);
    setDeleting(false);
    if (res.ok) {
      toast.success(`Deleted order ${deleteTarget.order_number}`);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      if (reviewOrder?.id === deleteTarget.id) setReviewOrder(null);
      setDeleteTarget(null);
    } else {
      toast.error(res.error ?? 'Could not delete order.');
    }
  };

  const handleBulkAccept = () => {
    selectedIds.forEach((id) => updateOrderStatus(tenantId, id, 'accepted'));
    toast.success(`Accepted ${selectedIds.length} orders`);
    setSelectedIds([]);
  };

  const statusTabs = [
    { value: 'all', label: 'All Orders', count: summaryStats.total },
    { value: 'pending', label: 'Pending', count: summaryStats.pending },
    { value: 'accepted', label: 'Accepted', count: summaryStats.accepted },
    { value: 'partially_delivered', label: 'Partial', count: summaryStats.partial },
    { value: 'delivered', label: 'Delivered', count: summaryStats.delivered },
    { value: 'cancelled', label: 'Cancelled', count: summaryStats.cancelled },
    ...(summaryStats.rejected > 0 ? [{ value: 'rejected', label: 'Rejected', count: summaryStats.rejected }] : []),
  ];

  const isLoading = syncStatus === 'syncing' && tenantOrders.length === 0;
  const isError = syncStatus === 'error' && tenantOrders.length === 0;

  return (
    <div className="space-y-4 sm:space-y-5 pb-20 lg:pb-0">
      {/* A. Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-semibold text-[#101828] tracking-tight">Orders</h1>
            <span className="md:hidden inline-flex items-center rounded-full bg-[#F2F4F7] border border-[#E4E7EC] px-2 py-0.5 text-[11px] font-semibold text-[#475467] tabular-nums">
              {filtered.length}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
            Manage customer orders and track deliveries.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && canApprove && (
            <Button size="sm" variant="outline" onClick={handleBulkAccept}>
              <Check className="w-3.5 h-3.5 text-[#067647]" /> Accept ({selectedIds.length})
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (filtered.length === 0) {
                toast.info('No orders to export.');
                return;
              }
              exportOrdersToCsv(filtered, customerNameById, siteNameById);
              toast.success(`Exported ${filtered.length} orders to CSV`);
            }}
            className="border-[#E4E7EC] text-[#344054]"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </Button>
          {canCreate && (
            <Button
              size="sm"
              onClick={openNewOrder}
              className="hidden md:inline-flex bg-[#167A45] hover:bg-[#116338] text-white"
            >
              <Plus className="w-4 h-4" /> New Order
            </Button>
          )}
        </div>
      </div>

      <PlanLimitBanner summary={planLimits.orders} currentPlanName={currentPlanName} />

      {/* Loading / Error States */}
      {isLoading ? (
        <OrderLoadingSkeleton />
      ) : isError ? (
        <OrderEmptyState mode="error" onRetry={() => void syncFromSupabase(tenantId)} />
      ) : (
        <>
          {/* B. Interactive Summary Cards */}
          <OrderSummaryCards
            totalOrders={summaryStats.total}
            pendingOrders={summaryStats.pending}
            todaysDeliveries={summaryStats.todaysDeliveries}
            orderValue={matchingOrderValue}
            activeCard={activeSummaryCard}
            onSelectCard={handleSummaryCardClick}
          />

          {/* C. Quick Filter Tabs */}
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 border-b border-[#E4E7EC] -mx-0.5 px-0.5">
            {statusTabs.map((tab) => {
              const active = filters.status === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, status: tab.value }))}
                  className={cn(
                    'shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap',
                    active
                      ? 'border-[#167A45] text-[#167A45]'
                      : 'border-transparent text-[#475467] hover:text-[#101828] hover:border-[#D0D5DD]'
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums',
                      active ? 'bg-[#ECFDF3] text-[#067647]' : 'bg-[#F2F4F7] text-[#475467]'
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* D. Compact Search & Filter Toolbar */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={filters.search}
                  onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                  placeholder="Search order ID, customer or site..."
                  className="pl-9 pr-8 h-10 bg-white border-[#E4E7EC] rounded-lg text-sm"
                />
                {filters.search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Mobile Filter Sheet Trigger */}
              <button
                type="button"
                onClick={() => setFilterSheetOpen(true)}
                aria-label="Open filters"
                className="md:hidden relative inline-flex items-center justify-center h-10 px-3 rounded-lg border border-[#E4E7EC] bg-white text-[#344054] shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {activeFilterCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#167A45] text-white text-[10px] font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {/* Desktop / Tablet Inline Controls */}
              <Select
                aria-label="Filter by delivery date"
                value={filters.datePreset}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, datePreset: e.target.value as DatePreset }))
                }
                className="hidden md:block w-36 h-10 border-[#E4E7EC] bg-white text-xs"
              >
                {Object.entries(DATE_PRESET_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </Select>

              <Select
                aria-label="Filter by customer"
                value={filters.customerId}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, customerId: e.target.value, siteId: 'all' }))
                }
                className="hidden lg:block w-44 h-10 border-[#E4E7EC] bg-white text-xs"
              >
                <option value="all">All Customers</option>
                {tCustomers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.business_name}
                  </option>
                ))}
              </Select>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setDesktopMoreFiltersOpen((v) => !v)}
                className="hidden md:inline-flex h-10 border-[#E4E7EC] text-[#344054] px-3"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                More Filters
                {activeFilterCount > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#ECFDF3] text-[#067647] text-[10px] font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </Button>

              <Select
                aria-label="Sort orders"
                value={filters.sortBy}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, sortBy: e.target.value as OrderSortKey }))
                }
                className="hidden xl:block w-40 h-10 border-[#E4E7EC] bg-white text-xs"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="delivery_asc">Delivery (earliest)</option>
                <option value="delivery_desc">Delivery (latest)</option>
                <option value="amount_desc">Amount (high → low)</option>
                <option value="amount_asc">Amount (low → high)</option>
              </Select>
            </div>

            {/* Expandable Desktop More Filters Panel */}
            {desktopMoreFiltersOpen && (
              <div className="hidden md:grid grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-[#E4E7EC] bg-white p-3.5">
                <div>
                  <Label className="text-[11px] text-[#667085] mb-1 block">Customer</Label>
                  <Select
                    value={filters.customerId}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, customerId: e.target.value, siteId: 'all' }))
                    }
                    className="h-9 text-xs"
                  >
                    <option value="all">All Customers</option>
                    {tCustomers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.business_name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label className="text-[11px] text-[#667085] mb-1 block">Delivery Site</Label>
                  <Select
                    value={filters.siteId}
                    onChange={(e) => setFilters((prev) => ({ ...prev, siteId: e.target.value }))}
                    className="h-9 text-xs"
                  >
                    <option value="all">All Sites</option>
                    {(filters.customerId === 'all'
                      ? tSites
                      : tSites.filter((s) => s.customer_id === filters.customerId)
                    ).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.site_name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label className="text-[11px] text-[#667085] mb-1 block">Sort By</Label>
                  <Select
                    value={filters.sortBy}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, sortBy: e.target.value as OrderSortKey }))
                    }
                    className="h-9 text-xs"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="delivery_asc">Delivery (earliest)</option>
                    <option value="delivery_desc">Delivery (latest)</option>
                    <option value="amount_desc">Amount (high → low)</option>
                    <option value="amount_asc">Amount (low → high)</option>
                  </Select>
                </div>
                {filters.datePreset === 'custom' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[11px] text-[#667085] mb-1 block">From</Label>
                      <Input
                        type="date"
                        value={filters.dateFrom}
                        onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value }))}
                        className="h-9 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-[11px] text-[#667085] mb-1 block">To</Label>
                      <Input
                        type="date"
                        value={filters.dateTo}
                        onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value }))}
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-end">
                    <Button type="button" variant="outline" size="sm" className="w-full h-9" onClick={clearAllFilters}>
                      Reset Filters
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Removable Active Filter Chips */}
            {hasAnyActiveFilter && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {filters.datePreset !== 'all' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] px-2.5 py-0.5 font-medium">
                    Date: {DATE_PRESET_LABELS[filters.datePreset]}
                    <button
                      type="button"
                      aria-label="Remove date filter"
                      onClick={() => setFilters((prev) => ({ ...prev, datePreset: 'all', dateFrom: '', dateTo: '' }))}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filters.customerId !== 'all' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F7] text-[#344054] border border-[#E4E7EC] px-2.5 py-0.5 font-medium">
                    Customer: {customerNameById.get(filters.customerId) ?? 'Selected'}
                    <button
                      type="button"
                      aria-label="Remove customer filter"
                      onClick={() => setFilters((prev) => ({ ...prev, customerId: 'all', siteId: 'all' }))}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filters.siteId !== 'all' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F2F4F7] text-[#344054] border border-[#E4E7EC] px-2.5 py-0.5 font-medium">
                    Site: {siteNameById.get(filters.siteId) ?? 'Selected'}
                    <button
                      type="button"
                      aria-label="Remove site filter"
                      onClick={() => setFilters((prev) => ({ ...prev, siteId: 'all' }))}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[#167A45] hover:underline font-medium px-1.5"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>

          {/* Empty State vs Orders List */}
          {tenantOrders.length === 0 ? (
            <OrderEmptyState
              mode="no_orders"
              onCreateOrder={canCreate ? () => setNewOpen(true) : undefined}
            />
          ) : filtered.length === 0 ? (
            <OrderEmptyState mode="no_results" onClearFilters={clearAllFilters} />
          ) : (
            <>
              {/* Mobile Order Cards (< 768px) */}
              <div className="md:hidden space-y-2.5">
                {pagedOrders.map((o) => (
                  <OrderMobileCard
                    key={o.id}
                    order={o}
                    customerName={customerNameById.get(o.customer_id) ?? 'Customer'}
                    siteName={siteNameById.get(o.site_id) ?? ''}
                    selected={selectedIds.includes(o.id)}
                    canApprove={canApprove}
                    canCancel={canCancel}
                    onToggleSelect={(checked) =>
                      setSelectedIds((prev) => (checked ? [...prev, o.id] : prev.filter((x) => x !== o.id)))
                    }
                    onView={() => openReviewDrawer(o)}
                    onCopyId={() => copyOrderId(o.order_number)}
                    onAccept={() => {
                      updateOrderStatus(tenantId, o.id, 'accepted');
                      toast.success(`Accepted ${o.order_number}`);
                    }}
                    onReject={() => {
                      updateOrderStatus(tenantId, o.id, 'rejected', 'Rejected by supplier');
                      toast.info(`Rejected ${o.order_number} & released reserved credit`);
                    }}
                    onCancel={() => {
                      updateOrderStatus(tenantId, o.id, 'cancelled', 'Cancelled');
                      toast.info(`Cancelled ${o.order_number}`);
                    }}
                    onDelete={() => setDeleteTarget(o)}
                  />
                ))}
                {filtered.length > pageSize && (
                  <Card className="overflow-hidden border-[#E4E7EC]">
                    <Pagination
                      page={page}
                      pageSize={pageSize}
                      totalItems={filtered.length}
                      onPageChange={setPage}
                      onPageSizeChange={setPageSize}
                    />
                  </Card>
                )}
              </div>

              {/* Tablet & Desktop Table (>= 768px) */}
              <Card className="hidden md:block overflow-hidden border-[#E4E7EC] rounded-xl shadow-none">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F7F9FB] border-b border-[#E4E7EC] text-[12px] font-medium text-[#475467] sticky top-0 z-10">
                      <tr>
                        <th className="pl-4 pr-2 py-3 w-10">
                          <span className="sr-only">Select</span>
                        </th>
                        <th className="px-3 py-3 font-medium">Order ID</th>
                        <th className="px-3 py-3 font-medium">Customer &amp; Site</th>
                        <th className="px-3 py-3 font-medium">Delivery Date</th>
                        <th className="px-3 py-3 font-medium hidden lg:table-cell">Items</th>
                        <th className="px-3 py-3 font-medium text-right">Order Amount</th>
                        <th className="px-3 py-3 font-medium">Status</th>
                        <th className="pl-3 pr-4 py-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E7EC] bg-white">
                      {pagedOrders.map((o) => {
                        const custName = customerNameById.get(o.customer_id) ?? 'Customer';
                        const siteName = siteNameById.get(o.site_id) ?? '';
                        const delivery = formatDeliveryDateSmart(o.delivery_date, o.status);
                        const isSelected = selectedIds.includes(o.id);
                        return (
                          <tr
                            key={o.id}
                            onClick={() => openReviewDrawer(o)}
                            className={cn(
                              'h-16 cursor-pointer transition-colors hover:bg-[#F7F9FB]',
                              isSelected && 'bg-[#ECFDF3]/40'
                            )}
                          >
                            <td className="pl-4 pr-2 py-3" onClick={(e) => e.stopPropagation()}>
                              {o.status === 'pending' && canApprove && (
                                <input
                                  type="checkbox"
                                  aria-label={`Select order ${o.order_number}`}
                                  checked={isSelected}
                                  onChange={(e) =>
                                    setSelectedIds((prev) =>
                                      e.target.checked ? [...prev, o.id] : prev.filter((x) => x !== o.id)
                                    )
                                  }
                                  className="w-4 h-4 rounded accent-[#167A45]"
                                />
                              )}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openReviewDrawer(o);
                                }}
                                className="font-mono text-[13px] font-medium text-[#167A45] hover:underline"
                              >
                                {o.order_number}
                              </button>
                            </td>
                            <td className="px-3 py-3 min-w-[180px] max-w-[280px]">
                              <p className="text-sm font-semibold text-[#101828] truncate">{custName}</p>
                              {siteName && (
                                <p className="text-xs text-[#667085] inline-flex items-center gap-1 mt-0.5 max-w-full">
                                  <MapPin className="w-3 h-3 text-[#98A2B3] shrink-0" />
                                  <span className="truncate">{siteName}</span>
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap text-xs text-[#344054]">
                              <div className="flex flex-col gap-0.5">
                                <span className="font-medium">{delivery.label}</span>
                                {delivery.tag === 'today' && (
                                  <span className="w-fit rounded-full bg-[#EFF8FF] text-[#175CD3] px-1.5 py-0.2 text-[10px] font-semibold">
                                    Today
                                  </span>
                                )}
                                {delivery.tag === 'tomorrow' && (
                                  <span className="w-fit rounded-full bg-[#F2F4F7] text-[#344054] px-1.5 py-0.2 text-[10px] font-medium">
                                    Tomorrow
                                  </span>
                                )}
                                {delivery.tag === 'overdue' && (
                                  <span className="w-fit rounded-full bg-[#FEF3F2] text-[#B42318] px-1.5 py-0.2 text-[10px] font-semibold">
                                    Overdue
                                  </span>
                                )}
                                <span className="lg:hidden text-[11px] text-[#667085]">
                                  {o.items.length} item{o.items.length === 1 ? '' : 's'}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-3 hidden lg:table-cell text-xs text-[#475467] whitespace-nowrap">
                              {o.items.length} item{o.items.length === 1 ? '' : 's'}
                            </td>
                            <td className="px-3 py-3 text-right whitespace-nowrap text-sm font-semibold text-[#101828] tabular-nums">
                              {formatINR(o.total_amount)}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <OrderStatusBadge status={o.status} />
                            </td>
                            <td className="pl-3 pr-4 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openReviewDrawer(o)}
                                  className={cn(
                                    'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                                    o.status === 'pending'
                                      ? 'bg-[#ECFDF3] text-[#067647] hover:bg-[#D1FADF]'
                                      : 'text-[#344054] hover:bg-[#F2F4F7]'
                                  )}
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  {o.status === 'pending' ? 'Review' : 'View'}
                                </button>
                                <OrderActionsMenu
                                  order={o}
                                  canApprove={canApprove}
                                  canCancel={canCancel}
                                  onView={() => openReviewDrawer(o)}
                                  onCopyId={() => copyOrderId(o.order_number)}
                                  onAccept={() => {
                                    updateOrderStatus(tenantId, o.id, 'accepted');
                                    toast.success(`Accepted ${o.order_number}`);
                                  }}
                                  onReject={() => {
                                    updateOrderStatus(tenantId, o.id, 'rejected', 'Rejected by supplier');
                                    toast.info(`Rejected ${o.order_number} & released reserved credit`);
                                  }}
                                  onCancel={() => {
                                    updateOrderStatus(tenantId, o.id, 'cancelled', 'Cancelled');
                                    toast.info(`Cancelled ${o.order_number}`);
                                  }}
                                  onDelete={() => setDeleteTarget(o)}
                                  variant="desktop"
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {filtered.length > pageSize && (
                  <Pagination
                    page={page}
                    pageSize={pageSize}
                    totalItems={filtered.length}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                  />
                )}
              </Card>
            </>
          )}
        </>
      )}

      {/* Mobile Sticky Bottom Primary Action Bar (cleanly above MobileBottomNavigation) */}
      {canCreate && (
        <div className="md:hidden fixed bottom-[64px] left-0 right-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#E4E7EC] px-4 py-2.5">
          <Button
            type="button"
            onClick={openNewOrder}
            className="w-full h-12 bg-[#167A45] hover:bg-[#116338] text-white text-sm font-semibold rounded-xl shadow-sm"
          >
            <Plus className="w-4 h-4" /> New Order
          </Button>
        </div>
      )}

      {/* Mobile Filter Bottom Sheet */}
      <OrderFilterBottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        filters={filters}
        customers={tCustomers}
        sites={tSites}
        onApply={(next) => setFilters(next)}
      />

      {/* Order Details & Item-wise Review Drawer */}
      <OrderDetailsDrawer
        order={reviewOrder}
        customer={reviewOrder ? customerMap.get(reviewOrder.customer_id) : undefined}
        site={reviewOrder ? siteMap.get(reviewOrder.site_id) : undefined}
        canApprove={canApprove}
        itemDecisions={itemDecisions}
        overallReason={overallReason}
        onChangeItemDecision={(itemId, next) =>
          setItemDecisions((prev) => ({ ...prev, [itemId]: next }))
        }
        onSetAllDecisions={setAllItemsDecision}
        onChangeOverallReason={setOverallReason}
        onCopyId={copyOrderId}
        onSaveDecision={handleSaveDecision}
        onClose={() => setReviewOrder(null)}
      />

      {/* Delete Confirmation Dialog */}
      <OrderDeleteDialog
        order={deleteTarget}
        customerName={deleteTarget ? (customerNameById.get(deleteTarget.customer_id) ?? 'Customer') : ''}
        deleting={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      {/* Redesigned Full-Screen / Two-Column Create Order Workspace */}
      <CreateOrderWorkspace
        open={newOpen}
        tenantId={tenantId}
        activeTenant={activeTenant}
        customers={tCustomers}
        sites={tSites}
        categories={tCats}
        products={tProducts}
        customerPrices={customerPrices}
        sitePrices={sitePrices}
        ledgerEntries={ledgerEntries}
        orders={tenantOrders}
        onClose={() => setNewOpen(false)}
        onOrderCreated={() => {
          // Store already updated optimistically & synced
        }}
        onViewOrder={(order) => openReviewDrawer(order)}
        onPlaceOrder={placeOrder}
      />

      <PlanLimitModal
        open={limitModalOpen}
        onClose={() => setLimitModalOpen(false)}
        summary={planLimits.orders}
        currentPlanName={currentPlanName}
        actionLabel="Create more orders this month"
      />
    </div>
  );
}
