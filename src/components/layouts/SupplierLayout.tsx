import { Suspense, useEffect, useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  ClipboardList,
  Clock,
  CreditCard,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Grid,
  Home,
  IndianRupee,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  MapPin,
  Menu,
  MessageSquareWarning,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tags,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { PageSEO } from '@/components/public/PageSEO';
import { Badge } from '@/components/ui/primitives';
import {
  MobileBottomNavigation,
  MobileFloatingAction,
  MobileInstallBanner,
  MobileMoreMenu,
  type MoreMenuGroup,
  type QuickActionItem,
} from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime';
import { getPlanFeatures } from '@/utils/planFeatures';
import { evaluateSubscription } from '@/utils/subscriptionStatus';
import { formatDateIN } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  perm?: string;
  anyPerm?: string[];
  desc?: string;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'OVERVIEW',
    items: [{ to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true, perm: 'view_dashboard', desc: 'Daily overview & KPIs' }],
  },
  {
    label: 'OPERATIONS',
    items: [
      { to: '/app/orders', label: 'Orders', icon: ClipboardList, anyPerm: ['create_orders', 'approve_orders', 'cancel_orders'], desc: 'Customer orders & entry' },
      { to: '/app/demand', label: 'Demand Planning', icon: BarChart3, anyPerm: ['create_orders', 'approve_orders', 'manage_purchases', 'view_reports'], desc: 'Consolidated procurement' },
      { to: '/app/deliveries', label: 'Deliveries', icon: Truck, anyPerm: ['view_assigned_deliveries', 'manage_deliveries', 'manage_dispatch'], desc: 'Dispatch & delivery tracking' },
      { to: '/app/challans', label: 'Delivery Challans', icon: FileCheck, anyPerm: ['view_assigned_deliveries', 'manage_deliveries', 'generate_invoices'], desc: 'Challans & billing status' },
      { to: '/app/delivered-pricing', label: 'Delivered Pricing', icon: Tags, anyPerm: ['manage_pricing', 'generate_invoices'], desc: 'Revise rates before billing' },
    ],
  },
  {
    label: 'PROCUREMENT & STOCK',
    items: [
      { to: '/app/purchases', label: 'Purchases & Vendors', icon: ShoppingBag, perm: 'manage_purchases', desc: 'POs, GRN & vendor ledger' },
      { to: '/app/inventory', label: 'Inventory & Stock', icon: Boxes, anyPerm: ['manage_inventory', 'manage_purchases', 'manage_dispatch'], desc: 'Stock movements & levels' },
    ],
  },
  {
    label: 'MASTERS',
    items: [
      { to: '/app/products', label: 'Products', icon: Package, anyPerm: ['manage_products', 'manage_pricing'], desc: 'Catalogue, units & HSN' },
      { to: '/app/customers', label: 'Customers', icon: Users, anyPerm: ['manage_customers', 'view_ledger'], desc: 'Accounts & credit limits' },
      { to: '/app/sites', label: 'Customer Sites', icon: MapPin, perm: 'manage_customers', desc: 'Delivery locations' },
      { to: '/app/pricing', label: 'Pricing & Discounts', icon: IndianRupee, perm: 'manage_pricing', desc: 'Customer & site-wise rates' },
    ],
  },
  {
    label: 'ACCOUNTING',
    items: [
      { to: '/app/invoices', label: 'Invoices', icon: Receipt, anyPerm: ['generate_invoices', 'view_ledger', 'record_payments'], desc: 'Daily & monthly GST invoices' },
      { to: '/app/payments', label: 'Payments', icon: Wallet, anyPerm: ['record_payments', 'view_ledger'], desc: 'Collections & FIFO allocation' },
      { to: '/app/cheques', label: 'Cheque Tracking', icon: FileCheck, anyPerm: ['record_payments', 'view_ledger'], desc: 'PDC register & bounce reversal' },
      { to: '/app/ledger', label: 'Customer Ledger', icon: FileText, perm: 'view_ledger', desc: 'Running debit/credit history' },
      { to: '/app/outstanding', label: 'Outstanding', icon: CreditCard, anyPerm: ['view_ledger', 'record_payments'], desc: 'Receivables & ageing buckets' },
      { to: '/app/recovery', label: 'Payment Recovery', icon: ShieldCheck, anyPerm: ['view_ledger', 'record_payments'], desc: 'Risk scoring, PTP & order pause' },
      { to: '/app/notes', label: 'Credit / Debit Notes', icon: FileSpreadsheet, anyPerm: ['manage_credit_notes', 'manage_debit_notes', 'view_ledger'], desc: 'GST adjustments & returns' },
    ],
  },
  {
    label: 'CUSTOMER SERVICE',
    items: [
      { to: '/app/complaints', label: 'Complaints', icon: MessageSquareWarning, anyPerm: ['manage_complaints', 'create_orders'], desc: 'Issue tracking & resolution' },
      { to: '/app/notifications', label: 'Notifications', icon: Bell, desc: 'Order & payment alerts' },
    ],
  },
  {
    label: 'ANALYTICS',
    items: [
      { to: '/app/reports', label: 'Reports', icon: BarChart3, perm: 'view_reports', desc: 'Sales, GST & ageing reports' },
      { to: '/app/analytics', label: 'Advanced Analytics', icon: BarChart3, perm: 'view_reports', desc: 'Revenue, DSO & cohort insights' },
      { to: '/app/tally', label: 'Tally XML Export', icon: FileSpreadsheet, perm: 'export_data', desc: 'Export vouchers to Tally' },
    ],
  },
  {
    label: 'ADMINISTRATION',
    items: [
      { to: '/app/staff', label: 'Staff Management', icon: ShieldCheck, perm: 'manage_staff', desc: 'Roles & team access' },
      { to: '/app/audit-logs', label: 'Audit Logs', icon: ShieldCheck, perm: 'view_audit_logs', desc: 'Immutable activity & security trail' },
      { to: '/app/subscription', label: 'Subscription', icon: CreditCard, perm: 'manage_subscription', desc: 'Plan, limits & billing' },
      { to: '/app/settings', label: 'Business Settings', icon: Settings, perm: 'manage_settings', desc: 'Company, GST & bank info' },
      { to: '/app/branding', label: 'Document Branding', icon: Palette, perm: 'manage_settings', desc: 'Logo, sign, colors & PDF preview' },
      { to: '/app/testimonials', label: 'Share Testimonial', icon: Star, perm: 'manage_settings', desc: 'Get featured on landing page' },
      { to: '/support', label: 'Help & Support', icon: LifeBuoy, desc: 'Contact platform support' },
    ],
  },
];

