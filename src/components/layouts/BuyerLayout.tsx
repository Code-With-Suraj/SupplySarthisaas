import { Suspense, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Building2,
  Check,
  CheckCheck,
  ClipboardList,
  Home,
  LogOut,
  MessageCircle,
  Package,
  Phone,
  ShoppingCart,
  Store,
  User,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { PageSEO } from '@/components/public/PageSEO';
import { Badge, Button, Modal } from '@/components/ui/primitives';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { MobileBottomNavigation, MobileInstallBanner } from '@/components/mobile';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/services/engine';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { formatDateTimeIN, formatINR } from '@/utils/formatters';
import { resolveEffectivePrice } from '@/services/businessRules';
import { evaluateSubscription } from '@/utils/subscriptionStatus';
import { sbFetchBuyerSupplierAvailability } from '@/services/supabaseSync';
import { cn } from '@/utils/cn';

export function BuyerLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [supplierAvailability, setSupplierAvailability] = useState<Record<string, boolean>>({});

  const {
    session,
    dataSource,
    syncStatus,
    tenants,
    subscriptions,
    customers,
    products,
    customerPrices,
    sitePrices,
    notifications,
    carts,
    getCartKey,
    switchBuyerSupplier,
    markNotificationRead,
    markAllNotificationsRead,
    logout,
  } = useAppStore();

  const buyerOrgId = session?.account.buyerOrgId;
  const connectedRelations = customers.filter((c) => c.buyer_org_id === buyerOrgId);
  const connectedTenantIds = useMemo(
    () => Array.from(new Set(connectedRelations.map((r) => r.tenant_id))),
    [connectedRelations]
  );
  const connectedTenantIdsKey = connectedTenantIds.join(',');

  useEffect(() => {
    if (dataSource !== 'supabase' || connectedTenantIds.length === 0) return;
    let active = true;
    const loadAvailability = () => {
      void sbFetchBuyerSupplierAvailability(connectedTenantIds).then((map) => {
        if (active && Object.keys(map).length > 0) {
          setSupplierAvailability(map);
        }
      });
    };
    loadAvailability();
    window.addEventListener('focus', loadAvailability);
    return () => {
      active = false;
      window.removeEventListener('focus', loadAvailability);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSource, connectedTenantIdsKey]);

  useSupabaseRealtime({
    mode: 'buyer',
    buyerOrgId: buyerOrgId ?? null,
    connectedTenantIds,
  });

  const activeTenantId = session?.activeBuyerSupplierTenantId ?? connectedRelations[0]?.tenant_id ?? '';
  const activeSupplier = tenants.find((t) => t.id === activeTenantId);
  const activeSupplierSub = subscriptions.find((s) => s.tenant_id === activeTenantId);
  const activeSupplierSubEval = evaluateSubscription(activeSupplierSub, 7);
  const isSupplierPaused =
    activeSupplierSubEval.isBlocked ||
    activeSupplier?.status === 'suspended' ||
    (activeTenantId in supplierAvailability && supplierAvailability[activeTenantId] === false);
  const activeCustomer = connectedRelations.find((c) => c.tenant_id === activeTenantId);
  const buyerDisplayName =
    activeCustomer?.contact_person?.trim() ||
    session?.user.full_name?.trim() ||
    activeCustomer?.business_name?.trim() ||
    'Customer';

  const welcomeSessionKey = session?.user.id ? `ss_buyer_welcome_${session.user.id}` : '';

  useEffect(() => {
    if (!welcomeSessionKey || !activeCustomer?.business_name) return;
    try {
      if (sessionStorage.getItem(welcomeSessionKey) === '1') return;
      sessionStorage.setItem(welcomeSessionKey, '1');
      setWelcomeOpen(true);
    } catch {
      setWelcomeOpen(true);
    }
  }, [welcomeSessionKey, activeCustomer?.business_name]);

  const handleLogout = () => {
    if (welcomeSessionKey) {
      try {
        sessionStorage.removeItem(welcomeSessionKey);
      } catch {
        // ignore storage errors
      }
    }
    setWelcomeOpen(false);
    logout();
    navigate('/login');
  };

  const supplierOptions = useMemo(
    () =>
      connectedRelations.map((rel) => {
        const sup = tenants.find((t) => t.id === rel.tenant_id);
        return {
          value: rel.tenant_id,
          label: sup?.name ?? rel.tenant_id,
          sublabel: [sup?.business_type, sup?.city].filter(Boolean).join(' • ') || undefined,
        };
      }),
    [connectedRelations, tenants]
  );

  const buyerNotifs = notifications.filter(
    (n) => connectedTenantIds.includes(n.tenant_id ?? '') || n.user_id === session?.user.id
  );
  const unreadNotifs = buyerNotifs.filter((n) => !n.is_read).length;

  const cartKey = activeCustomer ? getCartKey(activeTenantId, activeCustomer.id) : '';
  const cart = cartKey ? carts[cartKey] : undefined;
  const cartCount = cart?.items.length ?? 0;
  const cartAmount = (cart?.items ?? []).reduce((sum, ci) => {
    const prod = products.find((p) => p.id === ci.product_id);
    if (!prod) return sum;
    const { rate } = resolveEffectivePrice({
      product: prod,
      customerId: activeCustomer?.id,
      siteId: cart?.site_id,
      customerPrices,
      sitePrices,
    });
    return sum + ci.quantity * rate;
  }, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FB] pb-20 md:pb-0">
      <PageSEO
        title={activeSupplier?.name ? `Buyer Portal | ${activeSupplier.name} | SupplySarthi` : 'Buyer Portal | SupplySarthi'}
        description="SupplySarthi Buyer Ordering Portal"
        path="/buyer"
        noindex
      />
      <header className="sticky top-0 z-30 bg-white border-b border-[#E4E7EC] px-3.5 sm:px-4 py-2.5 pt-safe">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <Link to="/buyer" className="shrink-0">
              <BrandLogo size={28} />
            </Link>

            <SearchableSelect
              ariaLabel="Active Supplier"
              value={activeTenantId}
              options={supplierOptions}
              onChange={(val) => switchBuyerSupplier(val)}
              icon={Building2}
              variant="emerald"
              searchPlaceholder="Search supplier name or city..."
              emptyText="No matching suppliers"
              className="w-40 sm:w-52"
            />
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {[
              { to: '/buyer', label: 'Home', end: true },
              { to: '/buyer/products', label: 'Catalogue' },
              { to: '/buyer/cart', label: `Cart (${cartCount})` },
              { to: '/buyer/orders', label: 'Orders & Docs' },
              { to: '/buyer/account', label: 'Account' },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-[#ECFDF3] text-[#167A45] font-semibold'
                      : 'text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828]'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {dataSource === 'supabase' && syncStatus === 'error' && (
              <Badge variant="danger" className="hidden lg:inline-flex normal-case">
                Sync Error
              </Badge>
            )}
            {dataSource !== 'supabase' && (
              <Badge variant="neutral" className="hidden lg:inline-flex normal-case">
                Demo Mode
              </Badge>
            )}
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => setNotifOpen(true)}
              className="relative p-1.5 rounded-lg text-[#475569] hover:bg-[#F1F5F9] border border-[#E2E8F0]"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifs > 9 ? '9+' : unreadNotifs}
                </span>
              )}
            </button>
            <span className="hidden sm:inline text-xs text-[#64748B]">
              {buyerDisplayName} • {activeSupplier?.city}
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#DC2626] hover:bg-red-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-3.5 sm:p-4 pb-mobile-nav md:pb-6">
        <div className="md:hidden">
          <MobileInstallBanner />
        </div>
        {isSupplierPaused ? (
          <div className="min-h-[65vh] flex items-center justify-center py-8 px-4">
            <div className="max-w-md w-full bg-white rounded-2xl border border-[#E4E7EC] p-6 sm:p-8 text-center space-y-5 shadow-[0_4px_20px_rgba(16,24,40,0.05)]">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F2F4F7] border border-[#E4E7EC] flex items-center justify-center text-[#475467]">
                <Store className="w-6 h-6" />
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center rounded-full bg-[#F2F4F7] border border-[#E4E7EC] px-2.5 py-0.5 text-[11px] font-medium text-[#475467]">
                  Temporarily Unavailable
                </span>
                <h1 className="text-lg sm:text-xl font-semibold text-[#101828] tracking-tight">
                  Online ordering is temporarily paused
                </h1>
                <p className="text-xs sm:text-sm text-[#475467] leading-relaxed">
                  Portal ordering for <strong className="text-[#101828]">{activeSupplier?.name ?? 'this supplier'}</strong> is currently unavailable. Please reach out to the supplier directly for orders or delivery updates.
                </p>
              </div>

              {/* Direct Supplier Contact Actions (only if available) */}
              {activeSupplier?.mobile && (
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <a
                    href={`tel:${activeSupplier.mobile}`}
                    className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg bg-[#167A45] text-white text-xs font-semibold hover:bg-[#116338] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Call Supplier
                  </a>
                  <a
                    href={`https://wa.me/91${activeSupplier.mobile.replace(/\D/g, '').slice(-10)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg border border-[#E4E7EC] bg-white text-xs font-semibold text-[#101828] hover:bg-[#F7F9FB] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#167A45]" />
                    WhatsApp
                  </a>
                </div>
              )}

              {/* Switch to another active supplier if connected */}
              {connectedRelations.length > 1 && (
                <div className="pt-3 border-t border-[#E4E7EC] space-y-2 text-left">
                  <p className="text-[11px] font-medium text-[#667085] text-center">
                    Switch to another connected supplier
                  </p>
                  <div className="space-y-1.5">
                    {connectedRelations
                      .filter((r) => r.tenant_id !== activeTenantId)
                      .map((rel) => {
                        const sup = tenants.find((t) => t.id === rel.tenant_id);
                        return (
                          <button
                            key={rel.tenant_id}
                            type="button"
                            onClick={() => switchBuyerSupplier(rel.tenant_id)}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-[#E4E7EC] bg-[#F7F9FB] hover:bg-[#ECFDF3] hover:border-[#ABEFC6] transition-colors text-left"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#101828] truncate">
                                {sup?.name ?? rel.tenant_id}
                              </p>
                              {sup?.city && (
                                <p className="text-[11px] text-[#667085] truncate">{sup.city}</p>
                              )}
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[#167A45] shrink-0" />
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg border border-[#E4E7EC] bg-white text-xs font-medium text-[#475467] hover:bg-[#F7F9FB]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
                <p className="text-[11px] text-[#667085]">
                  Need assistance?{' '}
                  <a href={BRAND.links.email} className="text-[#167A45] font-medium hover:underline">
                    {BRAND.contact.email}
                  </a>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-16 text-xs text-[#64748B]">
                <span className="inline-block w-4 h-4 mr-2 rounded-full border-2 border-[#CBD5E1] border-t-[#15803D] animate-spin" />
                Loading view...
              </div>
            }
          >
            <Outlet />
          </Suspense>
        )}
      </main>

      {/* Buyer Login Welcome Pop-up */}
      <Modal
        open={welcomeOpen && Boolean(activeCustomer)}
        onClose={() => setWelcomeOpen(false)}
        title="Welcome Back"
        maxWidth="max-w-md"
      >
        <div className="text-center space-y-4 py-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#ECFDF3] border border-[#ABEFC6] flex items-center justify-center text-[#167A45]">
            <Check className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg sm:text-xl font-semibold text-[#101828]">
              Welcome, {activeCustomer?.business_name || buyerDisplayName}!
            </h2>
            {activeCustomer?.business_name &&
              buyerDisplayName &&
              buyerDisplayName.toLowerCase() !== activeCustomer.business_name.toLowerCase() && (
                <p className="text-xs font-medium text-[#167A45]">
                  Signed in as {buyerDisplayName}
                </p>
              )}
            <p className="text-xs sm:text-sm text-[#475467]">
              You have logged in to the Buyer Portal
              {activeSupplier?.name ? (
                <>
                  {' '}for <strong className="text-[#101828]">{activeSupplier.name}</strong>
                </>
              ) : null}
              .
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setWelcomeOpen(false)}
            className="w-full h-11 bg-[#167A45] hover:bg-[#116338] text-white font-semibold"
          >
            Continue to Portal
          </Button>
        </div>
      </Modal>

      {/* Buyer Real-time Notifications Modal */}
      <Modal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={`Notifications${unreadNotifs > 0 ? ` (${unreadNotifs} unread)` : ''}`}
        maxWidth="max-w-lg"
      >
        <div className="space-y-3">
          {unreadNotifs > 0 && (
            <div className="flex justify-end">
              <Button size="sm" variant="outline" onClick={() => markAllNotificationsRead()}>
                <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
              </Button>
            </div>
          )}
          {buyerNotifs.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64748B]">
              No notifications yet. Order, dispatch, challan &amp; invoice updates will appear here in real time.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg overflow-hidden">
              {buyerNotifs.slice(0, 30).map((n) => (
                <div
                  key={n.id}
                  className={`p-3 flex items-start justify-between gap-2 text-xs ${
                    !n.is_read ? 'bg-emerald-50/40' : 'bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A]">{n.title}</p>
                    <p className="text-[#475569] mt-0.5">{n.body}</p>
                    <p className="text-[10px] text-[#94A3B8] mt-1">{formatDateTimeIN(n.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {n.link && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!n.is_read) markNotificationRead(n.id);
                          setNotifOpen(false);
                          navigate(n.link!);
                        }}
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded border border-[#E2E8F0] text-[11px] font-medium hover:bg-[#F1F5F9]"
                      >
                        Open <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    {!n.is_read && (
                      <button
                        type="button"
                        aria-label="Mark read"
                        onClick={() => markNotificationRead(n.id)}
                        className="p-1 rounded border border-[#E2E8F0] text-[#15803D] hover:bg-emerald-50"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Sticky Mobile Cart Bar (hidden on Cart page to avoid overlap) */}
      {cartCount > 0 && !isSupplierPaused && !location.pathname.startsWith('/buyer/cart') && (
        <div className="fixed bottom-mobile-nav md:bottom-5 left-3.5 right-3.5 md:left-auto md:right-6 md:w-80 z-30">
          <Link
            to="/buyer/cart"
            className="flex items-center justify-between bg-[#167A45] text-white px-4 py-3 rounded-xl shadow-[0_8px_24px_rgba(16,24,40,0.18)] hover:bg-[#116338] transition-colors touch-press"
          >
            <div>
              <p className="text-[11px] font-medium text-emerald-100">
                {cartCount} {cartCount === 1 ? 'Product' : 'Products'}
              </p>
              <p className="text-sm font-bold tabular-nums">{formatINR(cartAmount)}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-white/15 px-3 py-1.5 rounded-lg">
              View Cart <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <div className="md:hidden">
        <MobileBottomNavigation
          items={[
            { to: '/buyer', label: 'Home', icon: Home, end: true },
            { to: '/buyer/products', label: 'Catalogue', icon: Package },
            { to: '/buyer/cart', label: 'Cart', icon: ShoppingCart, badge: cartCount },
            { to: '/buyer/orders', label: 'Orders', icon: ClipboardList },
            { to: '/buyer/account', label: 'Account', icon: User },
          ]}
        />
      </div>
    </div>
  );
}
