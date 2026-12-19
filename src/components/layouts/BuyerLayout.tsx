import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Building2,
  Check,
  CheckCheck,
  ClipboardList,
  Home,
  LogOut,
  Package,
  ShoppingCart,
  User,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Badge, Button, Modal } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { formatDateTimeIN, formatINR } from '@/utils/formatters';
import { resolveEffectivePrice } from '@/services/businessRules';
import { cn } from '@/utils/cn';

export function BuyerLayout() {
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);

  const {
    session,
    dataSource,
    syncStatus,
    tenants,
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

  useSupabaseRealtime({
    mode: 'buyer',
    buyerOrgId: buyerOrgId ?? null,
    connectedTenantIds,
  });

  const activeTenantId = session?.activeBuyerSupplierTenantId ?? connectedRelations[0]?.tenant_id ?? '';
  const activeSupplier = tenants.find((t) => t.id === activeTenantId);
  const activeCustomer = connectedRelations.find((c) => c.tenant_id === activeTenantId);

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
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] pb-20 md:pb-0">
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0] px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link to="/buyer">
              <BrandLogo size={28} />
            </Link>

            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
              <Building2 className="w-3.5 h-3.5 text-[#15803D]" />
              <select
                aria-label="Active Supplier"
                value={activeTenantId}
                onChange={(e) => switchBuyerSupplier(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#14532D] focus:outline-none"
              >
                {connectedRelations.map((rel) => {
                  const sup = tenants.find((t) => t.id === rel.tenant_id);
                  return (
                    <option key={rel.tenant_id} value={rel.tenant_id}>
                      {sup?.name ?? rel.tenant_id}
                    </option>
                  );
                })}
              </select>
            </div>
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
                    isActive ? 'bg-[#15803D] text-white' : 'text-[#475569] hover:bg-[#F1F5F9]'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Badge
              variant={dataSource === 'supabase' ? (syncStatus === 'error' ? 'danger' : 'success') : 'neutral'}
              className="hidden lg:inline-flex normal-case"
            >
              {dataSource === 'supabase' ? (syncStatus === 'syncing' ? 'Syncing DB...' : 'Live PostgreSQL') : 'Demo Mode'}
            </Badge>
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
              {activeCustomer?.business_name} • {activeSupplier?.city}
            </span>
            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#DC2626] hover:bg-red-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4">
        <Outlet />
      </main>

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

      {/* Sticky Mobile Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-16 md:bottom-4 left-4 right-4 md:left-auto md:right-6 md:w-80 z-30">
          <Link
            to="/buyer/cart"
            className="flex items-center justify-between bg-[#15803D] text-white px-4 py-3 rounded-xl shadow-lg hover:bg-[#14532D]"
          >
            <div>
              <p className="text-xs font-medium opacity-90">{cartCount} items in cart</p>
              <p className="text-sm font-bold tabular-nums">{formatINR(cartAmount)}</p>
            </div>
            <span className="text-xs font-semibold bg-white/20 px-3 py-1.5 rounded-lg">View Cart →</span>
          </Link>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E2E8F0] grid grid-cols-5 h-14">
        {[
          { to: '/buyer', label: 'Home', icon: Home, end: true },
          { to: '/buyer/products', label: 'Products', icon: Package },
          { to: '/buyer/cart', label: `Cart${cartCount ? ` (${cartCount})` : ''}`, icon: ShoppingCart },
          { to: '/buyer/orders', label: 'Orders', icon: ClipboardList },
          { to: '/buyer/account', label: 'Account', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn('flex flex-col items-center justify-center text-[10px] font-medium gap-0.5', isActive ? 'text-[#15803D]' : 'text-[#64748B]')
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
