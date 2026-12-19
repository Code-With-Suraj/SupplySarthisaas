import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Activity, Building2, CreditCard, LayoutDashboard, LogOut, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Badge } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { cn } from '@/utils/cn';

export function PlatformLayout() {
  const navigate = useNavigate();
  const { session, dataSource, syncStatus, logout } = useAppStore();

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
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
          {[
            { to: '/platform', label: 'SaaS Overview', icon: LayoutDashboard, end: true },
            { to: '/platform/tenants', label: 'Tenants & Trials', icon: Building2 },
            { to: '/platform/plans', label: 'Plans & Pricing', icon: CreditCard },
            { to: '/platform/audit', label: 'Audit Logs', icon: Activity },
          ].map((it) => {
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
                <span>{it.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="p-3 border-t border-emerald-900">
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-red-300 hover:bg-red-950/50"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-[#E2E8F0] px-5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
            <ShieldAlert className="w-4 h-4 text-[#15803D]" />
            Platform Super Admin Console
          </div>
          <div className="flex items-center gap-2.5 text-xs text-[#64748B]">
            <Badge variant={dataSource === 'supabase' ? (syncStatus === 'error' ? 'danger' : 'success') : 'neutral'} className="normal-case">
              {dataSource === 'supabase' ? (syncStatus === 'syncing' ? 'Syncing DB...' : 'Live PostgreSQL') : 'Demo Mode'}
            </Badge>
            <span>{session?.user.full_name}</span>
          </div>
        </header>
        <div className="md:hidden bg-[#052E16] text-white px-3 py-2 flex gap-2 overflow-x-auto text-xs">
          <NavLink to="/platform" end className="px-2.5 py-1 rounded bg-emerald-900/60 whitespace-nowrap">SaaS Overview</NavLink>
          <NavLink to="/platform/tenants" className="px-2.5 py-1 rounded bg-emerald-900/60 whitespace-nowrap">Tenants & Trials</NavLink>
          <NavLink to="/platform/plans" className="px-2.5 py-1 rounded bg-emerald-900/60 whitespace-nowrap">Plans & Pricing</NavLink>
          <NavLink to="/platform/audit" className="px-2.5 py-1 rounded bg-emerald-900/60 whitespace-nowrap">Audit Logs</NavLink>
        </div>
        <main className="flex-1 p-5 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
