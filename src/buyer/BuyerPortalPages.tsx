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
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import {
  calculateCreditSummary,
  calculateGSTLine,
  computeLedgerWithRunningBalance,
  getBuyerOrderModificationStatus,
  resolveEffectiveDiscountPct,
  resolveEffectivePrice,
  toISTDateString,
} from '@/services/businessRules';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import {
  downloadChallanPDF,
  downloadCreditDebitNotePDF,
  downloadInvoicePDF,
  downloadLedgerStatementPDF,
  exportToExcel,
} from '@/services/documents';
import { Issue, Order } from '@/types/database';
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
  const {
    connected,
    tenants,
    activeTenantId,
    activeSupplier,
    activeCustomer,
    buyerDisplayName,
    availableSites,
    selectedSiteId,
    orders,
    ledgerEntries,
    products,
    customerPrices,
    sitePrices,
    switchBuyerSupplier,
    updateCartMeta,
    setCartItems,
  } = useBuyerContext();

  if (!activeCustomer || !activeSupplier) {
    return <Card className="p-8 text-center text-sm text-[#64748B]">No supplier connections found.</Card>;
  }

  const supplierOptions = connected.map((c) => {
    const sup = tenants.find((t) => t.id === c.tenant_id);
    return {
      value: c.tenant_id,
      label: sup?.name ?? c.tenant_id,
      sublabel: [sup?.business_type, sup?.city].filter(Boolean).join(' • ') || undefined,
    };
  });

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
  const frequentProducts = products.filter((p) => p.tenant_id === activeTenantId && !p.is_archived).slice(0, 6);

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

  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5 bg-gradient-to-r from-[#14532D] to-[#15803D] text-white border-0 overflow-visible">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-emerald-100">Welcome, {buyerDisplayName}</p>
            <h1 className="text-xl font-bold mt-0.5">{activeSupplier.name}</h1>
            <p className="text-xs text-emerald-100 mt-1">{activeSupplier.business_type} • {activeSupplier.city}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <SearchableSelect
              ariaLabel="Switch Supplier"
              value={activeTenantId}
              options={supplierOptions}
              onChange={(val) => switchBuyerSupplier(val)}
              icon={Building2}
              variant="hero"
              searchPlaceholder="Search supplier..."
              emptyText="No suppliers match"
              dropdownAlign="right"
              className="w-48 sm:w-52"
            />
            <SearchableSelect
              ariaLabel="Select Delivery Site"
              value={selectedSiteId}
              options={siteOptions}
              onChange={(val) => updateCartMeta(activeTenantId, activeCustomer.id, { site_id: val })}
              icon={MapPin}
              variant="hero"
              searchPlaceholder="Search site name or city..."
              emptyText="No sites match"
              dropdownAlign="right"
              className="w-48 sm:w-52"
            />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Available Credit" value={formatINR(credit.available)} tone="success" icon={<CreditCard className="w-4 h-4" />} />
        <StatCard label="Outstanding Balance" value={formatINR(credit.outstanding)} tone="warning" />
        <StatCard label="Pending Orders" value={pendingOrders} tone="info" icon={<ClipboardList className="w-4 h-4" />} />
        <StatCard label="Connected Suppliers" value={connected.length} icon={<Building2 className="w-4 h-4" />} />
      </div>

      <div className="flex flex-wrap gap-2">
        <Link to="/buyer/products"><Button><Package className="w-4 h-4" /> Browse Catalogue</Button></Link>
        <Button variant="outline" onClick={handleRepeatLastOrder}><RotateCcw className="w-4 h-4" /> Repeat Last Order</Button>
        <Link to="/buyer/orders?tab=challans"><Button variant="outline"><Truck className="w-4 h-4" /> Challans</Button></Link>
        <Link to="/buyer/orders?tab=invoices"><Button variant="outline"><FileText className="w-4 h-4" /> Invoices</Button></Link>
        <Link to="/buyer/orders?tab=ledger"><Button variant="outline"><BookOpen className="w-4 h-4" /> Ledger</Button></Link>
        <Link to="/buyer/account#order-permissions">
          <Button variant="outline">
            {activeCustomer.allow_supplier_order_entry ? (
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
            ) : (
              <ShieldOff className="w-4 h-4 text-[#B45309]" />
            )}
            Supplier Permissions
          </Button>
        </Link>
      </div>

      <Card
        className={`p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
          activeCustomer.allow_supplier_order_entry
            ? 'bg-[#F0FDF4] border-[#BBF7D0]'
            : 'bg-[#FFFBEB] border-[#FDE68A]'
        }`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          {activeCustomer.allow_supplier_order_entry ? (
            <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
          ) : (
            <ShieldOff className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
          )}
          <div>
            <p className={`font-semibold ${activeCustomer.allow_supplier_order_entry ? 'text-[#14532D]' : 'text-[#92400E]'}`}>
              {activeCustomer.allow_supplier_order_entry
                ? `${activeSupplier.name} is allowed to place orders on your behalf.`
                : `${activeSupplier.name} cannot place orders on your behalf.`}
            </p>
            <p className={`${activeCustomer.allow_supplier_order_entry ? 'text-[#166534]' : 'text-[#B45309]'} mt-0.5`}>
              Only you control this permission per supplier. Change it anytime in Account settings.
            </p>
          </div>
        </div>
        <Link
          to="/buyer/account#order-permissions"
          className="font-semibold text-[#15803D] hover:underline shrink-0"
        >
          Manage Permissions →
        </Link>
      </Card>

      <div>
        <h2 className="text-sm font-bold text-[#0F172A] mb-3">Frequently Ordered Products ({availableSites.find((s) => s.id === selectedSiteId)?.site_name})</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {frequentProducts.map((p) => {
            const { rate, source } = resolveEffectivePrice({
              product: p,
              customerId: activeCustomer.id,
              siteId: selectedSiteId,
              customerPrices,
              sitePrices,
            });
            return (
              <Link key={p.id} to="/buyer/products" className="group">
                <Card className="h-full overflow-hidden flex flex-col justify-between transition-all hover:shadow-md hover:border-[#15803D]/40">
                  <div>
                    <div className="h-24 w-full bg-[#F8FAFC] overflow-hidden flex items-center justify-center">
                      {p.image_url ? (
                        <img
                          src={p.image_url}
                          alt={p.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-emerald-50 text-[#15803D] flex items-center justify-center">
                          <Package className="w-5 h-5" />
                        </div>
                      )}
                    </div>
                    <div className="p-2.5 pb-0">
                      <p className="text-xs font-semibold text-[#0F172A] line-clamp-1">{p.name}</p>
                      {p.description ? (
                        <p className="text-[10px] text-[#64748B] mt-0.5 line-clamp-2 leading-snug">{p.description}</p>
                      ) : (
                        <p className="text-[10px] text-[#94A3B8] mt-0.5">{p.unit_code}</p>
                      )}
                    </div>
                  </div>
                  <div className="p-2.5 pt-2 flex items-baseline justify-between gap-1">
                    <span className="text-sm font-bold text-[#15803D] tabular-nums">{formatINR(rate)}</span>
                    <span className="text-[10px] text-[#64748B] shrink-0">/{p.unit_code}</span>
                  </div>
                  {source !== 'default' && (
                    <div className="px-2.5 pb-2 -mt-1">
                      <Badge variant="default" className="text-[9px] capitalize">{source} rate</Badge>
                    </div>
                  )}
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function BuyerCataloguePage() {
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

  const [search, setSearch] = useState('');
  const [catId, setCatId] = useState('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const tCats = categories.filter((c) => c.tenant_id === activeTenantId);
  const tProds = useMemo(
    () =>
      products
        .filter((p) => p.tenant_id === activeTenantId && !p.is_archived && p.is_available)
        .filter((p) => (catId === 'all' ? true : p.category_id === catId))
        .filter((p) => `${p.name} ${p.product_code} ${p.description ?? ''}`.toLowerCase().includes(search.toLowerCase())),
    [products, activeTenantId, catId, search]
  );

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
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products or description..." className="pl-9" />
        </div>
        <Select value={catId} onChange={(e) => setCatId(e.target.value)} className="w-44">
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
          {tProds.map((p) => {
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
            {tProds.map((p) => {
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
  let tax = 0;
  let total = 0;

  const lines = (cart?.items ?? []).map((ci) => {
    const prod = products.find((p) => p.id === ci.product_id)!;
    const { rate } = resolveEffectivePrice({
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
    tax += calc.taxAmount;
    total += calc.lineTotal;
    return { prod, quantity: ci.quantity, rate, lineTotal: calc.lineTotal };
  });

  const credit = calculateCreditSummary({
    creditLimit: activeCustomer.credit_limit,
    creditLimitEnabled: activeCustomer.credit_limit_enabled,
    ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === activeTenantId),
    orders: orders.filter((o) => o.tenant_id === activeTenantId),
    customerId: activeCustomer.id,
  });

  const handlePlaceOrder = () => {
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
    <div className="space-y-5 max-w-4xl mx-auto">
      <div>
        <h1 className="text-lg font-bold text-[#0F172A]">Shopping Cart — {activeSupplier.name}</h1>
        <p className="text-xs text-[#64748B]">Delivering to: {site?.site_name} • Independent supplier cart</p>
      </div>

      {lines.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <ShoppingCart className="w-8 h-8 text-[#94A3B8] mx-auto" />
          <p className="text-sm font-semibold">Your cart for {activeSupplier.name} is empty</p>
          <Link to="/buyer/products"><Button size="sm">Browse Products</Button></Link>
        </Card>
      ) : (
        <div className="grid lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2 divide-y divide-[#E2E8F0]">
            {lines.map(({ prod, quantity, rate, lineTotal }) => (
              <div key={prod.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-[#0F172A]">{prod.name}</p>
                  <p className="text-[#64748B]">{formatINR(rate)} / {prod.unit_code}</p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={quantity}
                    onChange={(e) => updateCartItem(activeTenantId, activeCustomer.id, selectedSiteId, prod.id, Number(e.target.value) || 0)}
                    className="w-16 h-8 text-center border border-[#E2E8F0] rounded-lg font-semibold"
                  />
                  <span className="font-bold tabular-nums w-20 text-right">{formatINR(lineTotal)}</span>
                </div>
              </div>
            ))}
          </Card>

          <Card className="p-5 space-y-4 h-fit">
            <h3 className="text-sm font-bold">Order Summary</h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span className="text-[#64748B]">Subtotal</span><span className="tabular-nums">{formatINR(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Discount ({discountPct}%)</span><span className="tabular-nums text-[#16A34A]">-{formatINR(discount)}</span></div>
              <div className="flex justify-between"><span className="text-[#64748B]">Estimated GST</span><span className="tabular-nums">{formatINR(tax)}</span></div>
              <div className="flex justify-between pt-2 border-t border-[#E2E8F0] text-sm font-bold">
                <span>Estimated Total</span><span className="tabular-nums text-[#15803D]">{formatINR(total)}</span>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px]">
              Available Credit: <strong className="text-[#15803D]">{formatINR(credit.available)}</strong>
            </div>
            <div>
              <Label>Delivery Date</Label>
              <Input
                type="date"
                value={cart?.delivery_date || new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                onChange={(e) => updateCartMeta(activeTenantId, activeCustomer.id, { delivery_date: e.target.value })}
              />
            </div>
            <div>
              <Label>Order Remarks</Label>
              <Input
                value={cart?.remarks || ''}
                onChange={(e) => updateCartMeta(activeTenantId, activeCustomer.id, { remarks: e.target.value })}
                placeholder="Morning 6 AM slot"
              />
            </div>
            <Button className="w-full" onClick={handlePlaceOrder}>Place Order</Button>
          </Card>
        </div>
      )}
    </div>
  );
}

type BuyerDocTab = 'orders' | 'challans' | 'invoices' | 'notes' | 'ledger';

export function BuyerOrdersPage() {
  const {
    session,
    activeTenantId,
    activeSupplier,
    activeCustomer,
    availableSites,
    sites,
    orders,
    deliveries,
    invoices,
    creditNotes,
    debitNotes,
    issues,
    ledgerEntries,
    businessSettings,
    products,
    customerPrices,
    sitePrices,
    submitComplaint,
    buyerEditOrder,
    buyerDeleteOrder,
  } = useBuyerContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: BuyerDocTab =
    rawTab === 'challans' || rawTab === 'invoices' || rawTab === 'notes' || rawTab === 'ledger' ? rawTab : 'orders';

  const setActiveTab = (tab: BuyerDocTab) => {
    setSearchParams({ tab }, { replace: true });
  };

  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [complaintOrder, setComplaintOrder] = useState<Order | null>(null);
  const [cat, setCat] = useState<Issue['category']>('damaged_product');
  const [desc, setDesc] = useState('');
  const [claimQty, setClaimQty] = useState('1');
  const [evidence, setEvidence] = useState<string[]>([]);

  // Edit / Delete order state & periodic countdown refresh
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editDeliveryDate, setEditDeliveryDate] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [editItems, setEditItems] = useState<{ product_id: string; quantity: number }[]>([]);
  const [addProductId, setAddProductId] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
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

  const allowedSiteIds = session?.account.allowedSiteIds;
  const isSiteScoped = Boolean(allowedSiteIds && allowedSiteIds.length > 0);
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
        (!isSiteScoped || allowedSiteSet.has(o.site_id))
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders, activeTenantId, activeCustomer, fromDate, toDate, isSiteScoped, allowedSiteSet]);

  const myChallans = useMemo(() => {
    if (!activeCustomer) return [];
    return deliveries.filter(
      (d) =>
        d.tenant_id === activeTenantId &&
        d.customer_id === activeCustomer.id &&
        Boolean(d.challan_number) &&
        inRange(d.delivery_date) &&
        (!isSiteScoped || allowedSiteSet.has(d.site_id))
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveries, activeTenantId, activeCustomer, fromDate, toDate, isSiteScoped, allowedSiteSet]);

  const myInvoices = useMemo(() => {
    if (!activeCustomer) return [];
    return invoices.filter(
      (i) =>
        i.tenant_id === activeTenantId &&
        i.customer_id === activeCustomer.id &&
        inRange(i.invoice_date) &&
        (!isSiteScoped || !i.site_id || allowedSiteSet.has(i.site_id))
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices, activeTenantId, activeCustomer, fromDate, toDate, isSiteScoped, allowedSiteSet]);

  const myCreditNotes = useMemo(() => {
    if (!activeCustomer) return [];
    return creditNotes.filter(
      (cn) => cn.tenant_id === activeTenantId && cn.customer_id === activeCustomer.id && inRange(cn.note_date)
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creditNotes, activeTenantId, activeCustomer, fromDate, toDate]);

  const myDebitNotes = useMemo(() => {
    if (!activeCustomer) return [];
    return debitNotes.filter(
      (dn) => dn.tenant_id === activeTenantId && dn.customer_id === activeCustomer.id && inRange(dn.note_date)
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debitNotes, activeTenantId, activeCustomer, fromDate, toDate]);

  const myIssues = useMemo(() => {
    if (!activeCustomer) return [];
    return issues.filter((iss) => iss.tenant_id === activeTenantId && iss.customer_id === activeCustomer.id);
  }, [issues, activeTenantId, activeCustomer]);

  const myLedger = useMemo(() => {
    if (!activeCustomer) return [];
    const raw = ledgerEntries
      .filter((l) => l.tenant_id === activeTenantId && l.customer_id === activeCustomer.id && inRange(l.entry_date))
      .sort((a, b) => a.entry_date.localeCompare(b.entry_date) || a.created_at.localeCompare(b.created_at));
    return computeLedgerWithRunningBalance(raw);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ledgerEntries, activeTenantId, activeCustomer, fromDate, toDate]);

  if (!activeCustomer || !activeSupplier) return null;

  const settings = businessSettings.find((b) => b.tenant_id === activeTenantId);
  const totalDebit = myLedger.reduce((s, e) => s + e.debit, 0);
  const totalCredit = myLedger.reduce((s, e) => s + e.credit, 0);
  const closingBalance = myLedger.length ? myLedger[myLedger.length - 1].running_balance : 0;
  const availableSupplierProducts = products.filter(
    (p) => p.tenant_id === activeTenantId && !p.is_archived && p.is_available
  );
  const todayIst = toISTDateString(new Date(nowMs));

  const openEditOrder = (order: Order) => {
    setNowMs(Date.now());
    setEditingOrder(order);
    setEditDeliveryDate(order.delivery_date.slice(0, 10));
    setEditRemarks(order.remarks ?? '');
    setEditItems(order.items.map((it) => ({ product_id: it.product_id, quantity: it.ordered_qty })));
    setAddProductId('');
  };

  const handleSaveEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    if (editItems.length === 0) {
      toast.error('Order must contain at least one product.');
      return;
    }
    setIsSavingEdit(true);
    try {
      const res = await buyerEditOrder({
        tenantId: activeTenantId,
        orderId: editingOrder.id,
        deliveryDate: editDeliveryDate,
        remarks: editRemarks.trim() || undefined,
        items: editItems,
      });
      if (!res.ok) {
        toast.error(res.error ?? 'Could not update order.');
        return;
      }
      toast.success(`Order ${editingOrder.order_number} updated successfully.`);
      setEditingOrder(null);
    } finally {
      setIsSavingEdit(false);
    }
  };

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

  const editPreview = (() => {
    if (!editingOrder) return null;
    const site = sites.find((s) => s.id === editingOrder.site_id);
    const { discountPct } = resolveEffectiveDiscountPct({
      customerDiscountPct: activeCustomer.default_discount_pct,
      siteDiscountPct: site?.site_discount_pct,
    });
    const isInter = activeSupplier.state_code !== activeCustomer.state_code;
    let subtotal = 0;
    let discount = 0;
    let tax = 0;
    let total = 0;
    const lines = editItems.map((ci) => {
      const prod = products.find((p) => p.id === ci.product_id);
      if (!prod) {
        return {
          product_id: ci.product_id,
          name: editingOrder.items.find((x) => x.product_id === ci.product_id)?.product_name_snapshot ?? 'Product',
          unit_code: editingOrder.items.find((x) => x.product_id === ci.product_id)?.unit_code ?? 'KG',
          min_order_qty: 1,
          qty_increment: 1,
          rate: 0,
          quantity: ci.quantity,
          lineTotal: 0,
        };
      }
      const { rate } = resolveEffectivePrice({
        product: prod,
        customerId: activeCustomer.id,
        siteId: editingOrder.site_id,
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
        taxInclusive: settings?.tax_inclusive_pricing ?? false,
      });
      subtotal += calc.grossAmount;
      discount += calc.discountAmount;
      tax += calc.taxAmount;
      total += calc.lineTotal;
      return {
        product_id: prod.id,
        name: prod.name,
        unit_code: prod.unit_code,
        min_order_qty: prod.min_order_qty,
        qty_increment: prod.qty_increment,
        rate,
        quantity: ci.quantity,
        lineTotal: calc.lineTotal,
      };
    });
    const credit = calculateCreditSummary({
      creditLimit: activeCustomer.credit_limit,
      creditLimitEnabled: activeCustomer.credit_limit_enabled,
      ledgerEntries: ledgerEntries.filter((l) => l.tenant_id === activeTenantId),
      orders: orders.filter((o) => o.tenant_id === activeTenantId),
      customerId: activeCustomer.id,
    });
    const effectiveAvailable = credit.available + editingOrder.reserved_credit_amount;
    const modStatus = getBuyerOrderModificationStatus({
      order: editingOrder,
      settings,
      hasDeliveries: myChallans.some((d) => d.order_id === editingOrder.id),
      nowMs,
    });
    return {
      lines,
      discountPct,
      subtotal,
      discount,
      tax,
      total,
      creditLimitEnabled: credit.creditLimitEnabled,
      effectiveAvailable,
      modStatus,
    };
  })();

  const handleSubmitComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintOrder) return;
    const firstItem = complaintOrder.items[0];
    const res = submitComplaint({
      tenantId: activeTenantId,
      customerId: activeCustomer.id,
      orderId: complaintOrder.id,
      category: cat,
      description: desc,
      items: [
        {
          product_id: firstItem.product_id,
          claimed_qty: Number(claimQty) || 1,
          unit_rate: firstItem.unit_rate,
          gst_rate_pct: firstItem.gst_rate_pct,
        },
      ],
      evidenceUrls: evidence,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Complaint ${res.issue?.issue_number} submitted!`);
    setComplaintOrder(null);
    setDesc('');
    setEvidence([]);
  };

  const tabs: { id: BuyerDocTab; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: 'orders', label: 'Orders', count: myOrders.length, icon: <ClipboardList className="w-3.5 h-3.5" /> },
    { id: 'challans', label: 'Challans', count: myChallans.length, icon: <Truck className="w-3.5 h-3.5" /> },
    { id: 'invoices', label: 'Invoices', count: myInvoices.length, icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'notes', label: 'Credit / Debit Notes', count: myCreditNotes.length + myDebitNotes.length, icon: <FileDown className="w-3.5 h-3.5" /> },
    { id: 'ledger', label: 'Ledger', count: myLedger.length, icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0F172A]">
            Orders, Challans, Invoices &amp; Ledger — {activeSupplier.name}
          </h1>
          <p className="text-xs text-[#64748B]">
            Showing data for <strong>{activeCustomer.business_name}</strong> ({formatDateIN(fromDate)} to {formatDateIN(toDate)})
            {isSiteScoped ? ' • Filtered to your authorized site(s)' : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2 bg-white border border-[#E2E8F0] rounded-xl p-2 text-xs">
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
                                onClick={() => openEditOrder(o)}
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
                              onClick={() =>
                                downloadCreditDebitNotePDF({
                                  type: 'credit_note',
                                  noteNumber: cn.credit_note_number,
                                  noteDate: cn.note_date,
                                  reason: cn.reason,
                                  remarks: cn.remarks,
                                  subtotalAmount: cn.subtotal_amount,
                                  taxAmount: cn.tax_amount,
                                  totalAmount: cn.total_amount,
                                  tenant: activeSupplier,
                                  customer: activeCustomer,
                                })
                              }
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
                        onClick={() =>
                          downloadCreditDebitNotePDF({
                            type: 'credit_note',
                            noteNumber: cn.credit_note_number,
                            noteDate: cn.note_date,
                            reason: cn.reason,
                            remarks: cn.remarks,
                            subtotalAmount: cn.subtotal_amount,
                            taxAmount: cn.tax_amount,
                            totalAmount: cn.total_amount,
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

      {activeTab === 'ledger' && (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-6 text-xs">
              <div>
                <span className="text-[#64748B] block">Total Debit</span>
                <span className="font-bold text-sm tabular-nums">{formatINR(totalDebit)}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Total Credit</span>
                <span className="font-bold text-sm tabular-nums text-[#16A34A]">{formatINR(totalCredit)}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Closing Balance</span>
                <span className="font-bold text-sm tabular-nums text-[#15803D]">{formatINR(closingBalance)}</span>
              </div>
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
                    filename: `Ledger-${activeSupplier.slug}-${activeCustomer.customer_code}`,
                    sheetName: 'Ledger',
                    headers: ['Date', 'Doc No', 'Particulars', 'Debit', 'Credit', 'Balance'],
                    rows: myLedger.map((e) => [
                      e.entry_date,
                      e.doc_number,
                      e.particulars,
                      e.debit,
                      e.credit,
                      e.running_balance,
                    ]),
                  })
                }
              >
                <Download className="w-3.5 h-3.5" /> Excel
              </Button>
            </div>
          </Card>

          {myLedger.length === 0 ? (
            <Card className="p-8 text-center text-xs text-[#64748B]">
              No ledger entries found for {activeSupplier.name}.
            </Card>
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {myLedger.map((e) => (
                  <MobileDataCard
                    key={e.id}
                    title={<span className="font-mono font-bold text-[#0F172A]">{e.doc_number}</span>}
                    subtitle={e.particulars}
                    amount={formatINR(e.running_balance)}
                    amountLabel="Balance"
                    fields={[
                      { label: 'Date', value: formatDateIN(e.entry_date) },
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
                ))}
              </div>
              <Card className="hidden md:block overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Document #</th>
                        <th className="px-4 py-3 font-semibold">Particulars</th>
                        <th className="px-4 py-3 font-semibold text-right">Debit</th>
                        <th className="px-4 py-3 font-semibold text-right">Credit</th>
                        <th className="px-4 py-3 font-semibold text-right">Running Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {myLedger.map((e) => (
                        <tr key={e.id} className="hover:bg-[#F8FAFC]">
                          <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(e.entry_date)}</td>
                          <td className="px-4 py-3 font-mono">{e.doc_number}</td>
                          <td className="px-4 py-3 font-medium">{e.particulars}</td>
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      <Modal open={Boolean(complaintOrder)} onClose={() => setComplaintOrder(null)} title={`Submit Complaint — ${complaintOrder?.order_number}`}>
        {complaintOrder && (
          <form onSubmit={handleSubmitComplaint} className="space-y-3">
            <div>
              <Label>Category</Label>
              <Select value={cat} onChange={(e) => setCat(e.target.value as Issue['category'])}>
                <option value="damaged_product">Damaged Product</option>
                <option value="missing_product">Missing Product</option>
                <option value="short_quantity">Short Quantity</option>
                <option value="poor_quality">Poor Quality</option>
                <option value="pricing_issue">Pricing Issue</option>
              </Select>
            </div>
            <div>
              <Label>Affected Quantity ({complaintOrder.items[0]?.product_name_snapshot})</Label>
              <Input type="number" step="0.5" min="0.5" value={claimQty} onChange={(e) => setClaimQty(e.target.value)} required />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Describe the issue..." required />
            </div>
            <div>
              <Label>Upload Evidence Photo</Label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = new FileReader();
                  r.onload = () => setEvidence([String(r.result)]);
                  r.readAsDataURL(f);
                }}
                className="text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setComplaintOrder(null)}>Cancel</Button>
              <Button type="submit">Submit Complaint</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(editingOrder)}
        onClose={() => setEditingOrder(null)}
        title={`Edit Order — ${editingOrder?.order_number ?? ''}`}
      >
        {editingOrder && editPreview && (
          <form onSubmit={handleSaveEditOrder} className="space-y-4 text-xs">
            <div
              className={`rounded-lg px-3 py-2 flex items-center justify-between gap-2 ${
                editPreview.modStatus.allowed
                  ? 'bg-[#F0FDF4] border border-[#BBF7D0] text-[#14532D]'
                  : 'bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                {editPreview.modStatus.allowed
                  ? `${editPreview.modStatus.isSameDayDelivery ? 'Same-day' : 'Next-day+'} window (${editPreview.modStatus.windowLabel}): ${editPreview.modStatus.remainingLabel}`
                  : editPreview.modStatus.reason}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Delivery Date</Label>
                <Input
                  type="date"
                  min={todayIst}
                  value={editDeliveryDate}
                  onChange={(e) => setEditDeliveryDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Order Remarks</Label>
                <Input
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="Morning 6 AM slot"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="mb-0">Order Items ({editPreview.lines.length})</Label>
              </div>
              <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white max-h-60 overflow-y-auto">
                {editPreview.lines.map((line) => (
                  <div key={line.product_id} className="p-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#0F172A] truncate">{line.name}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {formatINR(line.rate)} / {line.unit_code} • Min {formatQty(line.min_order_qty)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        step="0.5"
                        min={line.min_order_qty}
                        aria-label={`Quantity for ${line.name}`}
                        value={line.quantity}
                        onChange={(e) => {
                          const nextQty = Number(e.target.value);
                          setEditItems((prev) =>
                            prev.map((it) =>
                              it.product_id === line.product_id
                                ? { ...it, quantity: Number.isFinite(nextQty) && nextQty > 0 ? nextQty : 0 }
                                : it
                            )
                          );
                        }}
                        className="w-16 h-8 text-center border border-[#CBD5E1] rounded-md font-semibold tabular-nums"
                      />
                      <span className="w-20 text-right font-semibold tabular-nums">{formatINR(line.lineTotal)}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${line.name}`}
                        disabled={editItems.length <= 1}
                        onClick={() =>
                          setEditItems((prev) => prev.filter((it) => it.product_id !== line.product_id))
                        }
                        className="p-1.5 rounded-md text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {availableSupplierProducts.some((p) => !editItems.some((it) => it.product_id === p.id)) && (
                <div className="flex gap-2 pt-1">
                  <Select
                    aria-label="Add product to order"
                    value={addProductId}
                    onChange={(e) => setAddProductId(e.target.value)}
                    className="flex-1 text-xs"
                  >
                    <option value="">+ Add another product...</option>
                    {availableSupplierProducts
                      .filter((p) => !editItems.some((it) => it.product_id === p.id))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.unit_code})
                        </option>
                      ))}
                  </Select>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!addProductId}
                    onClick={() => {
                      const prod = availableSupplierProducts.find((p) => p.id === addProductId);
                      if (!prod) return;
                      setEditItems((prev) => [
                        ...prev,
                        { product_id: prod.id, quantity: Math.max(prod.min_order_qty, prod.qty_increment) },
                      ]);
                      setAddProductId('');
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </Button>
                </div>
              )}
            </div>

            <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Subtotal</span>
                <span className="tabular-nums">{formatINR(editPreview.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Discount ({editPreview.discountPct}%)</span>
                <span className="tabular-nums text-[#16A34A]">-{formatINR(editPreview.discount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Estimated GST</span>
                <span className="tabular-nums">{formatINR(editPreview.tax)}</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[#E2E8F0] font-bold text-sm">
                <span>Updated Total</span>
                <span className="tabular-nums text-[#15803D]">{formatINR(editPreview.total)}</span>
              </div>
              {editPreview.creditLimitEnabled && (
                <p className="text-[11px] text-[#64748B] pt-1">
                  Available Credit (incl. this order):{' '}
                  <strong className="text-[#0F172A]">{formatINR(editPreview.effectiveAvailable)}</strong>
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <Button type="button" variant="outline" onClick={() => setEditingOrder(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingEdit || !editPreview.modStatus.allowed}
              >
                {isSavingEdit ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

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
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-lg font-bold text-[#0F172A]">Account & Credit Summary</h1>

      {/* Supplier Order-on-Behalf Permission (Selected Supplier Only) */}
      <div id="order-permissions" className="scroll-mt-20">
      <Card className="p-5 space-y-4 border-[#BBF7D0]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              <h2 className="text-sm font-bold text-[#0F172A]">Supplier Order-on-Behalf Permission</h2>
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              Control whether <strong>{activeSupplier.name}</strong> is allowed to place orders on your behalf from their portal. Only you can change this setting — suppliers cannot enable it themselves.
            </p>
          </div>
          <Badge variant={activeCustomer.allow_supplier_order_entry ? 'success' : 'warning'} className="shrink-0">
            {activeCustomer.allow_supplier_order_entry ? 'Allowed' : 'Not Allowed'}
          </Badge>
        </div>

        {!canManagePermissions && (
          <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-3 py-2 text-xs text-[#92400E]">
            Only the Customer Owner or Purchase Manager can modify supplier order permissions.
          </div>
        )}

        {(() => {
          const supName = activeSupplier.name;
          const isAllowed = Boolean(activeCustomer.allow_supplier_order_entry);
          const isBusy = updatingCustomerId === activeCustomer.id;
          const lastUpdated = activeCustomer.supplier_order_permission_updated_at
            ? formatDateIN(activeCustomer.supplier_order_permission_updated_at.slice(0, 10))
            : null;

          return (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs sm:text-sm font-semibold text-[#0F172A]">{supName}</p>
                  <Badge variant={isAllowed ? 'success' : 'warning'} className="text-[10px]">
                    {isAllowed ? 'Allowed' : 'Not Allowed'}
                  </Badge>
                </div>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  {[activeSupplier.business_type, activeSupplier.city].filter(Boolean).join(' • ') || 'Selected supplier'}
                  {lastUpdated ? ` • Updated ${lastUpdated}` : ''}
                </p>
                <p className="text-[11px] text-[#475569] mt-1">
                  {isAllowed
                    ? 'This supplier can create orders on your behalf. Such orders are always tagged "Placed by Supplier".'
                    : 'Blocked from creating orders on your behalf. Only you can submit orders.'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isAllowed}
                aria-label={`Allow ${supName} to place orders on my behalf`}
                disabled={!canManagePermissions || isBusy}
                onClick={() => handleTogglePermission(activeCustomer.tenant_id, activeCustomer.id, supName, !isAllowed)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                  isAllowed ? 'bg-[#15803D]' : 'bg-[#CBD5E1]'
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

      <Card className="p-5 space-y-3 text-xs">
        <div className="flex justify-between"><span className="text-[#64748B]">Buyer Organization</span><span className="font-semibold">{activeCustomer.business_name}</span></div>
        <div className="flex justify-between"><span className="text-[#64748B]">Active Supplier</span><span className="font-semibold">{activeSupplier.name}</span></div>
        <div className="flex justify-between"><span className="text-[#64748B]">Credit Limit</span><span className="font-semibold tabular-nums">{formatINR(credit.creditLimit)}</span></div>
        <div className="flex justify-between"><span className="text-[#64748B]">Outstanding</span><span className="font-semibold tabular-nums">{formatINR(credit.outstanding)}</span></div>
        <div className="flex justify-between"><span className="text-[#64748B]">Reserved (Open Orders)</span><span className="font-semibold tabular-nums">{formatINR(credit.reserved)}</span></div>
        <div className="flex justify-between pt-2 border-t border-[#E2E8F0]"><span className="font-bold">Available Credit</span><span className="font-bold text-[#15803D] tabular-nums">{formatINR(credit.available)}</span></div>
      </Card>
      <Card className="p-5">
        <h3 className="text-sm font-bold mb-3">Authorized Delivery Sites ({availableSites.length})</h3>
        <div className="space-y-2 text-xs">
          {availableSites.map((s) => (
            <div key={s.id} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <p className="font-semibold">{s.site_name} ({s.site_code})</p>
              <p className="text-[#64748B]">{s.address}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Clearly Separated: Supplier Contact vs Platform Support */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="p-5 space-y-2 text-xs">
          <h3 className="text-sm font-bold text-[#0F172A]">Contact Your Supplier</h3>
          <p className="text-[#64748B]">
            For orders, product availability, deliveries, rates, or invoices, contact{' '}
            <strong className="text-[#0F172A]">{activeSupplier.name}</strong> directly.
          </p>
          {activeSupplier.mobile && (
            <p className="font-semibold text-[#0F172A]">Phone: {activeSupplier.mobile}</p>
          )}
          {activeSupplier.email && (
            <p className="text-[#475569] break-all">Email: {activeSupplier.email}</p>
          )}
        </Card>

        <Card className="p-5 space-y-2 text-xs bg-[#F0FDF4] border-[#BBF7D0]">
          <h3 className="text-sm font-bold text-[#052E16]">Contact {BRAND.productName} Support</h3>
          <p className="text-[#14532D]">
            For technical help with the software platform ({BRAND.brandAttribution}):
          </p>
          <p className="font-semibold text-[#052E16]">WhatsApp / Phone: {BRAND.contact.phoneDisplay}</p>
          <p className="text-[#14532D] break-all">Email: {BRAND.contact.email}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={getSupportRequestUrl('Buyer Portal')}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-[#15803D] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#14532D]"
            >
              WhatsApp Support
            </a>
            <a
              href={getSubjectEmailUrl('technical')}
              className="rounded-md border border-[#BBF7D0] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#14532D] hover:bg-[#DCFCE7]"
            >
              Email Support
            </a>
            <Link to="/help-center" className="py-1.5 text-[11px] font-semibold text-[#15803D] hover:underline">
              Help Centre
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
