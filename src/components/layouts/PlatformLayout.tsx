import { Suspense } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Building2, CreditCard, Globe, LayoutDashboard, LogOut, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { PageSEO } from '@/components/public/PageSEO';
import { Badge } from '@/components/ui/primitives';
import { MobileBottomNavigation } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { cn } from '@/utils/cn';

const PLATFORM_NAV = [
  { to: '/platform', label: 'Overview', fullLabel: 'SaaS Overview', icon: LayoutDashboard, end: true },
  { to: '/platform/tenants', label: 'Tenants', fullLabel: 'Tenants & Trials', icon: Building2 },
  { to: '/platform/plans', label: 'Plans', fullLabel: 'Plans & Pricing', icon: CreditCard },
  { to: '/platform/seo', label: 'SEO', fullLabel: 'SEO & GEO Center', icon: Globe },
  { to: '/platform/audit', label: 'Audit', fullLabel: 'Audit Logs', icon: Activity },
];

export function PlatformLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, dataSource, syncStatus, logout } = useAppStore();
  const currentNav = PLATFORM_NAV.find((i) =>
    i.end ? location.pathname === i.to : location.pathname.startsWith(i.to)
  );
  const pageTitle = `${currentNav?.fullLabel ?? 'Super Admin'} | SupplySarthi`;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-dvh flex bg-[#F8FAFC]">
      <PageSEO
        title={pageTitle}
        description="SupplySarthi Platform Super Admin Console"
        path={location.pathname}
        noindex
      />
      <aside className="hidden md:flex w-60 flex-col bg-[#052E16] text-white shrink-0">
        <div className="h-14 px-4 flex items-center border-b border-emerald-900">
          <Link to="/platform">
            <BrandLogo size={28} dark />
          </Link>
        </div>
        <div className="px-4 py-2 text-[10px] font-semibold tracking-wider text-emerald-400 uppercase">
          Suraj Automation • Super Admin
        </div>
        <nav className="flex-1 px-3 py-2 space-y-1">
          {PLATFORM_NAV.map((it) => {
            const Icon = it.icon;
            return (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors',
                    isActive ? 'bg-[#15803D] text-white' : 'text-emerald-100/80 hover:bg-emerald-900/60'
                  )
                }
              >
                <Icon className="w-4 h-4" />
                <span>{it.fullLabel}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="p-3 border-t border-emerald-900">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-red-300 hover:bg-red-950/50"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] pt-safe">
          <div className="h-14 px-4 sm:px-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] min-w-0">
              <ShieldAlert className="w-4 h-4 text-[#15803D] shrink-0" />
              <span className="truncate">Platform Super Admin Console</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#64748B] shrink-0">
              {dataSource === 'supabase' && syncStatus === 'error' && (
                <Badge variant="danger" className="hidden sm:inline-flex normal-case">
                  Sync Error
                </Badge>
              )}
              {dataSource !== 'supabase' && (
                <Badge variant="neutral" className="hidden sm:inline-flex normal-case">
                  Demo Mode
                </Badge>
              )}
              <span className="hidden sm:inline">{session?.user.full_name}</span>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign Out"
                className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#DC2626] hover:bg-red-50"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-5 pb-mobile-nav md:pb-6 max-w-7xl w-full mx-auto">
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
        </main>
      </div>

      <div className="md:hidden">
        <MobileBottomNavigation
          items={PLATFORM_NAV.map((it) => ({
            to: it.to,
            label: it.label,
            icon: it.icon,
            end: it.end,
          }))}
        />
      </div>
    </div>
  );
}