const NAV_GROUPS_STORAGE_KEY = 'ss_supplier_nav_groups_v1';

export function SupplierLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(NAV_GROUPS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed as Record<string, boolean>;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  const activeGroupLabel = useMemo(() => {
    const pathname = location.pathname;
    if (pathname === '/app' || pathname === '/app/') return 'OVERVIEW';
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (item.end) {
          if (pathname === item.to) return group.label;
        } else if (pathname.startsWith(item.to)) {
          return group.label;
        }
      }
    }
    return null;
  }, [location.pathname]);

  const isGroupExpanded = (label: string) => {
    if (label === activeGroupLabel && collapsedGroups[label] === true) {
      return true;
    }
    return !collapsedGroups[label];
  };

  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => {
      const currentlyExpanded = label === activeGroupLabel ? !prev[label] : !prev[label];
      const next = { ...prev, [label]: currentlyExpanded };
      try {
        localStorage.setItem(NAV_GROUPS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const allExpanded = useMemo(
    () => NAV_GROUPS.every((g) => !collapsedGroups[g.label]),
    [collapsedGroups]
  );

  const toggleAllGroups = () => {
    const next: Record<string, boolean> = {};
    if (allExpanded) {
      for (const g of NAV_GROUPS) {
        if (g.label !== activeGroupLabel) {
          next[g.label] = true;
        }
      }
    }
    setCollapsedGroups(next);
    try {
      localStorage.setItem(NAV_GROUPS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const { session, tenants, plans, subscriptions, notifications, dataSource, syncStatus, logout, switchPortal, hasPermission } = useAppStore();
  const activeTenant = tenants.find((t) => t.id === session?.activeTenantId) ?? tenants[0];
  const activeSub = subscriptions.find((s) => s.tenant_id === activeTenant?.id);
  const activePlan = plans.find((p) => p.code === activeSub?.plan_code);
  const planFeatures = getPlanFeatures(activeSub?.plan_code, activePlan, activeSub);
  const subEval = evaluateSubscription(activeSub, 7);
  const isSubscriptionRoute = location.pathname.startsWith('/app/subscription');
  const isPortalLocked = subEval.isBlocked && !isSubscriptionRoute;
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

  const isNavItemVisible = (item: NavItem) => {
    if (item.perm && !hasPermission(item.perm)) return false;
    if (item.anyPerm && !item.anyPerm.some((p) => hasPermission(p))) return false;
    if (item.to === '/app/purchases' && !planFeatures.procurementStock) return false;
    if (item.to === '/app/inventory' && (!planFeatures.procurementStock || !planFeatures.inventoryControl)) return false;
    if (item.to === '/app/tally' && !planFeatures.tallyExport) return false;
    if (item.to === '/app/analytics' && !planFeatures.advancedAnalytics) return false;
    if (item.to === '/app/audit-logs' && !planFeatures.auditLogs) return false;
    return true;
  };

  const moreMenuGroups = useMemo<MoreMenuGroup[]>(() => {
    return NAV_GROUPS.map((group) => ({
      label: group.label,
      items: group.items
        .filter((it) => isNavItemVisible(it))
        .map((it) => ({
          to: it.to,
          label: it.label,
          description: it.desc,
          icon: it.icon,
        })),
    })).filter((g) => g.items.length > 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPermission, planFeatures.procurementStock, planFeatures.inventoryControl, planFeatures.tallyExport, planFeatures.advancedAnalytics, planFeatures.auditLogs]);

  const quickActions = useMemo<QuickActionItem[]>(() => {
    const actions: QuickActionItem[] = [];
    if (hasPermission('create_orders')) {
      actions.push({ label: 'New Order', description: 'Create customer order', icon: ClipboardList, to: '/app/orders?new=1' });
    }
    if (hasPermission('manage_deliveries') || hasPermission('manage_dispatch') || hasPermission('view_assigned_deliveries')) {
      actions.push({ label: 'Deliveries', description: 'Dispatch, returns & POD', icon: Truck, to: '/app/deliveries' });
    }
    if (hasPermission('manage_inventory') || hasPermission('manage_dispatch')) {
      actions.push({ label: 'Inventory', description: 'Warehouse stock & moves', icon: Boxes, to: '/app/inventory' });
    }
    if (hasPermission('record_payments')) {
      actions.push({ label: 'Receive Payment', description: 'Record collection', icon: Wallet, to: '/app/payments' });
    }
    if (hasPermission('generate_invoices')) {
      actions.push({ label: 'New Invoice', description: 'Daily / monthly GST', icon: Receipt, to: '/app/invoices' });
    }
    if (planFeatures.procurementStock && hasPermission('manage_purchases')) {
      actions.push({ label: 'Purchases', description: 'POs & vendor bills', icon: ShoppingBag, to: '/app/purchases' });
    }
    if (hasPermission('manage_customers')) {
      actions.push({ label: 'Add Customer', description: 'Manage buyer accounts', icon: Users, to: '/app/customers' });
    }
    if (hasPermission('manage_products')) {
      actions.push({ label: 'Add Product', description: 'Catalogue & pricing', icon: Package, to: '/app/products' });
    }
    if (hasPermission('create_orders') || hasPermission('approve_orders') || hasPermission('manage_purchases') || hasPermission('view_reports')) {
      actions.push({ label: 'Demand Sheet', description: 'Procurement totals', icon: BarChart3, to: '/app/demand' });
    }
    return actions;
  }, [hasPermission, planFeatures.procurementStock]);

  const mobileBottomItems = useMemo(() => {
    const candidates = [
      { to: '/app', label: 'Home', icon: Home, end: true, allowed: hasPermission('view_dashboard') },
      { to: '/app/orders', label: 'Orders', icon: ClipboardList, allowed: hasPermission('create_orders') || hasPermission('approve_orders') || hasPermission('cancel_orders') },
      { to: '/app/deliveries', label: 'Deliveries', icon: Truck, allowed: hasPermission('view_assigned_deliveries') || hasPermission('manage_deliveries') || hasPermission('manage_dispatch') },
      { to: '/app/inventory', label: 'Stock', icon: Boxes, allowed: (hasPermission('manage_inventory') || hasPermission('manage_dispatch')) && planFeatures.procurementStock && planFeatures.inventoryControl },
      { to: '/app/invoices', label: 'Invoices', icon: Receipt, allowed: hasPermission('generate_invoices') || hasPermission('record_payments') || hasPermission('view_ledger') },
      { to: '/app/payments', label: 'Payments', icon: Wallet, allowed: hasPermission('record_payments') || hasPermission('view_ledger') },
      { to: '/app/reports', label: 'Reports', icon: BarChart3, allowed: hasPermission('view_reports') },
    ];
    return [
      ...candidates.filter((c) => c.allowed).slice(0, 4).map(({ allowed: _a, ...item }) => item),
      { label: 'More', icon: Grid, onClick: () => setMoreOpen(true), active: moreOpen },
    ];
  }, [hasPermission, moreOpen, planFeatures.inventoryControl, planFeatures.procurementStock]);

  const currentNavItem = useMemo(() => {
    const pathname = location.pathname;
    if (pathname === '/app' || pathname === '/app/') {
      return NAV_GROUPS[0].items[0];
    }
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (!item.end && item.to.startsWith('/app/') && pathname.startsWith(item.to)) {
          return item;
        }
      }
    }
    return null;
  }, [location.pathname]);

  const firstAllowedRoute = useMemo(() => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (item.to.startsWith('/app') && isNavItemVisible(item)) {
          return item.to;
        }
      }
    }
    return '/app/notifications';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPermission, planFeatures.procurementStock, planFeatures.inventoryControl, planFeatures.tallyExport, planFeatures.advancedAnalytics, planFeatures.auditLogs]);

  const isRouteAllowed = useMemo(() => {
    if (!currentNavItem) return true;
    if (currentNavItem.perm && !hasPermission(currentNavItem.perm)) return false;
    if (currentNavItem.anyPerm && !currentNavItem.anyPerm.some((p) => hasPermission(p))) return false;
    return true;
  }, [currentNavItem, hasPermission]);

  useEffect(() => {
    if ((location.pathname === '/app' || location.pathname === '/app/') && !hasPermission('view_dashboard') && firstAllowedRoute !== '/app') {
      navigate(firstAllowedRoute, { replace: true });
    }
  }, [firstAllowedRoute, hasPermission, location.pathname, navigate]);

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
        <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="lg:hidden p-1.5 text-[#64748B]">
          <X className="w-5 h-5" />
        </button>
      </div>

      {!collapsed && (
        <div className="px-3 py-2 border-b border-[#F1F5F9] flex items-center justify-between bg-[#F8FAFC]/60">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            Navigation
          </span>
          <button
            type="button"
            onClick={toggleAllGroups}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium text-[#475569] hover:text-[#15803D] hover:bg-emerald-50 transition-colors"
            title={allExpanded ? 'Collapse all menu groups' : 'Expand all menu groups'}
          >
            {allExpanded ? (
              <>
                <ChevronsDownUp className="w-3 h-3" /> Collapse all
              </>
            ) : (
              <>
                <ChevronsUpDown className="w-3 h-3" /> Expand all
              </>
            )}
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-2">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((it) => isNavItemVisible(it));
          if (!visibleItems.length) return null;
          const expanded = collapsed || isGroupExpanded(group.label);
          const hasActiveItem = group.label === activeGroupLabel;
          return (
            <div key={group.label} className={cn(!collapsed && 'border-b border-[#F1F5F9] last:border-b-0 pb-2 last:pb-0')}>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  aria-expanded={expanded}
                  className={cn(
                    'w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[10px] font-semibold tracking-wider transition-colors',
                    hasActiveItem
                      ? 'text-[#15803D] hover:bg-emerald-50/70'
                      : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                  )}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="truncate">{group.label}</span>
                    {!expanded && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-[#F1F5F9] text-[#64748B]">
                        {visibleItems.length}
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 shrink-0 transition-transform duration-200',
                      expanded ? 'rotate-0' : '-rotate-90'
                    )}
                  />
                </button>
              )}
              {expanded && (
                <div className={cn('space-y-0.5', !collapsed && 'mt-1')}>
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
                        {!collapsed && item.to === '/app/cheques' && !planFeatures.chequeTracking && (
                          <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-[#15803D] border border-emerald-200">
                            GROWTH
                          </span>
                        )}
                        {!collapsed && item.to === '/app/branding' && !planFeatures.customBranding && (
                          <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-[#15803D] border border-emerald-200">
                            GROWTH
                          </span>
                        )}
                        {!collapsed && item.to === '/app/recovery' && !planFeatures.smartRecovery && (
                          <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-[#15803D] border border-emerald-200">
                            GROWTH
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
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

  // Show FAB on primary supplier screens where quick creation helps
  const hideFab = ['/app/orders', '/app/settings', '/app/subscription', '/app/staff', '/app/tally', '/app/notifications'].some((p) =>
    location.pathname.startsWith(p)
  );

  const currentNavLabel = useMemo(() => {
    const allItems = NAV_GROUPS.flatMap((g) => g.items);
    const exact = allItems.find((i) => i.to === location.pathname);
    if (exact) return exact.label;
    const prefix = allItems.find((i) => i.to !== '/app' && location.pathname.startsWith(i.to));
    return prefix?.label ?? 'Dashboard';
  }, [location.pathname]);

  const tenantName = useAppStore((s) => {
    const tid = s.session?.activeTenantId;
    return s.tenants.find((t) => t.id === tid)?.name ?? '';
  });

  const browserTitle = tenantName
    ? `${currentNavLabel} | ${tenantName} | SupplySarthi`
    : `${currentNavLabel} | SupplySarthi`;

  return (
    <div className="min-h-dvh flex bg-[#F8FAFC]">
      <PageSEO
        title={browserTitle}
        description="SupplySarthi Supplier Portal"
        path={location.pathname}
        noindex
      />
      {/* Desktop Sidebar */}
      <aside className={cn('hidden lg:block shrink-0 transition-all duration-200', collapsed ? 'w-16' : 'w-60')}>
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer (kept for accessibility and full-tree navigation) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <div className="flex-1 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] pt-safe">
          <div className="h-14 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="lg:hidden touch-target -ml-1 inline-flex items-center justify-center rounded-xl text-[#334155] hover:bg-[#F1F5F9]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link to="/app" className="sm:hidden shrink-0">
                <BrandLogo size={26} showText={false} />
              </Link>
              <div className="sm:hidden min-w-0">
                <p className="text-xs font-bold text-[#0F172A] truncate leading-tight">{activeTenant?.name}</p>
                <p className="text-[10px] text-[#64748B] capitalize truncate leading-tight">{crumb.replace('-', ' ')}</p>
              </div>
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

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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

              {hasPermission('create_orders') && (
                <Link
                  to="/app/orders?new=1"
                  className="hidden sm:inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#15803D] text-white text-xs font-medium hover:bg-[#14532D]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Order
                </Link>
              )}

              {activeSub && hasPermission('manage_subscription') && (
                <Link to="/app/subscription" className="hidden xl:inline-flex">
                  <Badge
                    variant={
                      subEval.isBlocked
                        ? 'danger'
                        : subEval.isExpiringSoon
                        ? 'warning'
                        : activeSub.status === 'active'
                        ? 'success'
                        : 'info'
                    }
                  >
                    {subEval.isBlocked
                      ? `${activeSub.plan_code} (${subEval.state})`
                      : subEval.isExpiringSoon && subEval.daysRemaining !== null
                      ? `${activeSub.plan_code} · ${subEval.daysRemaining <= 0 ? 'Expires Today' : `${subEval.daysRemaining}d left`}`
                      : `${activeSub.plan_code} (${activeSub.status})`}
                  </Badge>
                </Link>
              )}

              {dataSource === 'supabase' && syncStatus === 'error' && (
                <Badge variant="danger" className="hidden lg:inline-flex normal-case">
                  DB Sync Error
                </Badge>
              )}
              {dataSource !== 'supabase' && (
                <Badge variant="neutral" className="hidden lg:inline-flex normal-case">
                  Demo Mode
                </Badge>
              )}

              <Link
                to="/app/notifications"
                aria-label="Notifications"
                className="relative touch-target sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center p-1.5 rounded-xl hover:bg-[#F1F5F9] text-[#475569]"
              >
                <Bell className="w-5 h-5 sm:w-4 sm:h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 sm:-top-0.5 sm:-right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              <div className="flex items-center gap-2 sm:pl-2 sm:border-l sm:border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setMoreOpen(true)}
                  aria-label="Open profile and modules"
                  className="w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-[#15803D] text-white text-xs font-semibold flex items-center justify-center"
                >
                  {session?.user.full_name.charAt(0) ?? 'U'}
                </button>
                <div className="hidden md:block text-left leading-tight">
                  <p className="text-xs font-semibold text-[#0F172A] max-w-[110px] truncate">{session?.user.full_name}</p>
                  <p className="text-[10px] text-[#64748B]">{session?.account.roleLabel}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-4 lg:p-6 pb-mobile-nav lg:pb-6 max-w-[1600px] w-full mx-auto">
          <div className="lg:hidden">
            <MobileInstallBanner />
          </div>

          {subEval.isExpiringSoon && !subEval.isBlocked && (
            <div
              className={cn(
                'mb-4 rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm',
                subEval.daysRemaining !== null && subEval.daysRemaining <= 2
                  ? 'border-red-200 bg-gradient-to-r from-red-50 via-white to-amber-50'
                  : 'border-amber-200 bg-gradient-to-r from-amber-50 via-white to-emerald-50/40'
              )}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={cn(
                    'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                    subEval.daysRemaining !== null && subEval.daysRemaining <= 2
                      ? 'bg-red-100 text-[#DC2626]'
                      : 'bg-amber-100 text-[#D97706]'
                  )}
                >
                  {subEval.daysRemaining !== null && subEval.daysRemaining <= 2 ? (
                    <AlertTriangle className="w-4.5 h-4.5" />
                  ) : (
                    <Clock className="w-4.5 h-4.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#0F172A]">{subEval.headline}</p>
                    {subEval.expiryDate && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-amber-200 text-[#92400E]">
                        Ends {formatDateIN(subEval.expiryDate.slice(0, 10))}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5">{subEval.description}</p>
                </div>
              </div>
              <Link
                to="/app/subscription"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#15803D] text-white text-xs font-semibold hover:bg-[#14532D] transition-colors shrink-0"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Renew / Upgrade Plan
              </Link>
            </div>
          )}

          {isPortalLocked ? (
            <div className="min-h-[60vh] flex items-center justify-center py-8 px-4">
              <div className="max-w-lg w-full bg-white rounded-2xl border border-[#E2E8F0] shadow-lg overflow-hidden">
                <div className="h-2 bg-gradient-to-r from-[#DC2626] via-[#D97706] to-[#15803D]" />
                <div className="p-6 sm:p-8 text-center space-y-5">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-[#DC2626]">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <Badge variant="danger" className="uppercase tracking-wider">
                      {subEval.state === 'suspended' ? 'Subscription Suspended' : 'Subscription Expired'}
                    </Badge>
                    <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
                      {subEval.headline}
                    </h1>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {subEval.description}
                    </p>
                  </div>
                  {subEval.expiryDate && (
                    <div className="inline-flex items-center gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#475569]">
                      <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                      <span>
                        Last active date:{' '}
                        <strong className="text-[#0F172A]">
                          {formatDateIN(subEval.expiryDate.slice(0, 10))}
                        </strong>
                      </span>
                    </div>
                  )}
                  <div className="rounded-xl bg-[#F0FDF4] border border-[#DCFCE7] p-3.5 text-left text-xs text-[#14532D] space-y-1">
                    <p className="font-semibold">What happens when you subscribe?</p>
                    <p className="text-[#166534]">
                      Instant reactivation of orders, deliveries, GST billing, reports, and your customer ordering portal with all existing data intact.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                    <Link
                      to="/app/subscription"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-6 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#14532D] transition-colors"
                    >
                      <CreditCard className="w-4 h-4" />
                      Subscribe / Renew Now
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-lg border border-[#E2E8F0] bg-white text-sm font-medium text-[#475569] hover:bg-[#F8FAFC]"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                  <p className="text-[11px] text-[#64748B]">
                    Need assistance?{' '}
                    <Link to="/support" className="text-[#15803D] font-semibold hover:underline">
                      Contact Support
                    </Link>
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
              {isRouteAllowed ? (
                <Outlet />
              ) : (
                <div className="max-w-md mx-auto my-16 rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <h2 className="text-base font-bold text-[#0F172A]">Access Restricted</h2>
                  <p className="text-xs text-[#64748B]">
                    Your current role does not have permission to open <strong>{currentNavItem?.label ?? 'this page'}</strong>.
                  </p>
                  <Link
                    to={firstAllowedRoute}
                    className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
                  >
                    Go to My Workspace
                  </Link>
                </div>
              )}
            </Suspense>
          )}
        </main>
      </div>

      {/* Contextual Mobile Floating Action Button */}
      {!hideFab && !isPortalLocked && quickActions.length > 0 && (
        <div className="lg:hidden">
          <MobileFloatingAction
            actions={quickActions}
            label="Quick create"
            directAction={
              location.pathname === '/app/orders' && hasPermission('create_orders')
                ? () => navigate('/app/orders?new=1')
                : undefined
            }
          />
        </div>
      )}

      {/* Dedicated Mobile Bottom Navigation */}
      <div className="lg:hidden">
        <MobileBottomNavigation items={mobileBottomItems} />
      </div>

      {/* Searchable Grouped More Modules Sheet */}
      <MobileMoreMenu
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        groups={moreMenuGroups}
        userName={session?.user.full_name}
        roleLabel={session?.account.roleLabel}
        businessName={activeTenant?.name}
        onLogout={handleLogout}
      />
    </div>
  );
}
