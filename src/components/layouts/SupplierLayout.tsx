import { useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  FileCheck,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareWarning,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tags,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Badge } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { getPlanFeatures } from '@/utils/planFeatures';
import { cn } from '@/utils/cn';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  perm?: string;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'OVERVIEW',
    items: [{ to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'OPERATIONS',
    items: [
      { to: '/app/orders', label: 'Orders', icon: ClipboardList },
      { to: '/app/demand', label: 'Demand Planning', icon: BarChart3 },
      { to: '/app/deliveries', label: 'Deliveries', icon: Truck },
      { to: '/app/challans', label: 'Delivery Challans', icon: FileCheck },
      { to: '/app/delivered-pricing', label: 'Delivered Pricing', icon: Tags },
    ],
  },
  {
    label: 'PROCUREMENT & STOCK',
    items: [
      { to: '/app/purchases', label: 'Purchases & Vendors', icon: ShoppingBag },
      { to: '/app/inventory', label: 'Inventory & Stock', icon: Boxes },
    ],
  },
  {
    label: 'MASTERS',
    items: [
      { to: '/app/products', label: 'Products', icon: Package },
      { to: '/app/customers', label: 'Customers', icon: Users },
      { to: '/app/sites', label: 'Customer Sites', icon: MapPin },
      { to: '/app/pricing', label: 'Pricing & Discounts', icon: IndianRupee },
    ],
  },
  {
    label: 'ACCOUNTING',
    items: [
      { to: '/app/invoices', label: 'Invoices', icon: Receipt },
      { to: '/app/payments', label: 'Payments', icon: Wallet },
      { to: '/app/ledger', label: 'Customer Ledger', icon: FileText },
      { to: '/app/outstanding', label: 'Outstanding', icon: CreditCard },
      { to: '/app/notes', label: 'Credit / Debit Notes', icon: FileSpreadsheet },
    ],
  },
  {
    label: 'CUSTOMER SERVICE',
    items: [
      { to: '/app/complaints', label: 'Complaints', icon: MessageSquareWarning },
      { to: '/app/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    label: 'ANALYTICS',
    items: [
      { to: '/app/reports', label: 'Reports', icon: BarChart3 },
      { to: '/app/tally', label: 'Tally XML Export', icon: FileSpreadsheet },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { to: '/app/staff', label: 'Staff Management', icon: ShieldCheck, perm: 'manage_staff' },
      { to: '/app/subscription', label: 'Subscription', icon: CreditCard, perm: 'manage_subscription' },
      { to: '/app/settings', label: 'Business Settings', icon: Settings, perm: 'manage_settings' },
    ],
  },
];

export function SupplierLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const { session, tenants, subscriptions, notifications, dataSource, syncStatus, logout, switchPortal, hasPermission } = useAppStore();
  const activeTenant = tenants.find((t) => t.id === session?.activeTenantId) ?? tenants[0];
  const activeSub = subscriptions.find((s) => s.tenant_id === activeTenant?.id);
  const planFeatures = getPlanFeatures(activeSub?.plan_code);
  const unreadCount = notifications.filter((n) => n.tenant_id === activeTenant?.id && !n.is_read).length;

  useSupabaseRealtime({
    mode: 'supplier',
    tenantId: activeTenant?.id ?? null,
  });

  const userTenants = tenants.filter((t) =>
    session?.account.tenantMemberships?.some((m) => m.tenant_id === t.id)
  );

  const crumb = location.pathname.replace('/app', '').split('/').filter(Boolean)[0] || 'Dashboard';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#E2E8F0]">
        <Link to="/app" className="flex items-center">
          <BrandLogo size={30} showText={!collapsed} />
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:inline-flex p-1.5 rounded-md text-[#64748B] hover:bg-[#F1F5F9]"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
        <button onClick={() => setMobileOpen(false)} className="lg:hidden p-1 text-[#64748B]">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((it) => !it.perm || hasPermission(it.perm));
          if (!visibleItems.length) return null;
          return (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-[#94A3B8]">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors',
                          isActive
                            ? 'bg-emerald-50 text-[#15803D]'
                            : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                        )
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                      {!collapsed && item.to === '/app/inventory' && !planFeatures.inventoryControl && (
                        <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-[#D97706] border border-amber-200">
                          PRO
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#DC2626] hover:bg-red-50 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className={cn('hidden lg:block shrink-0 transition-all duration-200', collapsed ? 'w-16' : 'w-60')}>
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <div className="flex-1 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E2E8F0] px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="lg:hidden p-1.5 rounded-md border border-[#E2E8F0]">
              <Menu className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#64748B]">
              <Building2 className="w-3.5 h-3.5 text-[#15803D]" />
              {userTenants.length > 1 ? (
                <select
                  aria-label="Business Switcher"
                  value={activeTenant?.id}
                  onChange={(e) => switchPortal('supplier', e.target.value)}
                  className="font-semibold text-[#0F172A] bg-transparent border border-[#E2E8F0] rounded-md px-2 py-1 text-xs"
                >
                  {userTenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-semibold text-[#0F172A]">{activeTenant?.name}</span>
              )}
              <span>/</span>
              <span className="capitalize font-medium text-[#0F172A]">{crumb.replace('-', ' ')}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center relative">
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5" />
              <input
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && globalQuery.trim()) {
                    navigate(`/app/orders?q=${encodeURIComponent(globalQuery.trim())}`);
                  }
                }}
                placeholder="Search orders, customers..."
                className="h-8 pl-8 pr-3 w-52 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#15803D]"
              />
            </div>

            <Link
              to="/app/orders?new=1"
              className="hidden sm:inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#14532D]"
            >
              <Plus className="w-3.5 h-3.5" />
              New Order
            </Link>

            {activeSub && (
              <Link to="/app/subscription" className="hidden xl:inline-flex">
                <Badge variant={activeSub.status === 'active' ? 'success' : activeSub.status === 'trial' ? 'info' : 'danger'}>
                  {activeSub.plan_code} ({activeSub.status})
                </Badge>
              </Link>
            )}

            <Badge
              variant={dataSource === 'supabase' ? (syncStatus === 'error' ? 'danger' : 'success') : 'neutral'}
              className="hidden lg:inline-flex normal-case"
            >
              {dataSource === 'supabase'
                ? syncStatus === 'syncing'
                  ? 'Syncing DB...'
                  : syncStatus === 'error'
                  ? 'DB Sync Error'
                  : 'Live PostgreSQL'
                : 'Demo Mode'}
            </Badge>

            <Link to="/app/notifications" className="relative p-1.5 rounded-lg hover:bg-[#F1F5F9] text-[#475569]">
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#DC2626] text-white text-[10px] flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="flex items-center gap-2 pl-2 border-l border-[#E2E8F0]">
              <div className="w-7 h-7 rounded-full bg-[#15803D] text-white text-xs font-semibold flex items-center justify-center">
                {session?.user.full_name.charAt(0) ?? 'U'}
              </div>
              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-semibold text-[#0F172A] max-w-[110px] truncate">{session?.user.full_name}</p>
                <p className="text-[10px] text-[#64748B]">{session?.account.roleLabel}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
