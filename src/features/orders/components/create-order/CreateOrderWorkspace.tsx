import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  MapPin,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Button, Input, Label, Select } from '@/components/ui/primitives';
import { ProductThumbnail } from '@/components/ui/ProductThumbnail';
import {
  calculateCreditSummary,
  calculateGSTLine,
  canSupplierPlaceOrderOnBehalf,
  resolveEffectiveDiscountPct,
  resolveEffectivePrice,
} from '@/services/businessRules';
import {
  Category,
  CustomerPrice,
  CustomerSite,
  LedgerEntry,
  Order,
  Product,
  SitePrice,
  SupplierCustomer,
  Tenant,
} from '@/types/database';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import { toast } from 'sonner';
import { getLocalDateISO } from '../orderUiHelpers';
import { ProductQuantityStepper } from './ProductQuantityStepper';
import { CustomerSelectionSheet, DeliverySiteSheet } from './CustomerSitePickerSheet';
import {
  CustomerCreditSummary,
  CustomerPermissionAlert,
  OrderSuccessState,
} from './CreateOrderAlerts';

interface QuickOrderLine {
  prod: Product;
  quantity: number;
  rate: number;
  source: 'site' | 'customer' | 'default';
  lineTotal: number;
}

interface CreateOrderWorkspaceProps {
  open: boolean;
  tenantId: string;
  activeTenant?: Tenant;
  customers: SupplierCustomer[];
  sites: CustomerSite[];
  categories: Category[];
  products: Product[];
  customerPrices: CustomerPrice[];
  sitePrices: SitePrice[];
  ledgerEntries: LedgerEntry[];
  orders: Order[];
  onClose: () => void;
  onOrderCreated: (order: Order) => void;
  onViewOrder: (order: Order) => void;
  onPlaceOrder: (input: {
    tenantId: string;
    customerId: string;
    siteId: string;
    deliveryDate: string;
    items: { product_id: string; quantity: number }[];
    remarks?: string;
    source: 'supplier_admin';
    idempotencyKey: string;
  }) => { ok: boolean; error?: string; order?: Order };
}

