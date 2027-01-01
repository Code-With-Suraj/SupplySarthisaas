import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  FileDown,
  FileText,
  Grid,
  List,
  MapPin,
  MessageSquareWarning,
  Minus,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldOff,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';
import { BRAND } from '@/config/brand';
import { getSupportRequestUrl, getSubjectEmailUrl } from '@/utils/contactLinks';
import { Badge, Button, Card, Input, Label, Modal, Select, StatCard } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import {
  calculateCreditSummary,
  calculateGSTLine,
  getBuyerOrderModificationStatus,
  resolveEffectiveDiscountPct,
  resolveEffectivePrice,
} from '@/services/businessRules';
import {
  computePeriodLedgerWithOpeningBalance,
  getFYDateRange,
  getFYMonths,
  getIndianFYCode,
  listAvailableFYs,
} from '@/utils/financialYear';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import {
  downloadChallanPDF,
  downloadCreditDebitNotePDF,
  downloadInvoicePDF,
  downloadLedgerStatementPDF,
  exportToExcel,
} from '@/services/documents';
import { Order } from '@/types/database';
import { OrderComplaintModal } from '@/buyer/OrderComplaintModal';
import { SupplierComplaintModal } from '@/buyer/SupplierComplaintModal';
import { OrderStatusTracker } from '@/buyer/OrderStatusTracker';
import { buildLedgerSiteMap } from '@/utils/ledgerSite';
import { toast } from 'sonner';

function useBuyerContext() {
  const store = useAppStore();
  const buyerOrgId = store.session?.account.buyerOrgId;
  const allowedSiteIds = store.session?.account.allowedSiteIds;
  const connected = store.customers.filter((c) => c.buyer_org_id === buyerOrgId);
  const activeTenantId = store.session?.activeBuyerSupplierTenantId ?? connected[0]?.tenant_id ?? '';
  const activeSupplier = store.tenants.find((t) => t.id === activeTenantId);
  const activeCustomer = connected.find((c) => c.tenant_id === activeTenantId);
  const allSites = store.sites.filter((s) => s.tenant_id === activeTenantId && s.customer_id === activeCustomer?.id);
  const availableSites = allowedSiteIds ? allSites.filter((s) => allowedSiteIds.includes(s.id)) : allSites;

  const cartKey = activeCustomer ? store.getCartKey(activeTenantId, activeCustomer.id) : '';
  const cart = cartKey ? store.carts[cartKey] : undefined;
  const selectedSiteId = cart?.site_id || availableSites[0]?.id || '';
  const buyerDisplayName =
    activeCustomer?.contact_person?.trim() ||
    store.session?.user.full_name?.trim() ||
    activeCustomer?.business_name?.trim() ||
    'Customer';

  return {
    ...store,
    connected,
    activeTenantId,
    activeSupplier,
    activeCustomer,
    buyerDisplayName,
    availableSites,
    cart,
    selectedSiteId,
  };
}

export function BuyerHomePage() {
  const navigate = useNavigate();
  const [homeSearch, setHomeSearch] = useState('');
  const {
    connected,
    activeTenantId,
    activeSupplier,
    activeCustomer,
    buyerDisplayName,
    availableSites,
    selectedSiteId,
    cart,
    orders,
    ledgerEntries,
    products,
    customerPrices,
    sitePrices,
    updateCartMeta,
    setCartItems,
    updateCartItem,
  } = useBuyerContext();

  if (!activeCustomer || !activeSupplier) {
    return <Card className="p-8 text-center text-sm text-[#64748B]">No supplier connections found.</Card>;
  }

  const siteOptions = availableSites.map((s) => ({
    value: s.id,
    label: s.site_name,
    sublabel: [s.city, s.site_code].filter(Boolean).join(' • ') || undefined,
  }));

  const credit = calculateCreditSummary({
    creditLimit: activeCustomer.credit_limit,
    creditLimitEnabled: activeCustomer.credit_limit_enabled,
    ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === activeTenantId),
    orders: orders.filter((o) => o.tenant_id === activeTenantId),
    customerId: activeCustomer.id,
  });

  const myOrders = orders.filter((o) => o.tenant_id === activeTenantId && o.customer_id === activeCustomer.id);
  const pendingOrders = myOrders.filter((o) => ['pending', 'accepted', 'processing'].includes(o.status)).length;
  const activeOrder = myOrders.find((o) => ['pending', 'accepted', 'processing', 'partially_delivered'].includes(o.status)) ?? myOrders[0];
  const frequentProducts = products.filter((p) => p.tenant_id === activeTenantId && !p.is_archived).slice(0, 6);
  const selectedSiteName = availableSites.find((s) => s.id === selectedSiteId)?.site_name ?? '';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const handleRepeatLastOrder = () => {
    const last = myOrders[0];
    if (!last) {
      toast.info('No previous order to repeat.');
      return;
    }
    setCartItems(
      activeTenantId,
      activeCustomer.id,
      selectedSiteId,
      last.items.map((it) => ({ product_id: it.product_id, quantity: it.ordered_qty }))
    );
    toast.success(`Loaded items from ${last.order_number} into cart`);
    navigate('/buyer/cart');
  };

  const handleHomeSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = homeSearch.trim();
    navigate(q ? `/buyer/products?q=${encodeURIComponent(q)}` : '/buyer/products');
  };

  const getCartQty = (productId: string) =>
    cart?.items.find((ci) => ci.product_id === productId)?.quantity ?? 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Personalized Clean Header Card (no duplicate supplier switcher) */}
      <div className="rounded-2xl border border-[#E4E7EC] bg-white p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold text-[#101828] tracking-tight">
              {greeting}, {buyerDisplayName}
            </h1>
            <p className="text-xs sm:text-sm text-[#475467] mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>Ordering from <strong className="text-[#101828]">{activeSupplier.name}</strong></span>
              {selectedSiteName && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-[#167A45] font-medium">
                    <MapPin className="w-3.5 h-3.5" /> {selectedSiteName}
                  </span>
                </>
              )}
            </p>
          </div>
          {availableSites.length > 0 && (
            <SearchableSelect
              ariaLabel="Select Delivery Site"
              value={selectedSiteId}
              options={siteOptions}
              onChange={(val) => updateCartMeta(activeTenantId, activeCustomer.id, { site_id: val })}
              icon={MapPin}
              variant="emerald"
              searchPlaceholder="Search site name or city..."
              emptyText="No sites match"
              dropdownAlign="right"
              className="w-full sm:w-56"
            />
          )}
        </div>

        {/* Prominent Product Search */}
        <form onSubmit={handleHomeSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={homeSearch}
            onChange={(e) => setHomeSearch(e.target.value)}
            placeholder="Search milk, paneer, groceries..."
            className="pl-10 pr-20 h-11 rounded-xl border-[#E4E7EC] bg-[#F7F9FB] focus:bg-white text-sm"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-3 rounded-lg bg-[#167A45] text-white text-xs font-semibold hover:bg-[#116338]"
          >
            Search
          </button>
        </form>

        {/* Two Primary Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/buyer/products" className="flex-1 sm:flex-none">
            <Button className="w-full sm:w-auto h-10 bg-[#167A45] hover:bg-[#116338] text-white">
              <Package className="w-4 h-4" /> Browse Catalogue
            </Button>
          </Link>
          {myOrders.length > 0 && (
            <Button
              variant="outline"
              onClick={handleRepeatLastOrder}
              className="flex-1 sm:flex-none h-10 border-[#E4E7EC] text-[#101828]"
            >
              <RotateCcw className="w-4 h-4" /> Repeat Last Order
            </Button>
          )}
          <Link
            to="/buyer/account#order-permissions"
            className={`sm:ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium border transition-colors ${
              activeCustomer.allow_supplier_order_entry !== false
                ? 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]'
                : 'bg-[#F7F9FB] text-[#475467] border-[#E4E7EC] hover:bg-[#F2F4F7]'
            }`}
          >
            {activeCustomer.allow_supplier_order_entry !== false ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[#167A45]" />
            ) : (
              <ShieldOff className="w-3.5 h-3.5 text-[#667085]" />
            )}
            <span>Supplier ordering: {activeCustomer.allow_supplier_order_entry !== false ? 'On' : 'Off'}</span>
            <span className="text-[#167A45] font-semibold">Manage →</span>
          </Link>
        </div>
      </div>

      {/* Compact 2x2 / 4-col Financial Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Outstanding Balance" value={formatINR(credit.outstanding)} tone="warning" />
        <StatCard
          label="Available Credit"
          value={credit.creditLimitEnabled ? formatINR(credit.available) : 'Unlimited'}
          tone="success"
          icon={<CreditCard className="w-4 h-4" />}
        />
        <StatCard label="Pending Orders" value={pendingOrders} tone="info" icon={<ClipboardList className="w-4 h-4" />} />
        <StatCard label="Connected Suppliers" value={connected.length} icon={<Building2 className="w-4 h-4" />} />
      </div>

      {/* Compact Active / Latest Order Tracking Card */}
      {activeOrder && (
        <Link
          to="/buyer/orders"
          className="block rounded-xl border border-[#E4E7EC] bg-white px-4 py-3 hover:border-[#167A45]/40 transition-colors"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <Truck className="w-4 h-4 text-[#167A45] shrink-0" />
              <span className="font-mono text-xs font-semibold text-[#101828]">{activeOrder.order_number}</span>
              <Badge
                variant={
                  activeOrder.status === 'delivered'
                    ? 'success'
                    : activeOrder.status === 'pending'
                      ? 'warning'
                      : activeOrder.status === 'rejected' || activeOrder.status === 'cancelled'
                        ? 'danger'
                        : 'info'
                }
              >
                {activeOrder.status.replace('_', ' ')}
              </Badge>
              <span className="text-xs text-[#667085]">
                Delivery: {formatDateIN(activeOrder.delivery_date)}
              </span>
            </div>
            <span className="text-xs font-semibold text-[#167A45]">Track Order →</span>
          </div>
        </Link>
      )}

      {/* Frequently Ordered Products with direct + Add / Stepper */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#101828]">Frequently Ordered</h2>
            {selectedSiteName && (
              <p className="text-xs text-[#667085]">Prices shown for {selectedSiteName}</p>
            )}
          </div>
          <Link to="/buyer/products" className="text-xs font-semibold text-[#167A45] hover:underline">
            View All →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {frequentProducts.map((p) => {
            const { rate } = resolveEffectivePrice({
              product: p,
              customerId: activeCustomer.id,
              siteId: selectedSiteId,
              customerPrices,
              sitePrices,
            });
            const qty = getCartQty(p.id);
            const step = p.qty_increment > 0 ? p.qty_increment : 1;
            return (
              <div
                key={p.id}
                className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                  qty > 0 ? 'bg-[#F0FDF4] border-[#ABEFC6]' : 'bg-white border-[#E4E7EC]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="w-11 h-11 rounded-lg object-cover border border-[#E4E7EC] shrink-0"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-[#ECFDF3] text-[#167A45] flex items-center justify-center shrink-0">
                      <Package className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101828] truncate">{p.name}</p>
                    <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                      <strong className="text-[#167A45]">{formatINR(rate)}</strong> / {p.unit_code}
                    </p>
                  </div>
                </div>

                {qty <= 0 ? (
                  <button
                    type="button"
                    aria-label={`Add ${p.name}`}
                    onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, p.id, step)}
                    className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-[#167A45] bg-white text-[#167A45] text-xs font-semibold hover:bg-[#ECFDF3] shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Decrease ${p.name}`}
                      onClick={() =>
                        updateCartItem(
                          activeTenantId,
                          activeCustomer.id,
                          selectedSiteId,
                          p.id,
                          Math.max(0, Math.round((qty - step) * 1000) / 1000)
                        )
                      }
                      className="w-8 h-8 rounded-lg border border-[#E4E7EC] bg-white flex items-center justify-center hover:bg-[#F2F4F7]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-9 text-center text-xs font-semibold text-[#101828] tabular-nums">{qty}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${p.name}`}
                      onClick={() =>
                        updateCartItem(
                          activeTenantId,
                          activeCustomer.id,
                          selectedSiteId,
                          p.id,
                          Math.round((qty + step) * 1000) / 1000
                        )
                      }
                      className="w-8 h-8 rounded-lg bg-[#167A45] text-white flex items-center justify-center hover:bg-[#116338]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Access 3x2 / 6-col Grid */}
      <div>
        <h2 className="text-sm font-semibold text-[#101828] mb-2.5">Quick Access</h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {[
            { to: '/buyer/orders?tab=challans', label: 'Challans', icon: Truck },
            { to: '/buyer/orders?tab=invoices', label: 'Invoices', icon: FileText },
            { to: '/buyer/orders?tab=ledger', label: 'Ledger', icon: BookOpen },
            { to: '/buyer/orders?tab=complaints', label: 'Complaints', icon: MessageSquareWarning },
            { to: '/buyer/orders?tab=notes', label: 'Credit Notes', icon: FileDown },
            { to: '/buyer/account#order-permissions', label: 'Permissions', icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                className="rounded-xl border border-[#E4E7EC] bg-white p-3 flex flex-col items-center justify-center gap-1.5 text-center hover:border-[#167A45]/40 hover:bg-[#F0FDF4]/40 transition-colors"
              >
                <span className="w-9 h-9 rounded-lg bg-[#ECFDF3] text-[#167A45] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-medium text-[#344054] leading-tight">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function BuyerCataloguePage() {
  const [searchParams] = useSearchParams();
  const {
    activeTenantId,
    activeCustomer,
    availableSites,
    selectedSiteId,
    products,
    categories,
    customerPrices,
    sitePrices,
    cart,
    updateCartItem,
    updateCartMeta,
  } = useBuyerContext();

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [catId, setCatId] = useState('all');
  const [view, setView] = useState<'grid' | 'list'>('list');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);

  const tCats = categories.filter((c) => c.tenant_id === activeTenantId);
  const tProds = useMemo(
    () =>
      products
        .filter((p) => p.tenant_id === activeTenantId && !p.is_archived && p.is_available)
        .filter((p) => (catId === 'all' ? true : p.category_id === catId))
        .filter((p) => `${p.name} ${p.product_code} ${p.description ?? ''}`.toLowerCase().includes(search.toLowerCase())),
    [products, activeTenantId, catId, search]
  );

  const pagedProds = useMemo(() => paginateSlice(tProds, page, pageSize), [tProds, page, pageSize]);

  if (!activeCustomer) return null;

  const getQty = (pid: string) => cart?.items.find((i) => i.product_id === pid)?.quantity ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0F172A]">Quick Order Catalogue</h1>
          <p className="text-xs text-[#64748B]">{tProds.length} products available • Enter quantities for instant ordering</p>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#15803D]" />
          <Select
            aria-label="Delivery Site"
            value={selectedSiteId}
            onChange={(e) => updateCartMeta(activeTenantId, activeCustomer.id, { site_id: e.target.value })}
            className="w-48 text-xs"
          >
            {availableSites.map((s) => <option key={s.id} value={s.id}>{s.site_name}</option>)}
          </Select>
        </div>
      </div>

      <Card className="p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search products or description..." className="pl-9" />
        </div>
        <Select value={catId} onChange={(e) => { setCatId(e.target.value); setPage(1); }} className="w-44">
          <option value="all">All Categories</option>
          {tCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <div className="flex rounded-lg border border-[#E2E8F0] p-0.5 bg-[#F8FAFC]">
          <button
            type="button"
            onClick={() => setView('grid')}
            aria-label="Grid view"
            className={`px-2.5 py-1.5 rounded-md text-xs flex items-center gap-1 transition-colors ${view === 'grid' ? 'bg-white text-[#15803D] shadow-sm font-medium' : 'text-[#64748B]'}`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setView('list')}
            aria-label="List view"
            className={`px-2.5 py-1.5 rounded-md text-xs flex items-center gap-1 transition-colors ${view === 'list' ? 'bg-white text-[#15803D] shadow-sm font-medium' : 'text-[#64748B]'}`}
          >
            <List className="w-3.5 h-3.5" />
          </button>
        </div>
      </Card>

      {tProds.length === 0 ? (
        <Card className="p-10 text-center">
          <Package className="w-8 h-8 text-[#CBD5E1] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#0F172A]">No matching products found</p>
          <p className="text-xs text-[#64748B] mt-0.5">Try clearing your search or selecting another category.</p>
        </Card>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {pagedProds.map((p) => {
            const { rate, source } = resolveEffectivePrice({
              product: p,
              customerId: activeCustomer.id,
              siteId: selectedSiteId,
              customerPrices,
              sitePrices,
            });
            const qty = getQty(p.id);
            return (
              <Card
                key={p.id}
                className={`overflow-hidden flex flex-col justify-between transition-all hover:shadow-md ${qty > 0 ? 'ring-2 ring-[#15803D]/40 border-[#15803D]' : ''}`}
              >
                <div>
                  <div className="relative h-40 w-full bg-[#F8FAFC] flex items-center justify-center overflow-hidden">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-[#94A3B8]">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#15803D] flex items-center justify-center">
                          <Package className="w-6 h-6" />
                        </div>
                        <span className="text-[10px]">No image</span>
                      </div>
                    )}
                    {p.category_name && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-sm text-[10px] font-medium text-[#0F172A] shadow-sm">
                        {p.category_name}
                      </span>
                    )}
                    {source !== 'default' && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#15803D] text-white text-[10px] font-medium capitalize shadow-sm">
                        {source} rate
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 pb-0">
                    <h3 className="text-sm font-semibold text-[#0F172A] line-clamp-1">{p.name}</h3>
                    {p.description ? (
                      <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">{p.description}</p>
                    ) : (
                      <p className="text-[11px] text-[#94A3B8] mt-1">Min order: {formatQty(p.min_order_qty)} {p.unit_code}</p>
                    )}
                  </div>
                </div>

                <div className="p-3.5 pt-3 mt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-base font-bold text-[#15803D] tabular-nums">{formatINR(rate)}</span>
                    <span className="text-[11px] text-[#64748B] ml-1">/{p.unit_code}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {qty > 0 ? (
                      <>
                        <button
                          type="button"
                          aria-label={`Decrease ${p.name}`}
                          onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, p.id, Math.max(0, qty - p.qty_increment))}
                          className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center hover:bg-[#F1F5F9]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          aria-label={`Quantity for ${p.name}`}
                          value={qty}
                          onChange={(e) => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, p.id, Number(e.target.value) || 0)}
                          className="w-12 h-8 text-center border border-[#15803D]/40 bg-emerald-50/40 rounded-lg text-xs font-semibold tabular-nums text-[#0F172A]"
                        />
                        <button
                          type="button"
                          aria-label={`Increase ${p.name}`}
                          onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, p.id, qty + p.qty_increment)}
                          className="w-8 h-8 rounded-lg bg-[#15803D] text-white flex items-center justify-center hover:bg-[#14532D]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        aria-label={`Add ${p.name}`}
                        onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, p.id, Math.max(p.min_order_qty, p.qty_increment))}
                        className="h-8 px-3 text-xs"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-[#E2E8F0]">
            {pagedProds.map((p) => {
              const { rate, source } = resolveEffectivePrice({
                product: p,
                customerId: activeCustomer.id,
                siteId: selectedSiteId,
                customerPrices,
                sitePrices,
              });
              const qty = getQty(p.id);
              return (
                <div key={p.id} className="p-3 sm:px-4 flex items-center justify-between gap-3 hover:bg-[#F8FAFC]">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.name}
                        className="w-14 h-14 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-emerald-50 border border-emerald-100 text-[#15803D] flex items-center justify-center shrink-0">
                        <Package className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#0F172A] truncate">{p.name}</p>
                      {p.description && (
                        <p className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">{p.description}</p>
                      )}
                      <p className="text-xs text-[#64748B] mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#15803D] tabular-nums">{formatINR(rate)}</span>
                        <span>/{p.unit_code}</span>
                        {source !== 'default' && <Badge variant="default" className="text-[10px] capitalize">{source} price</Badge>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Decrease ${p.name}`}
                      onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, p.id, Math.max(0, qty - p.qty_increment))}
                      className="w-8 h-8 rounded-lg border border-[#E2E8F0] flex items-center justify-center hover:bg-[#F1F5F9]"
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
                      onChange={(e) => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, p.id, Number(e.target.value) || 0)}
                      className="w-14 h-8 text-center border border-[#E2E8F0] rounded-lg text-xs font-semibold tabular-nums"
                    />
                    <button
                      type="button"
                      aria-label={`Increase ${p.name}`}
                      onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, p.id, qty + p.qty_increment)}
                      className="w-8 h-8 rounded-lg bg-[#15803D] text-white flex items-center justify-center hover:bg-[#14532D]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {tProds.length > 0 && (
        <Card className="overflow-hidden">
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={tProds.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      )}
    </div>
  );
}