export function CreateOrderWorkspace({
  open,
  tenantId,
  activeTenant,
  customers,
  sites,
  categories,
  products,
  customerPrices,
  sitePrices,
  ledgerEntries,
  orders,
  onClose,
  onOrderCreated,
  onViewOrder,
  onPlaceOrder,
}: CreateOrderWorkspaceProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const custSites = useMemo(() => sites.filter((s) => s.customer_id === customerId), [sites, customerId]);
  const [siteId, setSiteId] = useState(custSites[0]?.id ?? '');
  const [deliveryDate, setDeliveryDate] = useState(getLocalDateISO(1));
  const [remarks, setRemarks] = useState('');

  const [prodSearch, setProdSearch] = useState('');
  const [prodCatId, setProdCatId] = useState<'all' | 'selected' | string>('all');
  const [cartQtyMap, setCartQtyMap] = useState<Record<string, number>>({});

  // Mobile sheets & review step
  const [customerSheetOpen, setCustomerSheetOpen] = useState(false);
  const [siteSheetOpen, setSiteSheetOpen] = useState(false);
  const [mobileReviewOpen, setMobileReviewOpen] = useState(false);
  const [mobileEditingDelivery, setMobileEditingDelivery] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const idempotencyKeyRef = useRef<string>(`sup_${Date.now()}`);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !customerSheetOpen && !siteSheetOpen) {
        if (mobileReviewOpen) {
          setMobileReviewOpen(false);
        } else {
          handleRequestClose();
        }
      }
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, customerSheetOpen, siteSheetOpen, mobileReviewOpen, cartQtyMap]);

  useEffect(() => {
    if (!customerId && customers.length > 0) {
      setCustomerId(customers[0].id);
    }
  }, [customerId, customers]);

  useEffect(() => {
    if (custSites.length > 0 && !custSites.some((s) => s.id === siteId)) {
      setSiteId(custSites[0].id);
    } else if (custSites.length === 0 && siteId) {
      setSiteId('');
    }
  }, [custSites, siteId]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId),
    [customers, customerId]
  );
  const selectedSite = useMemo(
    () => custSites.find((s) => s.id === siteId),
    [custSites, siteId]
  );

  const permission = useMemo(
    () => canSupplierPlaceOrderOnBehalf(selectedCustomer),
    [selectedCustomer]
  );

  const effectiveDiscount = resolveEffectiveDiscountPct({
    customerDiscountPct: selectedCustomer?.default_discount_pct ?? 0,
    siteDiscountPct: selectedSite?.site_discount_pct,
  });

  const isInterState = Boolean(
    activeTenant && selectedCustomer && activeTenant.state_code !== selectedCustomer.state_code
  );

  const cartSummary = useMemo(() => {
    let subtotal = 0;
    let discount = 0;
    let tax = 0;
    let total = 0;
    const lines: QuickOrderLine[] = [];

    for (const [productId, qty] of Object.entries(cartQtyMap)) {
      if (qty <= 0) continue;
      const prod = products.find((p) => p.id === productId);
      if (!prod || !selectedCustomer) continue;
      const { rate, source } = resolveEffectivePrice({
        product: prod,
        customerId: selectedCustomer.id,
        siteId: siteId || undefined,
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
    products,
    selectedCustomer,
    siteId,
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

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredCatalog = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products
      .filter((p) => {
        if (prodCatId === 'selected') return (cartQtyMap[p.id] ?? 0) > 0;
        if (prodCatId !== 'all') return p.category_id === prodCatId;
        return true;
      })
      .filter((p) =>
        !q
          ? true
          : `${p.name} ${p.product_code} ${p.id} ${p.sku ?? ''} ${p.brand ?? ''}`
              .toLowerCase()
              .includes(q)
      );
  }, [products, prodCatId, prodSearch, cartQtyMap]);

  if (!open) return null;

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

  const resetForm = () => {
    setCartQtyMap({});
    setProdSearch('');
    setProdCatId('all');
    setRemarks('');
    setMobileReviewOpen(false);
    setCreatedOrder(null);
    idempotencyKeyRef.current = `sup_${Date.now()}`;
  };

  const handleRequestClose = () => {
    if (!createdOrder && cartSummary.lines.length > 0 && !submitting) {
      if (!window.confirm('Discard unsaved items in this order?')) return;
    }
    setCreatedOrder(null);
    setMobileReviewOpen(false);
    onClose();
  };

  const handleCustomerChange = (nextId: string) => {
    if (nextId === customerId) return;
    if (cartSummary.lines.length > 0) {
      toast.info('Prices recalculated for the selected customer.');
    }
    setCustomerId(nextId);
    const firstSite = sites.find((s) => s.customer_id === nextId);
    setSiteId(firstSite?.id ?? '');
  };

  const handleSiteChange = (nextSiteId: string) => {
    if (nextSiteId === siteId) return;
    if (cartSummary.lines.length > 0) {
      toast.info('Prices updated for the selected delivery site.');
    }
    setSiteId(nextSiteId);
  };

  const handleClearCart = () => {
    if (cartSummary.lines.length === 0) return;
    if (!window.confirm('Clear all selected products from this order?')) return;
    setCartQtyMap({});
    setMobileReviewOpen(false);
  };

  const handleSubmit = () => {
    if (submitting) return;
    if (!selectedCustomer) {
      toast.error('Please select a customer.');
      return;
    }
    if (!permission.allowed) {
      toast.error(permission.reason ?? 'Customer approval is required to place orders on their behalf.');
      return;
    }
    const targetSiteId = siteId || custSites[0]?.id || '';
    if (!targetSiteId) {
      toast.error('Please add a delivery site for this customer first.');
      return;
    }
    if (cartSummary.lines.length === 0) {
      toast.error('Please add at least one product.');
      return;
    }
    setSubmitting(true);
    const res = onPlaceOrder({
      tenantId,
      customerId: selectedCustomer.id,
      siteId: targetSiteId,
      deliveryDate,
      items: cartSummary.lines.map((l) => ({ product_id: l.prod.id, quantity: l.quantity })),
      remarks: remarks.trim() || undefined,
      source: 'supplier_admin',
      idempotencyKey: idempotencyKeyRef.current,
    });
    setSubmitting(false);
    if (!res.ok || !res.order) {
      toast.error(res.error ?? 'Failed to create order.');
      return;
    }
    setCreatedOrder(res.order);
    onOrderCreated(res.order);
    toast.success(`Order ${res.order.order_number} created`);
  };

  const todayIso = getLocalDateISO(0);
  const tomorrowIso = getLocalDateISO(1);
  const selectedCount = cartSummary.lines.length;
  const canSubmit =
    !submitting &&
    Boolean(selectedCustomer) &&
    custSites.length > 0 &&
    selectedCount > 0 &&
    permission.allowed;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F9FB]"
      role="dialog"
      aria-modal="true"
      aria-label="Create Order"
    >
      {/* Top Sticky Header */}
      <header className="shrink-0 bg-white border-b border-[#E4E7EC] px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 pt-safe">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => (mobileReviewOpen ? setMobileReviewOpen(false) : handleRequestClose())}
            aria-label="Back"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#344054] hover:bg-[#F2F4F7] shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-semibold text-[#101828] truncate">
              {createdOrder ? 'Order Confirmation' : mobileReviewOpen ? 'Review Order' : 'Create Order'}
            </h1>
            <p className="hidden sm:block text-xs text-[#667085] truncate">
              Select a customer and add products to create an order.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden lg:inline-flex items-center gap-1 rounded-md border border-[#E4E7EC] bg-[#F7F9FB] px-2 py-1 text-[11px] text-[#667085]">
            Press <kbd className="font-mono font-semibold text-[#344054]">/</kbd> to search
          </span>
          {!createdOrder && (
            <Button type="button" variant="outline" size="sm" onClick={handleRequestClose}>
              <X className="w-4 h-4 sm:hidden" />
              <span className="hidden sm:inline">Cancel</span>
            </Button>
          )}
        </div>
      </header>

      {/* Success State */}
      {createdOrder ? (
        <OrderSuccessState
          order={createdOrder}
          customerName={selectedCustomer?.business_name ?? 'Customer'}
          siteName={selectedSite?.site_name ?? ''}
          onViewOrder={() => {
            const ord = createdOrder;
            resetForm();
            onClose();
            onViewOrder(ord);
          }}
          onCreateAnother={() => resetForm()}
          onBackToOrders={() => {
            resetForm();
            onClose();
          }}
        />
      ) : mobileReviewOpen ? (
        /* Full-Screen Mobile Order Review Step */
        <div className="flex-1 flex flex-col min-h-0 md:hidden">
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-28">
            {/* Compact Delivery Info */}
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm text-[#101828]">{selectedCustomer?.business_name}</p>
                <button
                  type="button"
                  onClick={handleClearCart}
                  className="text-xs font-medium text-[#B42318] hover:underline"
                >
                  Clear
                </button>
              </div>
              <p className="text-[#475467] inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#167A45]" /> {selectedSite?.site_name || 'No site selected'}
              </p>
              <p className="text-[#667085] inline-flex items-center gap-1 ml-3">
                <Calendar className="w-3.5 h-3.5" /> {formatDateIN(deliveryDate)}
              </p>
            </div>

            {selectedCustomer && (
              <CustomerPermissionAlert
                customerName={selectedCustomer.business_name}
                status={permission.status}
                onSelectAnotherCustomer={() => setCustomerSheetOpen(true)}
              />
            )}

            {/* Selected Items Card */}
            <div className="rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-[#E4E7EC] bg-[#F7F9FB] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#101828]">Selected Products ({selectedCount})</span>
                <button
                  type="button"
                  onClick={() => setMobileReviewOpen(false)}
                  className="text-xs font-semibold text-[#167A45]"
                >
                  + Add More
                </button>
              </div>
              <div className="divide-y divide-[#E4E7EC]">
                {cartSummary.lines.map(({ prod, quantity, rate, lineTotal }) => (
                  <div key={prod.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <ProductThumbnail
                          src={prod.image_url}
                          alt={prod.name}
                          categoryName={prod.category_name ?? categoryMap.get(prod.category_id)}
                          size="sm"
                          previewable
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#101828]">{prod.name}</p>
                          <p className="text-xs text-[#667085] tabular-nums">
                            {formatQty(quantity)} {prod.unit_code} × {formatINR(rate)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${prod.name}`}
                        onClick={() => setProductQty(prod.id, 0)}
                        className="p-1.5 text-[#98A2B3] hover:text-[#B42318]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <ProductQuantityStepper
                        productName={prod.name}
                        quantity={quantity}
                        increment={prod.qty_increment}
                        onChange={(q) => setProductQty(prod.id, q)}
                        compact
                      />
                      <span className="text-sm font-semibold text-[#101828] tabular-nums">
                        {formatINR(lineTotal)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-[#475467]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">{formatINR(cartSummary.subtotal)}</span>
              </div>
              {cartSummary.discount > 0 && (
                <div className="flex justify-between text-[#475467]">
                  <span>Discount ({effectiveDiscount.discountPct}%)</span>
                  <span className="tabular-nums font-medium text-[#067647]">-{formatINR(cartSummary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#475467]">
                <span>Estimated GST</span>
                <span className="tabular-nums font-medium">{formatINR(cartSummary.tax)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E4E7EC] text-sm font-semibold text-[#101828]">
                <span>Estimated Total</span>
                <span className="tabular-nums text-[#167A45] text-base">{formatINR(cartSummary.total)}</span>
              </div>
            </div>

            {selectedCustomer && creditSummary && (
              <CustomerCreditSummary
                creditLimitEnabled={selectedCustomer.credit_limit_enabled}
                availableCredit={creditSummary.available}
                orderTotal={cartSummary.total}
              />
            )}

            <div>
              <Label className="mb-1.5 block text-xs font-medium text-[#344054]">Order Remarks (Optional)</Label>
              <Input
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="e.g. Deliver before 6 AM"
                className="h-11 bg-white"
              />
            </div>
          </div>

          <div className="shrink-0 bg-white border-t border-[#E4E7EC] px-4 py-3 pb-safe">
            <Button
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmit}
              className="w-full h-12 bg-[#167A45] hover:bg-[#116338] text-white text-sm font-semibold rounded-xl"
            >
              {submitting ? 'Creating Order...' : `Create Order • ${formatINR(cartSummary.total)}`}
            </Button>
          </div>
        </div>
      ) : (
        /* Main Responsive Workspace */
        <div className="flex-1 flex flex-col min-h-0">
          {/* Main Scrollable Content (Single clean scroll area on mobile; 2-col split on desktop) */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 max-w-[1440px] w-full mx-auto space-y-4 pb-28 md:pb-6">
            {/* MOBILE: Compact Editable Customer & Delivery Summary Card */}
            <div className="md:hidden rounded-xl border border-[#E4E7EC] bg-white p-3.5 space-y-2">
              {!mobileEditingDelivery && selectedCustomer ? (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold text-[#101828] flex items-center gap-1.5 truncate">
                      <User className="w-3.5 h-3.5 text-[#167A45] shrink-0" />
                      <span className="truncate">{selectedCustomer.business_name}</span>
                    </p>
                    <p className="text-xs text-[#475467] flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#667085] shrink-0" />
                      <span className="truncate">{selectedSite?.site_name ?? 'No delivery site'}</span>
                    </p>
                    <p className="text-xs text-[#667085] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>Delivery: {formatDateIN(deliveryDate)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileEditingDelivery(true)}
                    className="text-xs font-semibold text-[#167A45] px-2.5 py-1 rounded-lg bg-[#ECFDF3] shrink-0"
                  >
                    Edit
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#101828]">Customer &amp; Delivery</span>
                    {selectedCustomer && (
                      <button
                        type="button"
                        onClick={() => setMobileEditingDelivery(false)}
                        className="text-xs font-semibold text-[#167A45]"
                      >
                        Done
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomerSheetOpen(true)}
                    className="w-full text-left px-3 py-2.5 rounded-lg border border-[#E4E7EC] bg-[#F7F9FB] text-sm font-medium text-[#101828] flex items-center justify-between"
                  >
                    <span className="truncate">{selectedCustomer?.business_name ?? 'Select customer...'}</span>
                    <span className="text-xs text-[#167A45] font-semibold">Change</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSiteSheetOpen(true)}
                    className="w-full text-left px-3 py-2.5 rounded-lg border border-[#E4E7EC] bg-[#F7F9FB] text-sm font-medium text-[#101828] flex items-center justify-between"
                  >
                    <span className="truncate">{selectedSite?.site_name ?? 'Select delivery site...'}</span>
                    <span className="text-xs text-[#167A45] font-semibold">Change</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryDate(todayIso)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-medium border',
                        deliveryDate === todayIso
                          ? 'bg-[#167A45] text-white border-[#167A45]'
                          : 'bg-white text-[#475467] border-[#E4E7EC]'
                      )}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryDate(tomorrowIso)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-medium border',
                        deliveryDate === tomorrowIso
                          ? 'bg-[#167A45] text-white border-[#167A45]'
                          : 'bg-white text-[#475467] border-[#E4E7EC]'
                      )}
                    >
                      Tomorrow
                    </button>
                    <Input
                      type="date"
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="flex-1 h-9 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* DESKTOP: Single Horizontal Customer & Delivery Bar (38% / 37% / 25%) */}
            <div className="hidden md:grid grid-cols-12 gap-3 rounded-xl border border-[#E4E7EC] bg-white p-4">
              <div className="col-span-5">
                <Label className="mb-1.5 block text-xs font-medium text-[#344054]">Customer</Label>
                <Select
                  value={customerId}
                  onChange={(e) => handleCustomerChange(e.target.value)}
                  className="h-10 text-sm"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.business_name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="col-span-4">
                <Label className="mb-1.5 flex items-center gap-1 text-xs font-medium text-[#344054]">
                  <MapPin className="w-3.5 h-3.5 text-[#167A45]" /> Delivery Site
                </Label>
                {custSites.length === 0 ? (
                  <p className="text-xs text-[#B42318] mt-2">
                    No delivery site added for this customer.
                  </p>
                ) : (
                  <Select
                    value={siteId}
                    onChange={(e) => handleSiteChange(e.target.value)}
                    className="h-10 text-sm"
                  >
                    {custSites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.site_name}
                      </option>
                    ))}
                  </Select>
                )}
              </div>
              <div className="col-span-3">
                <div className="flex items-center justify-between mb-1.5">
                  <Label className="text-xs font-medium text-[#344054]">Delivery Date</Label>
                  <div className="flex items-center gap-1 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setDeliveryDate(todayIso)}
                      className={cn(
                        'px-1.5 py-0.5 rounded font-medium',
                        deliveryDate === todayIso ? 'bg-[#ECFDF3] text-[#067647]' : 'text-[#667085] hover:text-[#101828]'
                      )}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryDate(tomorrowIso)}
                      className={cn(
                        'px-1.5 py-0.5 rounded font-medium',
                        deliveryDate === tomorrowIso ? 'bg-[#ECFDF3] text-[#067647]' : 'text-[#667085] hover:text-[#101828]'
                      )}
                    >
                      Tmrw
                    </button>
                  </div>
                </div>
                <Input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
            </div>

            {/* Permission Status Banner */}
            {selectedCustomer && (
              <CustomerPermissionAlert
                customerName={selectedCustomer.business_name}
                status={permission.status}
                onSelectAnotherCustomer={() => setCustomerSheetOpen(true)}
              />
            )}

            {/* Two-Column Workspace (Desktop 68% / 32%) */}
            <div className="grid lg:grid-cols-12 gap-5 items-start">
              {/* LEFT: Fast Product Catalogue */}
              <div className="lg:col-span-8 space-y-3">
                {selectedCustomer && (
                  <p className="text-xs text-[#667085]">
                    Showing prices for <strong className="text-[#101828]">{selectedCustomer.business_name}</strong>
                    {selectedSite ? ` • ${selectedSite.site_name}` : ''}
                  </p>
                )}

                {/* Search + Category Pills */}
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder="Search products by name, code, SKU, or ID..."
                      className="w-full pl-9 pr-8 h-10 bg-white border border-[#E4E7EC] rounded-xl text-sm text-[#101828] placeholder:text-[#667085] focus:outline-none focus:border-[#167A45] focus:ring-2 focus:ring-[#ECFDF3]"
                    />
                    {prodSearch && (
                      <button
                        type="button"
                        aria-label="Clear product search"
                        onClick={() => setProdSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#101828]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {[
                      { id: 'all', label: 'All Products' },
                      { id: 'selected', label: `Selected (${selectedCount})` },
                      ...categories.map((c) => ({ id: c.id, label: c.name })),
                    ].map((cat) => {
                      const active = prodCatId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setProdCatId(cat.id)}
                          className={cn(
                            'shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap',
                            active
                              ? 'bg-[#167A45] text-white border-[#167A45]'
                              : 'bg-white text-[#475467] border-[#E4E7EC] hover:bg-[#F2F4F7]'
                          )}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Product List Rows */}
                <div className="rounded-xl border border-[#E4E7EC] bg-white divide-y divide-[#E4E7EC] overflow-hidden">
                  {filteredCatalog.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#667085]">
                      {prodCatId === 'selected'
                        ? 'No products selected yet. Switch to All Products to add items.'
                        : 'No products match your search.'}
                    </div>
                  ) : (
                    filteredCatalog.map((p) => {
                      const { rate, source } = resolveEffectivePrice({
                        product: p,
                        customerId,
                        siteId: siteId || undefined,
                        customerPrices,
                        sitePrices,
                      });
                      const qty = cartQtyMap[p.id] ?? 0;
                      const isSelected = qty > 0;
                      const lineAmount = isSelected ? qty * rate : 0;

                      return (
                        <div
                          key={p.id}
                          className={cn(
                            'px-3.5 py-3 flex items-center justify-between gap-3 transition-colors',
                            isSelected ? 'bg-[#F0FDF4]' : 'hover:bg-[#F7F9FB]'
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <ProductThumbnail
                              src={p.image_url}
                              alt={p.name}
                              categoryName={p.category_name ?? categoryMap.get(p.category_id)}
                              size="md"
                              previewable
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#101828] truncate">{p.name}</p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-xs text-[#667085]">
                                <span className="font-semibold text-[#101828] tabular-nums">
                                  {formatINR(rate)} <span className="font-normal text-[#667085]">/ {p.unit_code}</span>
                                </span>
                                {p.product_code && (
                                  <span className="font-mono text-[10px] text-[#667085] bg-[#F2F4F7] rounded px-1.5 py-0.5">
                                    {p.product_code}
                                  </span>
                                )}
                                {source !== 'default' && (
                                  <span className="text-[10px] font-medium text-[#067647] bg-[#ECFDF3] border border-[#ABEFC6] rounded-full px-1.5 py-0.2 capitalize">
                                    {source} price
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <ProductQuantityStepper
                              productName={p.name}
                              quantity={qty}
                              increment={p.qty_increment}
                              onChange={(nextQty) => setProductQty(p.id, nextQty)}
                            />
                            {isSelected && (
                              <span className="text-[11px] font-semibold text-[#167A45] tabular-nums">
                                {formatINR(lineAmount)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* RIGHT: Sticky Desktop Order Summary */}
              <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-4">
                <div className="rounded-xl border border-[#E4E7EC] bg-white p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#101828] flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-[#167A45]" /> Order Summary
                    </h2>
                    <div className="flex items-center gap-2">
                      {selectedCount > 0 && (
                        <button
                          type="button"
                          onClick={handleClearCart}
                          className="text-[11px] font-medium text-[#B42318] hover:underline"
                        >
                          Clear
                        </button>
                      )}
                      <span className="rounded-full bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                        {selectedCount} {selectedCount === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                  </div>

                  {selectedCount === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#D0D5DD] bg-[#F7F9FB] px-4 py-8 text-center">
                      <p className="text-xs font-semibold text-[#344054]">Your order is empty</p>
                      <p className="text-[11px] text-[#667085] mt-1">Add products to see the order summary.</p>
                    </div>
                  ) : (
                    <div className="max-h-56 overflow-y-auto divide-y divide-[#F2F4F7] -mx-1 px-1">
                      {cartSummary.lines.map(({ prod, quantity, rate, lineTotal }) => (
                        <div key={prod.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <ProductThumbnail
                              src={prod.image_url}
                              alt={prod.name}
                              categoryName={prod.category_name ?? categoryMap.get(prod.category_id)}
                              size="xs"
                              previewable
                            />
                            <div className="min-w-0">
                              <p className="font-medium text-[#101828] truncate">{prod.name}</p>
                              <p className="text-[11px] text-[#667085] tabular-nums">
                                {formatQty(quantity)} {prod.unit_code} × {formatINR(rate)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-semibold text-[#101828] tabular-nums">{formatINR(lineTotal)}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${prod.name}`}
                              onClick={() => setProductQty(prod.id, 0)}
                              className="text-[#98A2B3] hover:text-[#B42318]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5 pt-3 border-t border-[#E4E7EC] text-xs">
                    <div className="flex justify-between text-[#475467]">
                      <span>Subtotal</span>
                      <span className="tabular-nums font-medium">{formatINR(cartSummary.subtotal)}</span>
                    </div>
                    {cartSummary.discount > 0 && (
                      <div className="flex justify-between text-[#475467]">
                        <span>Discount ({effectiveDiscount.discountPct}%)</span>
                        <span className="tabular-nums font-medium text-[#067647]">-{formatINR(cartSummary.discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#475467]">
                      <span>Estimated GST</span>
                      <span className="tabular-nums font-medium">{formatINR(cartSummary.tax)}</span>
                    </div>
                    <div className="flex justify-between pt-2.5 mt-1 border-t border-[#E4E7EC] text-sm font-semibold text-[#101828]">
                      <span>Estimated Total</span>
                      <span className="tabular-nums text-lg text-[#167A45]">{formatINR(cartSummary.total)}</span>
                    </div>
                  </div>

                  {selectedCustomer && creditSummary && (
                    <CustomerCreditSummary
                      creditLimitEnabled={selectedCustomer.credit_limit_enabled}
                      availableCredit={creditSummary.available}
                      orderTotal={cartSummary.total}
                    />
                  )}

                  <div>
                    <Label className="mb-1 block text-xs font-medium text-[#344054]">Order Remarks (Optional)</Label>
                    <Input
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g. Deliver before 6 AM"
                      className="h-9 text-xs"
                    />
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Button type="button" variant="outline" className="w-24" onClick={handleRequestClose}>
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      disabled={!canSubmit}
                      onClick={handleSubmit}
                      className="flex-1 bg-[#167A45] hover:bg-[#116338] text-white font-semibold"
                    >
                      {submitting ? 'Creating...' : 'Create Order'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MOBILE / TABLET: Sticky Bottom Cart Bar */}
          <div className="lg:hidden shrink-0 bg-white border-t border-[#E4E7EC] px-4 py-3 pb-safe">
            {selectedCount === 0 ? (
              <div className="flex items-center justify-between text-xs text-[#667085] h-11">
                <span>Add products to start your order</span>
                <span className="font-semibold text-[#101828] tabular-nums">₹0.00</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 768) {
                    setMobileReviewOpen(true);
                  } else {
                    handleSubmit();
                  }
                }}
                disabled={window.innerWidth >= 768 && !canSubmit}
                className="w-full h-12 rounded-xl bg-[#167A45] hover:bg-[#116338] text-white px-4 flex items-center justify-between shadow-sm disabled:opacity-60"
              >
                <div className="text-left leading-tight">
                  <p className="text-[11px] font-medium text-emerald-100">
                    {selectedCount} {selectedCount === 1 ? 'Product' : 'Products'}
                  </p>
                  <p className="text-sm font-bold tabular-nums">{formatINR(cartSummary.total)}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  <span className="md:hidden">View Order</span>
                  <span className="hidden md:inline">{submitting ? 'Creating...' : 'Create Order'}</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Searchable Mobile Picker Sheets */}
      <CustomerSelectionSheet
        open={customerSheetOpen}
        onClose={() => setCustomerSheetOpen(false)}
        customers={customers}
        sites={sites}
        selectedCustomerId={customerId}
        onSelect={handleCustomerChange}
      />
      <DeliverySiteSheet
        open={siteSheetOpen}
        onClose={() => setSiteSheetOpen(false)}
        sites={custSites}
        selectedSiteId={siteId}
        onSelect={handleSiteChange}
      />
    </div>
  );
}