export function BuyerCartPage() {
  const navigate = useNavigate();
  const {
    activeTenantId,
    activeSupplier,
    activeCustomer,
    availableSites,
    selectedSiteId,
    products,
    customerPrices,
    sitePrices,
    orders,
    ledgerEntries,
    cart,
    updateCartItem,
    updateCartMeta,
    clearCart,
    placeOrder,
  } = useBuyerContext();

  if (!activeCustomer || !activeSupplier) return null;

  const site = availableSites.find((s) => s.id === selectedSiteId);
  const { discountPct } = resolveEffectiveDiscountPct({
    customerDiscountPct: activeCustomer.default_discount_pct,
    siteDiscountPct: site?.site_discount_pct,
  });
  const isInter = activeSupplier.state_code !== activeCustomer.state_code;

  let subtotal = 0;
  let discount = 0;
  let taxable = 0;
  let tax = 0;
  let total = 0;

  const lines = (cart?.items ?? [])
    .map((ci) => {
      const prod = products.find((p) => p.id === ci.product_id);
      if (!prod) return null;
      const { rate, source } = resolveEffectivePrice({
        product: prod,
        customerId: activeCustomer.id,
        siteId: selectedSiteId,
        customerPrices,
        sitePrices,
      });
      const calc = calculateGSTLine({
        quantity: ci.quantity,
        rate,
        discountPct,
        gstRatePct: prod.gst_rate_pct,
        isInterState: isInter,
        gstRegistered: activeSupplier.gst_registered,
      });
      subtotal += calc.grossAmount;
      discount += calc.discountAmount;
      taxable += calc.taxableAmount;
      tax += calc.taxAmount;
      total += calc.lineTotal;
      return { prod, quantity: ci.quantity, rate, source, lineTotal: calc.lineTotal };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const cgst = isInter ? 0 : Math.round((tax / 2) * 100) / 100;
  const sgst = isInter ? 0 : Math.round((tax - cgst) * 100) / 100;
  const igst = isInter ? tax : 0;

  const credit = calculateCreditSummary({
    creditLimit: activeCustomer.credit_limit,
    creditLimitEnabled: activeCustomer.credit_limit_enabled,
    ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === activeTenantId),
    orders: orders.filter((o) => o.tenant_id === activeTenantId),
    customerId: activeCustomer.id,
  });

  const creditUsedPct =
    credit.creditLimit > 0
      ? Math.min(100, Math.round(((credit.outstanding + credit.reserved + total) / credit.creditLimit) * 100))
      : 0;
  const exceedsCredit = credit.creditLimitEnabled && total > credit.available;

  const handlePlaceOrder = () => {
    if (activeCustomer.orders_paused) {
      toast.error(
        activeCustomer.orders_paused_reason ||
          'Orders are temporarily paused due to overdue balance. Please clear dues or contact your supplier.'
      );
      return;
    }
    const res = placeOrder({
      tenantId: activeTenantId,
      customerId: activeCustomer.id,
      siteId: selectedSiteId,
      deliveryDate: cart?.delivery_date || new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      items: lines.map((l) => ({ product_id: l.prod.id, quantity: l.quantity })),
      remarks: cart?.remarks,
      source: 'customer_portal',
      idempotencyKey: `buyer_${activeTenantId}_${Date.now()}`,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    clearCart(activeTenantId, activeCustomer.id);
    toast.success(`Order ${res.order?.order_number} placed successfully!`);
    navigate('/buyer/orders');
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      {/* Modern Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-[#64748B] flex items-center gap-1.5">
            <Link to="/buyer/products" className="hover:text-[#15803D]">Catalogue</Link>
            <span>/</span>
            <span className="text-[#0F172A]">Shopping Cart</span>
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <h1 className="text-xl font-bold text-[#0F172A]">Shopping Cart — {activeSupplier.name}</h1>
            <Badge variant="success">{lines.length} Item{lines.length === 1 ? '' : 's'}</Badge>
          </div>
          {site && (
            <p className="inline-flex items-center gap-1 text-xs text-[#475569] mt-1">
              <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
              Delivering to: <strong>{site.site_name}</strong>{site.city ? ` • ${site.city}` : ''}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/buyer/products">
            <Button size="sm" variant="outline">
              <Package className="w-3.5 h-3.5" /> Continue Shopping
            </Button>
          </Link>
          {lines.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="border-red-200 text-[#DC2626] hover:bg-red-50"
              onClick={() => {
                clearCart(activeTenantId, activeCustomer.id);
                toast.info('Cart cleared');
              }}
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Cart
            </Button>
          )}
        </div>
      </div>

      {lines.length === 0 ? (
        <Card className="p-12 text-center space-y-3 rounded-2xl">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#15803D] flex items-center justify-center mx-auto">
            <ShoppingCart className="w-7 h-7" />
          </div>
          <p className="text-base font-bold text-[#0F172A]">Your cart for {activeSupplier.name} is empty</p>
          <p className="text-xs text-[#64748B] max-w-sm mx-auto">
            Browse the Quick Order Catalogue to add products at your contract or site-wise pricing.
          </p>
          <div className="pt-1">
            <Link to="/buyer/products"><Button><Package className="w-4 h-4" /> Browse Catalogue</Button></Link>
          </div>
        </Card>
      ) : (
        <div className="grid lg:grid-cols-3 gap-5 items-start">
          {/* Left: Cart Items + Delivery Card */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="rounded-2xl overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                <span className="text-sm font-bold text-[#0F172A]">Items in Your Cart</span>
                <span className="text-xs text-[#64748B]">{lines.length} product{lines.length === 1 ? '' : 's'}</span>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {lines.map(({ prod, quantity, rate, source, lineTotal }) => (
                  <div key={prod.id} className="p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-[#F8FAFC]/60 transition-colors">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {prod.image_url ? (
                        <img
                          src={prod.image_url}
                          alt={prod.name}
                          className="w-14 h-14 rounded-xl object-cover border border-[#E2E8F0] shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-emerald-50 border border-emerald-100 text-[#15803D] flex items-center justify-center shrink-0">
                          <Package className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] truncate">{prod.name}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-[#64748B]">
                          <span className="font-semibold text-[#15803D] tabular-nums">{formatINR(rate)}/{prod.unit_code}</span>
                          {prod.hsn_sac_code && <span>• HSN {prod.hsn_sac_code}</span>}
                          <Badge variant="neutral" className="text-[9px]">GST {prod.gst_rate_pct}%</Badge>
                          {source !== 'default' && (
                            <Badge variant="success" className="text-[9px] capitalize">{source} Rate</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 ml-auto">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Decrease ${prod.name}`}
                          onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, prod.id, Math.max(0, quantity - prod.qty_increment))}
                          className="w-8 h-8 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center hover:bg-[#F1F5F9]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          aria-label={`Quantity for ${prod.name}`}
                          value={quantity}
                          onChange={(e) => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, prod.id, Number(e.target.value) || 0)}
                          className="w-14 h-8 text-center border border-[#15803D]/40 bg-emerald-50/40 rounded-lg text-xs font-bold tabular-nums"
                        />
                        <button
                          type="button"
                          aria-label={`Increase ${prod.name}`}
                          onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, prod.id, quantity + prod.qty_increment)}
                          className="w-8 h-8 rounded-lg bg-[#15803D] text-white flex items-center justify-center hover:bg-[#14532D]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="w-24 text-right">
                        <p className="text-sm font-bold text-[#0F172A] tabular-nums">{formatINR(lineTotal)}</p>
                        <p className="text-[10px] text-[#64748B]">incl. GST</p>
                      </div>

                      <button
                        type="button"
                        aria-label={`Remove ${prod.name}`}
                        onClick={() => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, prod.id, 0)}
                        className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Delivery Date & Instructions */}
            <Card className="p-4 sm:p-5 rounded-2xl space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#15803D]" />
                Delivery Date &amp; Instructions
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label>Preferred Delivery Date</Label>
                  <Input
                    type="date"
                    value={cart?.delivery_date || new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                    onChange={(e) => updateCartMeta(activeTenantId, activeCustomer.id, { delivery_date: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Order Remarks / Delivery Slot</Label>
                  <Input
                    value={cart?.remarks || ''}
                    onChange={(e) => updateCartMeta(activeTenantId, activeCustomer.id, { remarks: e.target.value })}
                    placeholder="e.g. Morning 6 AM gate delivery"
                  />
                </div>
              </div>
            </Card>
          </div>

          {/* Right: Sticky Order Summary & Credit Meter */}
          <Card className="p-5 rounded-2xl space-y-4 lg:sticky lg:top-20 border-emerald-200/80 shadow-sm">
            <h3 className="text-sm font-bold text-[#0F172A]">Order Summary</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Subtotal</span>
                <span className="font-medium tabular-nums">{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Trade Discount ({discountPct}%)</span>
                  <span className="font-medium tabular-nums text-[#16A34A]">-{formatINR(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#64748B]">Taxable Value</span>
                <span className="font-medium tabular-nums">{formatINR(taxable)}</span>
              </div>
              {isInter ? (
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Estimated IGST</span>
                  <span className="font-medium tabular-nums">{formatINR(igst)}</span>
                </div>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Estimated CGST</span>
                    <span className="font-medium tabular-nums">{formatINR(cgst)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Estimated SGST</span>
                    <span className="font-medium tabular-nums">{formatINR(sgst)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between items-baseline pt-3 border-t border-[#E2E8F0]">
                <span className="text-sm font-bold text-[#0F172A]">Estimated Total</span>
                <span className="text-lg font-bold tabular-nums text-[#15803D]">{formatINR(total)}</span>
              </div>
            </div>

            {/* Credit Limit Progress Bar */}
            <div className={`p-3 rounded-xl border text-xs space-y-2 ${exceedsCredit ? 'bg-[#FEF3F2] border-[#FECDCA]' : 'bg-[#F0FDF4] border-[#ABEFC6]'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#101828]">Available Credit</span>
                <Badge variant={exceedsCredit ? 'danger' : 'success'} className="text-[9px]">
                  {exceedsCredit ? 'Exceeds Limit' : credit.creditLimitEnabled ? 'Within Limit' : 'No Limit Set'}
                </Badge>
              </div>
              <p className={`text-sm font-bold tabular-nums ${exceedsCredit ? 'text-[#B42318]' : 'text-[#167A45]'}`}>
                {credit.creditLimitEnabled ? formatINR(credit.available) : 'Unlimited'}
              </p>
              {credit.creditLimitEnabled && credit.creditLimit > 0 && (
                <>
                  <div className="w-full h-2 rounded-full bg-white/80 overflow-hidden border border-black/5">
                    <div
                      className={`h-full rounded-full transition-all ${exceedsCredit ? 'bg-[#B42318]' : 'bg-[#167A45]'}`}
                      style={{ width: `${creditUsedPct}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-[#667085]">
                    Credit limit: {formatINR(credit.creditLimit)} • Projected usage: {creditUsedPct}%
                  </p>
                </>
              )}
            </div>

            {activeCustomer.orders_paused && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#B42318] space-y-1">
                <p className="font-bold">Orders Temporarily Paused</p>
                <p>
                  {activeCustomer.orders_paused_reason ||
                    'Your account has overdue payments. Please clear dues or contact your supplier to resume placing new orders.'}
                </p>
              </div>
            )}

            <Button
              className="w-full h-11 text-sm font-semibold"
              onClick={handlePlaceOrder}
              disabled={Boolean(activeCustomer.orders_paused)}
            >
              {activeCustomer.orders_paused ? 'Orders Temporarily Paused' : `Place Order • ${formatINR(total)}`}
            </Button>
            <p className="text-[10px] text-center text-[#64748B] flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
              Authoritative rates &amp; GST verified server-side on order placement.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}

type BuyerDocTab = 'orders' | 'challans' | 'invoices' | 'notes' | 'complaints' | 'ledger';

export function BuyerOrdersPage() {
  const {
    session,
    activeTenantId,
    activeSupplier,
    activeCustomer,
    availableSites,
    sites,
    products,
    orders,
    deliveries,
    invoices,
    creditNotes,
    debitNotes,
    issues,
    ledgerEntries,
    businessSettings,
    submitComplaint,
    buyerDeleteOrder,
  } = useBuyerContext();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: BuyerDocTab =
    rawTab === 'challans' || rawTab === 'invoices' || rawTab === 'notes' || rawTab === 'complaints' || rawTab === 'ledger' ? rawTab : 'orders';

  const setActiveTab = (tab: BuyerDocTab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [complaintOrder, setComplaintOrder] = useState<Order | null>(null);
  const [supplierComplaintOpen, setSupplierComplaintOpen] = useState(false);

  // Delete order state & periodic countdown refresh
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);
  const [isDeletingOrder, setIsDeletingOrder] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Scoped date range filter (default: last 90 days)
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 90);
    return d.toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [siteFilter, setSiteFilter] = useState<string>('all');

  const buyerRole = session?.account.buyerRole;
  const allowedSiteIds = session?.account.allowedSiteIds;
  const isSiteScoped = buyerRole === 'site_manager' || Boolean(allowedSiteIds);
  const allowedSiteSet = useMemo(
    () => new Set(availableSites.map((s) => s.id)),
    [availableSites]
  );

  const inRange = (dateStr?: string) => {
    if (!dateStr) return true;
    const d = dateStr.slice(0, 10);
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  };

  const myOrders = useMemo(() => {
    if (!activeCustomer) return [];
    return orders.filter(
      (o) =>
        o.tenant_id === activeTenantId &&
        o.customer_id === activeCustomer.id &&
        inRange(o.order_date) &&
        (!isSiteScoped || allowedSiteSet.has(o.site_id)) &&
        (siteFilter === 'all' || o.site_id === siteFilter)
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, activeTenantId, activeCustomer, fromDate, toDate, isSiteScoped, allowedSiteSet, siteFilter]);

  const myChallans = useMemo(() => {
    if (!activeCustomer) return [];
    return deliveries.filter(
      (d) =>
        d.tenant_id === activeTenantId &&
        d.customer_id === activeCustomer.id &&
        Boolean(d.challan_number) &&
        inRange(d.delivery_date) &&
        (!isSiteScoped || allowedSiteSet.has(d.site_id)) &&
        (siteFilter === 'all' || d.site_id === siteFilter)
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveries, activeTenantId, activeCustomer, fromDate, toDate, isSiteScoped, allowedSiteSet, siteFilter]);

  const myInvoices = useMemo(() => {
    if (!activeCustomer) return [];
    return invoices.filter(
      (i) =>
        i.tenant_id === activeTenantId &&
        i.customer_id === activeCustomer.id &&
        inRange(i.invoice_date) &&
        (!isSiteScoped || (Boolean(i.site_id) && allowedSiteSet.has(i.site_id!))) &&
        (siteFilter === 'all' || i.site_id === siteFilter)
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices, activeTenantId, activeCustomer, fromDate, toDate, isSiteScoped, allowedSiteSet, siteFilter]);

  const myInvoiceIdSet = useMemo(() => new Set(myInvoices.map((i) => i.id)), [myInvoices]);
  const myOrderIdSet = useMemo(() => new Set(myOrders.map((o) => o.id)), [myOrders]);
  const myDeliveryIdSet = useMemo(() => new Set(myChallans.map((d) => d.id)), [myChallans]);

  const myCreditNotes = useMemo(() => {
    if (!activeCustomer) return [];
    return creditNotes.filter(
      (cn) =>
        cn.tenant_id === activeTenantId &&
        cn.customer_id === activeCustomer.id &&
        inRange(cn.note_date) &&
        (!isSiteScoped || (Boolean(cn.invoice_id) && myInvoiceIdSet.has(cn.invoice_id!))) &&
        (siteFilter === 'all' || (Boolean(cn.invoice_id) && myInvoiceIdSet.has(cn.invoice_id!)))
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creditNotes, activeTenantId, activeCustomer, fromDate, toDate, isSiteScoped, myInvoiceIdSet, siteFilter]);

  const myDebitNotes = useMemo(() => {
    if (!activeCustomer) return [];
    return debitNotes.filter(
      (dn) =>
        dn.tenant_id === activeTenantId &&
        dn.customer_id === activeCustomer.id &&
        inRange(dn.note_date) &&
        (!isSiteScoped || (Boolean(dn.invoice_id) && myInvoiceIdSet.has(dn.invoice_id!))) &&
        (siteFilter === 'all' || (Boolean(dn.invoice_id) && myInvoiceIdSet.has(dn.invoice_id!)))
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debitNotes, activeTenantId, activeCustomer, fromDate, toDate, isSiteScoped, myInvoiceIdSet, siteFilter]);

  const myIssues = useMemo(() => {
    if (!activeCustomer) return [];
    return issues.filter(
      (iss) =>
        iss.tenant_id === activeTenantId &&
        iss.customer_id === activeCustomer.id &&
        (!isSiteScoped ||
          (Boolean(iss.order_id) && myOrderIdSet.has(iss.order_id!)) ||
          (Boolean(iss.delivery_id) && myDeliveryIdSet.has(iss.delivery_id!)) ||
          (Boolean(iss.invoice_id) && myInvoiceIdSet.has(iss.invoice_id!)))
    );
  }, [issues, activeTenantId, activeCustomer, isSiteScoped, myOrderIdSet, myDeliveryIdSet, myInvoiceIdSet]);

  const [ledgerFY, setLedgerFY] = useState<string>(() => getIndianFYCode());
  const [ledgerMonth, setLedgerMonth] = useState<string>('all');

  const rawBuyerLedger = useMemo(() => {
    if (!activeCustomer) return [];
    return ledgerEntries
      .filter((l) => l.tenant_id === activeTenantId && l.customer_id === activeCustomer.id)
      .sort((a, b) => a.entry_date.localeCompare(b.entry_date) || a.created_at.localeCompare(b.created_at));
  }, [ledgerEntries, activeTenantId, activeCustomer]);

  const buyerAvailableFYs = useMemo(
    () => listAvailableFYs(rawBuyerLedger.map((e) => e.entry_date)),
    [rawBuyerLedger]
  );

  const buyerFYMonths = useMemo(() => (ledgerFY === 'all' ? [] : getFYMonths(ledgerFY)), [ledgerFY]);

  const buyerLedgerRange = useMemo(() => {
    if (ledgerFY === 'all') {
      return { fromDate, toDate, label: `${formatDateIN(fromDate)} to ${formatDateIN(toDate)}` };
    }
    if (ledgerMonth !== 'all') {
      const m = buyerFYMonths.find((x) => x.value === ledgerMonth);
      if (m) return { fromDate: m.fromDate, toDate: m.toDate, label: `FY ${ledgerFY} • ${m.label}` };
    }
    return getFYDateRange(ledgerFY);
  }, [ledgerFY, ledgerMonth, buyerFYMonths, fromDate, toDate]);

  const buyerLedgerPeriod = useMemo(
    () => computePeriodLedgerWithOpeningBalance(rawBuyerLedger, buyerLedgerRange.fromDate, buyerLedgerRange.toDate),
    [rawBuyerLedger, buyerLedgerRange.fromDate, buyerLedgerRange.toDate]
  );

  const buyerOpeningBalance = buyerLedgerPeriod.openingBalance;
  const myLedger = buyerLedgerPeriod.entries;

  const myLedgerSiteMap = useMemo(
    () =>
      buildLedgerSiteMap({
        entries: myLedger,
        invoices: myInvoices,
        creditNotes: myCreditNotes,
        debitNotes: myDebitNotes,
        issues: myIssues,
        orders: myOrders,
        sites: availableSites,
      }),
    [myLedger, myInvoices, myCreditNotes, myDebitNotes, myIssues, myOrders, availableSites]
  );

  const myLedgerSiteNames = useMemo(() => {
    const rec: Record<string, string> = {};
    myLedgerSiteMap.forEach((site, entryId) => {
      rec[entryId] = site.site_name;
    });
    return rec;
  }, [myLedgerSiteMap]);

  if (!activeCustomer || !activeSupplier) return null;

  const settings = businessSettings.find((b) => b.tenant_id === activeTenantId);
  const totalDebit = buyerLedgerPeriod.totalDebit;
  const totalCredit = buyerLedgerPeriod.totalCredit;
  const closingBalance = buyerLedgerPeriod.closingBalance;
  const buyerLedgerExportSuffix =
    ledgerFY === 'all' ? `${fromDate}_to_${toDate}` : ledgerMonth !== 'all' ? ledgerMonth : `FY-${ledgerFY}`;

  const handleConfirmDeleteOrder = async () => {
    if (!deletingOrder) return;
    setIsDeletingOrder(true);
    try {
      const res = await buyerDeleteOrder(activeTenantId, deletingOrder.id);
      if (!res.ok) {
        toast.error(res.error ?? 'Could not delete order.');
        return;
      }
      toast.success(`Order ${deletingOrder.order_number} deleted.`);
      setDeletingOrder(null);
    } finally {
      setIsDeletingOrder(false);
    }
  };

  const tabs: { id: BuyerDocTab; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: 'orders', label: 'Orders', count: myOrders.length, icon: <ClipboardList className="w-3.5 h-3.5" /> },
    { id: 'challans', label: 'Challans', count: myChallans.length, icon: <Truck className="w-3.5 h-3.5" /> },
    { id: 'invoices', label: 'Invoices', count: myInvoices.length, icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'notes', label: 'Credit / Debit Notes', count: myCreditNotes.length + myDebitNotes.length, icon: <FileDown className="w-3.5 h-3.5" /> },
    { id: 'complaints', label: 'Complaints', count: myIssues.length, icon: <MessageSquareWarning className="w-3.5 h-3.5" /> },
    { id: 'ledger', label: 'Ledger', count: myLedger.length, icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  const linkedInvoiceForOrder = (o: Order | null) => {
    if (!o) return undefined;
    const orderDeliveryIds = new Set(myChallans.filter((d) => d.order_id === o.id).map((d) => d.id));
    const orderChallanNums = new Set(myChallans.filter((d) => d.order_id === o.id).map((d) => d.challan_number).filter(Boolean));
    const inv = myInvoices.find(
      (i) =>
        i.delivery_ids.some((id) => orderDeliveryIds.has(id)) ||
        i.items.some((it) => it.challan_ref && orderChallanNums.has(it.challan_ref))
    );
    return inv ? { id: inv.id, invoice_number: inv.invoice_number, invoice_date: inv.invoice_date } : undefined;
  };

  const activeProducts = products.filter((p) => p.tenant_id === activeTenantId && !p.is_archived);

  const openCreditNotePDF = (cn: typeof myCreditNotes[number]) => {
    const linkedIssue =
      (cn.issue_id ? issues.find((iss) => iss.id === cn.issue_id) : undefined) ??
      issues.find((iss) => iss.credit_note_id === cn.id);
    const pdfItems = linkedIssue
      ? linkedIssue.items
          .filter((it) => (it.approved_qty > 0 ? it.approved_qty : it.claimed_qty) > 0)
          .map((it) => {
            const qty = it.approved_qty > 0 ? it.approved_qty : it.claimed_qty;
            const taxable = Math.round(qty * it.unit_rate * 100) / 100;
            const tax = Math.round(taxable * (it.gst_rate_pct / 100) * 100) / 100;
            return {
              description: it.description || it.product_name,
              hsnSacCode: it.hsn_sac_code,
              unitCode: it.unit_code,
              quantity: qty,
              rate: it.unit_rate,
              gstRatePct: it.gst_rate_pct,
              taxableAmount: taxable,
              taxAmount: tax,
              lineTotal: Math.round((taxable + tax) * 100) / 100,
            };
          })
      : undefined;

    downloadCreditDebitNotePDF({
      type: 'credit_note',
      noteNumber: cn.credit_note_number,
      noteDate: cn.note_date,
      reason: linkedIssue?.category ?? cn.reason,
      remarks: cn.remarks || linkedIssue?.description,
      issueNumber: linkedIssue?.issue_number,
      orderNumber: linkedIssue?.order_number,
      originalInvoiceNumber: cn.original_invoice_number ?? linkedIssue?.reference_invoice_number,
      originalInvoiceDate: cn.original_invoice_date ?? linkedIssue?.reference_invoice_date,
      accountingReasonCode: cn.accounting_reason_code ?? linkedIssue?.accounting_reason_code,
      cgstAmount: cn.cgst_amount,
      sgstAmount: cn.sgst_amount,
      igstAmount: cn.igst_amount,
      isInterState: cn.is_inter_state ?? linkedIssue?.is_inter_state,
      items: pdfItems && pdfItems.length > 0 ? pdfItems : undefined,
      subtotalAmount: cn.subtotal_amount,
      taxAmount: cn.tax_amount,
      totalAmount: cn.total_amount,
      tenant: activeSupplier,
      customer: activeCustomer,
      settings,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0F172A]">
            Orders, Challans, Invoices &amp; Ledger — {activeSupplier.name}
          </h1>
          <p className="text-xs text-[#64748B]">
            Showing data for <strong>{activeCustomer.business_name}</strong> ({formatDateIN(fromDate)} to {formatDateIN(toDate)})
            {isSiteScoped
              ? ` • Restricted to your assigned site${availableSites.length === 1 ? `: ${availableSites[0].site_name}` : `s (${availableSites.length})`}`
              : ` • Viewing ${siteFilter === 'all' ? `All Sites (${availableSites.length})` : availableSites.find((s) => s.id === siteFilter)?.site_name ?? 'Selected Site'}`}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2 bg-white border border-[#E2E8F0] rounded-xl p-2 text-xs">
          {!isSiteScoped && availableSites.length > 1 && (
            <div>
              <span className="block text-[10px] text-[#64748B] font-medium">Delivery Site</span>
              <select
                value={siteFilter}
                onChange={(e) => setSiteFilter(e.target.value)}
                className="h-7 px-2 border border-[#CBD5E1] rounded-md text-xs text-[#0F172A] bg-white"
              >
                <option value="all">All Sites ({availableSites.length})</option>
                {availableSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.site_name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <span className="block text-[10px] text-[#64748B] font-medium">From Date</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-7 px-2 border border-[#CBD5E1] rounded-md text-xs text-[#0F172A]"
            />
          </div>
          <div>
            <span className="block text-[10px] text-[#64748B] font-medium">To Date</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-7 px-2 border border-[#CBD5E1] rounded-md text-xs text-[#0F172A]"
            />
          </div>
          <div className="flex gap-1">
            {[
              { label: '30d', days: 30 },
              { label: '90d', days: 90 },
              { label: '1y', days: 365 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  const end = new Date();
                  const start = new Date();
                  start.setDate(start.getDate() - p.days);
                  setFromDate(start.toISOString().slice(0, 10));
                  setToDate(end.toISOString().slice(0, 10));
                }}
                className="h-7 px-2 rounded-md border border-[#E2E8F0] hover:bg-[#F8FAFC] text-[11px] font-medium text-[#334155]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-[#15803D] text-white'
                  : 'bg-white border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                  isActive ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="font-semibold text-sm text-[#0F172A]">My Orders ({myOrders.length})</span>
            <span className="text-[11px] text-[#64748B]">Tap any order card to view &amp; download documents</span>
          </div>
          {myOrders.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[#64748B]">
              No orders found for {activeSupplier.name}.
            </Card>
          ) : (
            <div className="space-y-3">
              {myOrders.slice(0, 40).map((o) => {
                const site = sites.find((s) => s.id === o.site_id);
                const isExpanded = expandedOrderId === o.id;
                const orderChallans = myChallans.filter((d) => d.order_id === o.id);
                const challanNums = new Set(orderChallans.map((d) => d.challan_number).filter((n): n is string => Boolean(n)));
                const deliveryIds = new Set(orderChallans.map((d) => d.id));
                const orderInvoices = myInvoices.filter((inv) => {
                  const byDelivery = inv.delivery_ids.some((id) => deliveryIds.has(id));
                  const byChallanRef = inv.items.some((it) => it.challan_ref && challanNums.has(it.challan_ref));
                  return byDelivery || byChallanRef;
                });
                const orderInvoiceIds = new Set(orderInvoices.map((inv) => inv.id));
                const orderIssueCnIds = new Set(
                  myIssues
                    .filter((iss) => iss.order_id === o.id && iss.credit_note_id)
                    .map((iss) => iss.credit_note_id as string)
                );
                const orderCreditNotes = myCreditNotes.filter(
                  (cn) => orderIssueCnIds.has(cn.id) || (cn.invoice_id && orderInvoiceIds.has(cn.invoice_id))
                );
                const orderDebitNotes = myDebitNotes.filter(
                  (dn) => dn.invoice_id && orderInvoiceIds.has(dn.invoice_id)
                );
                const modStatus = getBuyerOrderModificationStatus({
                  order: o,
                  settings,
                  hasDeliveries: orderChallans.length > 0,
                  nowMs,
                });

                return (
                  <Card
                    key={o.id}
                    className={`overflow-hidden rounded-2xl transition-all ${
                      isExpanded ? 'border-[#15803D]/50 shadow-sm' : 'hover:border-emerald-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedOrderId(isExpanded ? null : o.id)}
                      className="w-full p-4 text-left touch-press"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-sm font-bold text-[#15803D]">{o.order_number}</span>
                            <Badge variant={o.status === 'delivered' ? 'success' : o.status === 'pending' ? 'warning' : o.status === 'rejected' || o.status === 'cancelled' ? 'danger' : 'info'}>
                              {o.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          {site && (
                            <p className="inline-flex items-center gap-1 text-xs text-[#475569] mt-1">
                              <MapPin className="w-3 h-3 text-[#15803D] shrink-0" />
                              <span className="truncate">{site.site_name}</span>
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {(o.source === 'supplier_admin' || o.source === 'sales_employee') && (
                              <Badge variant="warning" className="text-[9px]">Placed by Supplier</Badge>
                            )}
                            {orderInvoices.length > 0 && (
                              <Badge variant="success" className="text-[9px]">Invoiced</Badge>
                            )}
                            {orderCreditNotes.length > 0 && (
                              <Badge variant="warning" className="text-[9px]">CN ({orderCreditNotes.length})</Badge>
                            )}
                            {orderDebitNotes.length > 0 && (
                              <Badge variant="danger" className="text-[9px]">DN ({orderDebitNotes.length})</Badge>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[10px] font-medium uppercase tracking-wide text-[#64748B]">Total</p>
                          <p className="text-base font-bold text-[#0F172A] tabular-nums">{formatINR(o.total_amount)}</p>
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#15803D] mt-1">
                            {isExpanded ? (
                              <>Hide <ChevronUp className="w-3.5 h-3.5" /></>
                            ) : (
                              <>Docs <ChevronDown className="w-3.5 h-3.5" /></>
                            )}
                          </span>
                        </div>
                      </div>

                      <dl className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-[#F1F5F9] text-xs">
                        <div>
                          <dt className="text-[10px] font-medium uppercase tracking-wide text-[#64748B]">Order Date</dt>
                          <dd className="font-medium text-[#0F172A] mt-0.5">{formatDateIN(o.order_date)}</dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-medium uppercase tracking-wide text-[#64748B]">Delivery Date</dt>
                          <dd className="font-medium text-[#0F172A] mt-0.5">{formatDateIN(o.delivery_date)}</dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-medium uppercase tracking-wide text-[#64748B]">Items</dt>
                          <dd className="font-medium text-[#0F172A] mt-0.5">{o.items.length} item{o.items.length === 1 ? '' : 's'}</dd>
                        </div>
                      </dl>

                      <OrderStatusTracker
                        order={o}
                        isInvoiced={orderInvoices.length > 0}
                        deliveredDate={orderChallans[0]?.delivery_date}
                      />
                    </button>

                    {(modStatus.allowed || ['pending', 'draft'].includes(o.status)) && (
                      <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs">
                        {modStatus.allowed ? (
                          <>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#15803D]">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              {modStatus.isSameDayDelivery ? 'Same-day delivery' : 'Next-day+ delivery'} • {modStatus.remainingLabel} to edit/delete
                            </span>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2.5 text-[11px]"
                                onClick={() => navigate(`/buyer/orders/${o.id}/edit`)}
                              >
                                <Pencil className="w-3 h-3" /> Edit Order
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2.5 text-[11px] border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2]"
                                onClick={() => {
                                  setNowMs(Date.now());
                                  setDeletingOrder(o);
                                }}
                              >
                                <Trash2 className="w-3 h-3" /> Delete
                              </Button>
                            </div>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
                            <Clock className="w-3.5 h-3.5 shrink-0 text-[#94A3B8]" />
                            {modStatus.reason}
                          </span>
                        )}
                      </div>
                    )}

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 bg-[#F8FAFC] border-t border-[#E2E8F0] space-y-2.5">
                        <div className="flex flex-wrap gap-2 pt-1">
                          {orderChallans.map((d) => (
                            <React.Fragment key={d.id}>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  downloadChallanPDF({
                                    delivery: d,
                                    tenant: activeSupplier,
                                    customer: activeCustomer,
                                    site,
                                    order: o,
                                    showRates: false,
                                  })
                                }
                              >
                                <Truck className="w-3.5 h-3.5" /> Challan {d.challan_number}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  downloadChallanPDF({
                                    delivery: d,
                                    tenant: activeSupplier,
                                    customer: activeCustomer,
                                    site,
                                    order: o,
                                    showRates: true,
                                  })
                                }
                              >
                                <FileDown className="w-3.5 h-3.5" /> Challan (Rates)
                              </Button>
                            </React.Fragment>
                          ))}

                          {orderInvoices.map((inv) => (
                            <Button
                              key={inv.id}
                              size="sm"
                              onClick={() =>
                                downloadInvoicePDF({
                                  invoice: inv,
                                  tenant: activeSupplier,
                                  customer: activeCustomer,
                                  site: availableSites.find((s) => s.id === inv.site_id),
                                  settings,
                                })
                              }
                            >
                              <FileText className="w-3.5 h-3.5" /> Invoice {inv.invoice_number}
                            </Button>
                          ))}

                          {orderCreditNotes.map((cn) => (
                            <Button
                              key={cn.id}
                              size="sm"
                              variant="outline"
                              className="border-[#15803D]/40 text-[#15803D]"
                              onClick={() => openCreditNotePDF(cn)}
                            >
                              <FileDown className="w-3.5 h-3.5" /> Credit Note {cn.credit_note_number}
                            </Button>
                          ))}

                          {orderDebitNotes.map((dn) => (
                            <Button
                              key={dn.id}
                              size="sm"
                              variant="outline"
                              className="border-[#D97706]/40 text-[#B45309]"
                              onClick={() =>
                                downloadCreditDebitNotePDF({
                                  type: 'debit_note',
                                  noteNumber: dn.debit_note_number,
                                  noteDate: dn.note_date,
                                  reason: dn.reason,
                                  remarks: dn.remarks,
                                  subtotalAmount: dn.subtotal_amount,
                                  taxAmount: dn.tax_amount,
                                  totalAmount: dn.total_amount,
                                  tenant: activeSupplier,
                                  customer: activeCustomer,
                                })
                              }
                            >
                              <FileDown className="w-3.5 h-3.5" /> Debit Note {dn.debit_note_number}
                            </Button>
                          ))}

                          {['delivered', 'partially_delivered'].includes(o.status) && (
                            <Button size="sm" variant="outline" onClick={() => setComplaintOrder(o)}>
                              <MessageSquareWarning className="w-3.5 h-3.5" /> Raise Issue
                            </Button>
                          )}
                        </div>

                        {orderChallans.length === 0 && orderInvoices.length === 0 && orderCreditNotes.length === 0 && orderDebitNotes.length === 0 && (
                          <p className="text-[11px] text-[#64748B]">
                            No challan, invoice, or credit/debit note generated for this order yet.
                          </p>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'challans' && (
        <div className="space-y-3">
          <div className="px-1">
            <h2 className="font-semibold text-sm text-[#0F172A]">Delivery Challans ({myChallans.length})</h2>
            <p className="text-[11px] text-[#64748B]">Download A4 Delivery Challans with or without rates</p>
          </div>
          {myChallans.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[#64748B]">
              No delivery challans issued yet by {activeSupplier.name}.
            </Card>
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {myChallans.slice(0, 50).map((d) => {
                  const site = sites.find((s) => s.id === d.site_id);
                  const order = orders.find((o) => o.id === d.order_id);
                  const orderQty = order
                    ? order.items.reduce((s, it) => s + it.ordered_qty, 0)
                    : d.items.reduce((s, it) => s + it.delivered_qty, 0);
                  const deliveredQty = d.items.reduce((s, it) => s + it.delivered_qty, 0);
                  const isShort = deliveredQty < orderQty;
                  return (
                    <MobileDataCard
                      key={d.id}
                      title={<span className="font-mono font-bold text-[#0F172A]">{d.challan_number}</span>}
                      subtitle={site?.site_name ?? '—'}
                      badge={isShort ? <Badge variant="warning">Short</Badge> : <Badge variant="success">Complete</Badge>}
                      fields={[
                        { label: 'Date', value: formatDateIN(d.delivery_date) },
                        { label: 'Order #', value: <span className="font-mono">{d.order_number}</span> },
                        { label: 'Order Qty', value: formatQty(orderQty) },
                        {
                          label: 'Delivered Qty',
                          value: (
                            <span className={isShort ? 'text-[#D97706] font-bold' : 'text-[#15803D] font-bold'}>
                              {formatQty(deliveredQty)}
                            </span>
                          ),
                        },
                      ]}
                      actions={
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() =>
                              downloadChallanPDF({
                                delivery: d,
                                tenant: activeSupplier,
                                customer: activeCustomer,
                                site,
                                order,
                                showRates: false,
                              })
                            }
                          >
                            <FileDown className="w-3.5 h-3.5" /> No Rates
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() =>
                              downloadChallanPDF({
                                delivery: d,
                                tenant: activeSupplier,
                                customer: activeCustomer,
                                site,
                                order,
                                showRates: true,
                              })
                            }
                          >
                            <FileDown className="w-3.5 h-3.5" /> With Rates
                          </Button>
                        </>
                      }
                    />
                  );
                })}
              </div>
              <Card className="hidden md:block overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Challan #</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Order #</th>
                    <th className="px-4 py-3 font-semibold">Delivery Site</th>
                    <th className="px-4 py-3 font-semibold text-right">Order Qty</th>
                    <th className="px-4 py-3 font-semibold text-right">Delivered Qty</th>
                    <th className="px-4 py-3 font-semibold text-right">Download</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {myChallans.slice(0, 50).map((d) => {
                    const site = sites.find((s) => s.id === d.site_id);
                    const order = orders.find((o) => o.id === d.order_id);
                    const orderQty = order
                      ? order.items.reduce((s, it) => s + it.ordered_qty, 0)
                      : d.items.reduce((s, it) => s + it.delivered_qty, 0);
                    const deliveredQty = d.items.reduce((s, it) => s + it.delivered_qty, 0);
                    const isShort = deliveredQty < orderQty;
                    return (
                      <tr key={d.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">{d.challan_number}</td>
                        <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(d.delivery_date)}</td>
                        <td className="px-4 py-3 font-mono">{d.order_number}</td>
                        <td className="px-4 py-3">{site?.site_name ?? '—'}</td>
                        <td className="px-4 py-3 text-right tabular-nums font-medium">{formatQty(orderQty)}</td>
                        <td
                          className={`px-4 py-3 text-right tabular-nums font-semibold ${
                            isShort ? 'text-[#D97706]' : 'text-[#15803D]'
                          }`}
                        >
                          {formatQty(deliveredQty)}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              downloadChallanPDF({
                                delivery: d,
                                tenant: activeSupplier,
                                customer: activeCustomer,
                                site,
                                order,
                                showRates: false,
                              })
                            }
                          >
                            <FileDown className="w-3.5 h-3.5" /> Without Rates
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              downloadChallanPDF({
                                delivery: d,
                                tenant: activeSupplier,
                                customer: activeCustomer,
                                site,
                                order,
                                showRates: true,
                              })
                            }
                          >
                            <FileDown className="w-3.5 h-3.5" /> With Rates
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </Card>
            </>
          )}
        </div>
      )}

      {activeTab === 'notes' && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] font-semibold text-sm text-[#15803D]">
              Credit Notes ({myCreditNotes.length})
            </div>
            {myCreditNotes.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">No credit notes issued yet.</div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {myCreditNotes.map((cn) => (
                  <div key={cn.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-mono font-semibold text-[#0F172A]">{cn.credit_note_number}</p>
                      <p className="text-[#64748B]">
                        {formatDateIN(cn.note_date)} • {cn.reason.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#15803D] tabular-nums">{formatINR(cn.total_amount)}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openCreditNotePDF(cn)}
                      >
                        <FileDown className="w-3.5 h-3.5" /> PDF
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] font-semibold text-sm text-[#B45309]">
              Debit Notes ({myDebitNotes.length})
            </div>
            {myDebitNotes.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">No debit notes issued yet.</div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {myDebitNotes.map((dn) => (
                  <div key={dn.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-mono font-semibold text-[#0F172A]">{dn.debit_note_number}</p>
                      <p className="text-[#64748B]">
                        {formatDateIN(dn.note_date)} • {dn.reason.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#B45309] tabular-nums">{formatINR(dn.total_amount)}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          downloadCreditDebitNotePDF({
                            type: 'debit_note',
                            noteNumber: dn.debit_note_number,
                            noteDate: dn.note_date,
                            reason: dn.reason,
                            remarks: dn.remarks,
                            subtotalAmount: dn.subtotal_amount,
                            taxAmount: dn.tax_amount,
                            totalAmount: dn.total_amount,
                            tenant: activeSupplier,
                            customer: activeCustomer,
                          })
                        }
                      >
                        <FileDown className="w-3.5 h-3.5" /> PDF
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'invoices' && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E2E8F0] font-semibold text-sm">
            My Invoices ({myInvoices.length})
          </div>
          {myInvoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">
              No invoices issued yet by {activeSupplier.name}.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {myInvoices.slice(0, 50).map((inv) => (
                <div key={inv.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-mono font-semibold text-[#0F172A]">{inv.invoice_number}</p>
                    <p className="text-[#64748B]">
                      {formatDateIN(inv.invoice_date)} • Due {formatDateIN(inv.due_date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold tabular-nums">{formatINR(inv.grand_total)}</span>
                    <Badge variant={inv.status === 'paid' ? 'success' : inv.status === 'overdue' ? 'danger' : 'info'}>
                      {inv.status.replace('_', ' ')}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        downloadInvoicePDF({
                          invoice: inv,
                          tenant: activeSupplier,
                          customer: activeCustomer,
                          site: availableSites.find((s) => s.id === inv.site_id),
                          settings,
                        })
                      }
                    >
                      <FileDown className="w-3.5 h-3.5" /> PDF
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === 'complaints' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-sm text-[#0F172A]">Complaints &amp; Credit Note Claims ({myIssues.length})</h2>
              <p className="text-[11px] text-[#64748B]">
                Raise order-linked product issues or standalone Accounting-Standard (CGST Sec 34) claims. Approved claims auto-issue a Credit Note.
              </p>
            </div>
            <Button size="sm" onClick={() => setSupplierComplaintOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> Raise Supplier Complaint
            </Button>
          </div>

          {myIssues.length === 0 ? (
            <Card className="p-8 text-center space-y-2">
              <MessageSquareWarning className="w-7 h-7 text-[#94A3B8] mx-auto" />
              <p className="text-xs font-medium text-[#0F172A]">No complaints raised yet for {activeSupplier.name}</p>
              <p className="text-[11px] text-[#64748B]">
                You can complain about specific products in an order or raise a separate supplier claim (rate difference, post-sale discount, return, etc.).
              </p>
              <Button size="sm" variant="outline" onClick={() => setSupplierComplaintOpen(true)}>
                <Plus className="w-3.5 h-3.5" /> Raise Supplier Complaint
              </Button>
            </Card>
          ) : (
            <div className="space-y-3">
              {myIssues.map((iss) => {
                const isStandalone = iss.issue_type === 'standalone' || !iss.order_id;
                const linkedCn = iss.credit_note_id
                  ? creditNotes.find((c) => c.id === iss.credit_note_id)
                  : creditNotes.find((c) => c.issue_id === iss.id);
                const claimedTotal =
                  iss.claimed_total_amount && iss.claimed_total_amount > 0
                    ? iss.claimed_total_amount
                    : iss.items.reduce((s, it) => s + it.claimed_qty * it.unit_rate * (1 + it.gst_rate_pct / 100), 0);

                return (
                  <Card key={iss.id} className="p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-[#0F172A]">{iss.issue_number}</span>
                          <Badge variant={isStandalone ? 'info' : 'neutral'} className="text-[10px]">
                            {isStandalone ? 'Standalone (Sec 34)' : `Order: ${iss.order_number ?? '—'}`}
                          </Badge>
                          <Badge
                            variant={
                              iss.status === 'approved'
                                ? 'success'
                                : iss.status === 'partially_approved'
                                  ? 'info'
                                  : iss.status === 'rejected'
                                    ? 'danger'
                                    : 'warning'
                            }
                          >
                            {iss.status.replace(/_/g, ' ')}
                          </Badge>
                        </div>
                        <p className="text-[#475569]">
                          {formatDateIN(iss.created_at)}
                          {iss.accounting_reason_code ? ` • ${iss.accounting_reason_code.replace(/_/g, ' ')}` : ` • ${iss.category.replace(/_/g, ' ')}`}
                          {iss.reference_invoice_number ? ` • Ref Inv: ${iss.reference_invoice_number}` : ''}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="block text-[10px] text-[#64748B]">
                          {iss.approved_credit_amount > 0 ? 'Approved Credit' : 'Claimed Estimate'}
                        </span>
                        <span className={`font-bold text-sm tabular-nums ${iss.approved_credit_amount > 0 ? 'text-[#15803D]' : 'text-[#0F172A]'}`}>
                          {formatINR(iss.approved_credit_amount > 0 ? iss.approved_credit_amount : claimedTotal)}
                        </span>
                      </div>
                    </div>

                    <p className="text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
                      {iss.description}
                    </p>

                    {iss.items.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {iss.items.map((it) => (
                          <span
                            key={it.id}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-[#E2E8F0] text-[11px]"
                          >
                            <span className="font-medium text-[#0F172A]">{it.product_name}</span>
                            <span className="text-[#64748B]">
                              ({formatQty(it.claimed_qty)}
                              {it.unit_code ? ` ${it.unit_code}` : ''})
                            </span>
                          </span>
                        ))}
                      </div>
                    )}

                    {(iss.supplier_remarks || linkedCn) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                        <span className="text-[11px] text-[#475569]">
                          {iss.supplier_remarks ? `Supplier note: ${iss.supplier_remarks}` : ''}
                        </span>
                        {linkedCn && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-[#15803D]/40 text-[#15803D]"
                            onClick={() => openCreditNotePDF(linkedCn)}
                          >
                            <FileDown className="w-3.5 h-3.5" /> Credit Note {linkedCn.credit_note_number}
                          </Button>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'ledger' && (
        <div className="space-y-4">
          <Card className="p-4 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-40">
                  <Label>Financial Year</Label>
                  <Select
                    value={ledgerFY}
                    onChange={(e) => {
                      setLedgerFY(e.target.value);
                      setLedgerMonth('all');
                    }}
                  >
                    {buyerAvailableFYs.map((fy) => (
                      <option key={fy} value={fy}>FY {fy}</option>
                    ))}
                    <option value="all">Custom Date Range</option>
                  </Select>
                </div>
                {ledgerFY !== 'all' && (
                  <div className="w-44">
                    <Label>Month (Apr–Mar)</Label>
                    <Select value={ledgerMonth} onChange={(e) => setLedgerMonth(e.target.value)}>
                      <option value="all">Full FY ({ledgerFY})</option>
                      {buyerFYMonths.map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </Select>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadLedgerStatementPDF({
                      entries: myLedger,
                      tenant: activeSupplier,
                      customer: activeCustomer,
                      settings,
                      siteNameByEntryId: myLedgerSiteNames,
                      periodLabel: buyerLedgerRange.label,
                      openingBalance: buyerOpeningBalance,
                    })
                  }
                >
                  <FileDown className="w-3.5 h-3.5" /> Statement PDF
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    exportToExcel({
                      filename: `Ledger-${activeSupplier.slug}-${activeCustomer.customer_code}-${buyerLedgerExportSuffix}`,
                      sheetName: 'Ledger',
                      headers: ['Date', 'Doc No', 'Particulars', 'Buyer Site', 'Debit', 'Credit', 'Balance'],
                      rows: [
                        ['', '—', `Opening Balance b/f (${buyerLedgerRange.label})`, '', buyerOpeningBalance > 0 ? buyerOpeningBalance : '', buyerOpeningBalance < 0 ? Math.abs(buyerOpeningBalance) : '', buyerOpeningBalance],
                        ...myLedger.map((e) => [
                          e.entry_date,
                          e.doc_number,
                          e.particulars,
                          myLedgerSiteNames[e.id] ?? '',
                          e.debit,
                          e.credit,
                          e.running_balance,
                        ]),
                      ],
                    })
                  }
                >
                  <Download className="w-3.5 h-3.5" /> Excel
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#F1F5F9] text-xs">
              <div>
                <span className="text-[#64748B] block">Opening Bal. (b/f)</span>
                <span className="font-bold text-sm tabular-nums text-[#334155]">
                  {formatINR(Math.abs(buyerOpeningBalance))} {buyerOpeningBalance >= 0 ? 'Dr' : 'Cr'}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block">Period Debit (Dr)</span>
                <span className="font-bold text-sm tabular-nums">{formatINR(totalDebit)}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Period Credit (Cr)</span>
                <span className="font-bold text-sm tabular-nums text-[#16A34A]">{formatINR(totalCredit)}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Closing Bal. (c/f)</span>
                <span className="font-bold text-sm tabular-nums text-[#15803D]">
                  {formatINR(Math.abs(closingBalance))} {closingBalance >= 0 ? 'Dr' : 'Cr'}
                </span>
              </div>
            </div>
          </Card>

          {myLedger.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[#64748B]">
              No ledger entries found for {activeSupplier.name}.
            </Card>
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {myLedger.map((e) => {
                  const site = myLedgerSiteMap.get(e.id);
                  return (
                    <MobileDataCard
                      key={e.id}
                      title={<span className="font-mono font-bold text-[#0F172A]">{e.doc_number}</span>}
                      subtitle={e.particulars}
                      amount={formatINR(e.running_balance)}
                      amountLabel="Balance"
                      fields={[
                        { label: 'Date', value: formatDateIN(e.entry_date) },
                        {
                          label: 'Buyer Site',
                          value: site ? (
                            <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                              <MapPin className="w-3 h-3 shrink-0" /> {site.site_name}
                            </span>
                          ) : '—',
                        },
                        {
                          label: e.debit > 0 ? 'Debit' : 'Credit',
                          value: (
                            <span className={e.debit > 0 ? 'text-[#0F172A] font-semibold' : 'text-[#16A34A] font-semibold'}>
                              {e.debit > 0 ? formatINR(e.debit) : formatINR(e.credit)}
                            </span>
                          ),
                        },
                      ]}
                    />
                  );
                })}
              </div>
              <Card className="hidden md:block overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Document #</th>
                        <th className="px-4 py-3 font-semibold">Particulars</th>
                        <th className="px-4 py-3 font-semibold">Buyer Site</th>
                        <th className="px-4 py-3 font-semibold text-right">Debit</th>
                        <th className="px-4 py-3 font-semibold text-right">Credit</th>
                        <th className="px-4 py-3 font-semibold text-right">Running Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {myLedger.map((e) => {
                        const site = myLedgerSiteMap.get(e.id);
                        return (
                          <tr key={e.id} className="hover:bg-[#F8FAFC]">
                            <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(e.entry_date)}</td>
                            <td className="px-4 py-3 font-mono">{e.doc_number}</td>
                            <td className="px-4 py-3 font-medium">{e.particulars}</td>
                            <td className="px-4 py-3">
                              {site ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-[#15803D] whitespace-nowrap">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  {site.site_name}
                                </span>
                              ) : (
                                <span className="text-[#94A3B8]">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums">
                              {e.debit > 0 ? formatINR(e.debit) : '—'}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums text-[#16A34A]">
                              {e.credit > 0 ? formatINR(e.credit) : '—'}
                            </td>
                            <td className="px-4 py-3 text-right tabular-nums font-bold">
                              {formatINR(e.running_balance)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      <OrderComplaintModal
        open={Boolean(complaintOrder)}
        onClose={() => setComplaintOrder(null)}
        order={complaintOrder}
        supplier={activeSupplier}
        customer={activeCustomer}
        linkedInvoice={linkedInvoiceForOrder(complaintOrder)}
        onSubmit={submitComplaint}
      />

      <SupplierComplaintModal
        open={supplierComplaintOpen}
        onClose={() => setSupplierComplaintOpen(false)}
        supplier={activeSupplier}
        customer={activeCustomer}
        invoices={myInvoices}
        products={activeProducts}
        onSubmit={submitComplaint}
      />

      <Modal
        open={Boolean(deletingOrder)}
        onClose={() => setDeletingOrder(null)}
        title={`Delete Order — ${deletingOrder?.order_number ?? ''}`}
      >
        {deletingOrder && (() => {
          const modStatus = getBuyerOrderModificationStatus({
            order: deletingOrder,
            settings,
            hasDeliveries: myChallans.some((d) => d.order_id === deletingOrder.id),
            nowMs,
          });
          return (
            <div className="space-y-4 text-xs">
              <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-3 text-[#991B1B] space-y-1">
                <p className="font-semibold">Are you sure you want to delete this order?</p>
                <p>
                  This action permanently deletes order <strong className="font-mono">{deletingOrder.order_number}</strong> and releases its reserved credit ({formatINR(deletingOrder.total_amount)}).
                </p>
              </div>
              <div className="rounded-lg border border-[#E2E8F0] p-3 space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Delivery Date</span>
                  <span className="font-medium">{formatDateIN(deletingOrder.delivery_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Items</span>
                  <span className="font-medium">{deletingOrder.items.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Order Total</span>
                  <span className="font-bold tabular-nums">{formatINR(deletingOrder.total_amount)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#F1F5F9]">
                  <span className="text-[#64748B]">Edit/Delete Window</span>
                  <span className={`font-medium ${modStatus.allowed ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>
                    {modStatus.allowed ? modStatus.remainingLabel : 'Expired'}
                  </span>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                <Button type="button" variant="outline" onClick={() => setDeletingOrder(null)}>
                  Keep Order
                </Button>
                <Button
                  type="button"
                  className="bg-[#DC2626] hover:bg-[#B91C1C] text-white"
                  disabled={isDeletingOrder || !modStatus.allowed}
                  onClick={handleConfirmDeleteOrder}
                >
                  <Trash2 className="w-3.5 h-3.5" /> {isDeletingOrder ? 'Deleting...' : 'Delete Order'}
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}

export function BuyerAccountPage() {
  const {
    session,
    activeCustomer,
    activeSupplier,
    availableSites,
    activeTenantId,
    ledgerEntries,
    orders,
    setSupplierOrderPermission,
  } = useBuyerContext();
  const [updatingCustomerId, setUpdatingCustomerId] = useState<string | null>(null);

  if (!activeCustomer || !activeSupplier) return null;

  const buyerRole = session?.account.buyerRole;
  const canManagePermissions = !buyerRole || ['customer_owner', 'purchase_manager'].includes(buyerRole);

  const handleTogglePermission = async (tenantId: string, customerId: string, supplierName: string, nextAllow: boolean) => {
    setUpdatingCustomerId(customerId);
    try {
      const res = await setSupplierOrderPermission(tenantId, customerId, nextAllow);
      if (!res.ok) {
        toast.error(res.error ?? 'Could not update supplier permission.');
        return;
      }
      toast.success(
        nextAllow
          ? `${supplierName} can now place orders on your behalf.`
          : `Revoked order-on-behalf permission for ${supplierName}.`
      );
    } finally {
      setUpdatingCustomerId(null);
    }
  };

  const credit = calculateCreditSummary({
    creditLimit: activeCustomer.credit_limit,
    creditLimitEnabled: activeCustomer.credit_limit_enabled,
    ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === activeTenantId),
    orders: orders.filter((o) => o.tenant_id === activeTenantId),
    customerId: activeCustomer.id,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-[#101828] tracking-tight">Account &amp; Credit Summary</h1>
        <p className="text-xs sm:text-sm text-[#475467] mt-0.5">
          Manage supplier permissions, view credit status, authorized delivery sites, and support contacts.
        </p>
      </div>

      {/* Balanced 2-Column Desktop Layout */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Account Overview, Credit Summary, Permissions */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="p-5 space-y-3 text-xs border-[#E4E7EC]">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F2F4F7]">
              <h2 className="text-sm font-semibold text-[#101828]">Credit Summary</h2>
              <Badge variant={credit.creditLimitEnabled ? 'info' : 'success'}>
                {credit.creditLimitEnabled ? 'Credit Limit Active' : 'No Limit Set'}
              </Badge>
            </div>
            <div className="flex justify-between"><span className="text-[#667085]">Buyer Organization</span><span className="font-semibold text-[#101828]">{activeCustomer.business_name}</span></div>
            <div className="flex justify-between"><span className="text-[#667085]">Active Supplier</span><span className="font-semibold text-[#101828]">{activeSupplier.name}</span></div>
            <div className="flex justify-between">
              <span className="text-[#667085]">Credit Limit</span>
              <span className="font-semibold text-[#101828] tabular-nums">
                {credit.creditLimitEnabled ? formatINR(credit.creditLimit) : 'Unlimited'}
              </span>
            </div>
            <div className="flex justify-between"><span className="text-[#667085]">Outstanding Balance</span><span className="font-semibold text-[#101828] tabular-nums">{formatINR(credit.outstanding)}</span></div>
            <div className="flex justify-between"><span className="text-[#667085]">Reserved (Open Orders)</span><span className="font-semibold text-[#101828] tabular-nums">{formatINR(credit.reserved)}</span></div>
            <div className="flex justify-between pt-2.5 border-t border-[#E4E7EC] text-sm">
              <span className="font-semibold text-[#101828]">Available Credit</span>
              <span className="font-bold text-[#167A45] tabular-nums">
                {credit.creditLimitEnabled ? formatINR(credit.available) : 'Unlimited'}
              </span>
            </div>
            {credit.creditLimitEnabled && credit.creditLimit > 0 && (
              <div className="pt-1 space-y-1">
                <div className="h-2 rounded-full bg-[#F2F4F7] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      ((credit.outstanding + credit.reserved) / credit.creditLimit) >= 0.9
                        ? 'bg-[#B42318]'
                        : 'bg-[#167A45]'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, Math.round(((credit.outstanding + credit.reserved) / credit.creditLimit) * 100)))}%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-[#667085] tabular-nums">
                  {Math.min(100, Math.max(0, Math.round(((credit.outstanding + credit.reserved) / credit.creditLimit) * 100)))}% utilized
                </p>
              </div>
            )}
          </Card>

          {/* Supplier Order-on-Behalf Permission (Selected Supplier Only) */}
          <div id="order-permissions" className="scroll-mt-20">
            <Card className="p-5 space-y-4 border-[#E4E7EC]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#167A45]" />
                    <h2 className="text-sm font-semibold text-[#101828]">Supplier Order Permissions</h2>
                  </div>
                  <p className="text-xs text-[#667085] mt-1">
                    Choose whether <strong>{activeSupplier.name}</strong> can place orders for your business.
                  </p>
                </div>
                <Badge variant={activeCustomer.allow_supplier_order_entry !== false ? 'success' : 'neutral'} className="shrink-0">
                  {activeCustomer.allow_supplier_order_entry !== false ? 'Allowed' : 'Off'}
                </Badge>
              </div>

              {!canManagePermissions && (
                <div className="rounded-lg bg-[#FFFAEB] border border-[#FEDF89] px-3 py-2 text-xs text-[#93370D]">
                  Only the Customer Owner or Purchase Manager can modify supplier order permissions.
                </div>
              )}

              {(() => {
                const supName = activeSupplier.name;
                const isAllowed = activeCustomer.allow_supplier_order_entry !== false;
                const isBusy = updatingCustomerId === activeCustomer.id;
                const lastUpdated = activeCustomer.supplier_order_permission_updated_at
                  ? formatDateIN(activeCustomer.supplier_order_permission_updated_at.slice(0, 10))
                  : null;

                return (
                  <div className="rounded-xl border border-[#E4E7EC] bg-[#F7F9FB] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-semibold text-[#101828]">
                        Allow {supName} to place orders for me
                      </p>
                      <p className="text-[11px] text-[#667085] mt-0.5">
                        {[activeSupplier.business_type, activeSupplier.city].filter(Boolean).join(' • ') || 'Selected supplier'}
                        {lastUpdated ? ` • Updated ${lastUpdated}` : ''}
                      </p>
                      <p className="text-[11px] text-[#475467] mt-1">
                        {isAllowed
                          ? 'This supplier can create orders on your behalf. Such orders are always tagged "Placed by Supplier".'
                          : 'Only your authorized buyer users can place orders.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isAllowed}
                      aria-label={`Allow ${supName} to place orders on my behalf`}
                      disabled={!canManagePermissions || isBusy}
                      onClick={() => handleTogglePermission(activeCustomer.tenant_id, activeCustomer.id, supName, !isAllowed)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167A45] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                        isAllowed ? 'bg-[#167A45]' : 'bg-[#CBD5E1]'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          isAllowed ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })()}
            </Card>
          </div>
        </div>

        {/* Right Column: Authorized Sites + Contacts */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-5 border-[#E4E7EC]">
            <h3 className="text-sm font-semibold text-[#101828] mb-3">
              Authorized Delivery Sites ({availableSites.length})
            </h3>
            <div className="space-y-2 text-xs">
              {availableSites.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-[#F7F9FB] border border-[#E4E7EC] flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#167A45] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-semibold text-[#101828]">
                      {s.site_name} {s.site_code ? <span className="text-[#667085] font-normal">({s.site_code})</span> : null}
                    </p>
                    <p className="text-[#667085] mt-0.5">{s.address}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-2.5 text-xs border-[#E4E7EC]">
            <h3 className="text-sm font-semibold text-[#101828]">Contact Your Supplier</h3>
            <p className="text-[#667085]">
              For orders, product availability, deliveries, rates, or invoices, contact{' '}
              <strong className="text-[#101828]">{activeSupplier.name}</strong> directly.
            </p>
            {activeSupplier.mobile && (
              <p className="font-semibold text-[#101828]">Phone: {activeSupplier.mobile}</p>
            )}
            {activeSupplier.email && (
              <p className="text-[#475467] break-all">Email: {activeSupplier.email}</p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {activeSupplier.mobile && (
                <a
                  href={`tel:${activeSupplier.mobile}`}
                  className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#101828] hover:bg-[#F7F9FB]"
                >
                  Call Supplier
                </a>
              )}
              {activeSupplier.email && (
                <a
                  href={`mailto:${activeSupplier.email}`}
                  className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#101828] hover:bg-[#F7F9FB]"
                >
                  Email Supplier
                </a>
              )}
            </div>
          </Card>

          <Card className="p-5 space-y-2.5 text-xs bg-[#F0FDF4] border-[#ABEFC6]">
            <h3 className="text-sm font-semibold text-[#052E16]">Contact {BRAND.productName} Support</h3>
            <p className="text-[#067647]">
              For technical help with the software platform ({BRAND.brandAttribution}):
            </p>
            <p className="font-semibold text-[#052E16]">WhatsApp / Phone: {BRAND.contact.phoneDisplay}</p>
            <p className="text-[#067647] break-all">Email: {BRAND.contact.email}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={getSupportRequestUrl('Buyer Portal')}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-[#167A45] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#116338]"
              >
                WhatsApp Support
              </a>
              <a
                href={getSubjectEmailUrl('technical')}
                className="rounded-lg border border-[#ABEFC6] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#067647] hover:bg-[#ECFDF3]"
              >
                Email Support
              </a>
              <Link to="/help-center" className="py-1.5 text-[11px] font-semibold text-[#167A45] hover:underline">
                Help Centre
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
