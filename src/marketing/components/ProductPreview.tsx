import {
  FileSpreadsheet,
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { formatINR } from '@/utils/formatters';
import { DEMO_BUSINESS, HERO_PREVIEW_KPIS, HERO_PREVIEW_ROWS } from '../data/demoData';

const STATUS_STYLE: Record<'Delivered' | 'Pending' | 'Dispatched', string> = {
  Delivered: 'bg-[#DCFCE7] text-[#14532D] border-[#BBF7D0]',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Dispatched: 'bg-sky-50 text-sky-800 border-sky-200',
};

export function ProductPreview() {
  return (
    <div
      id="hero-visual-preview"
      className="overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-[0_20px_50px_-20px_rgba(15,23,42,0.18)]"
      aria-label="Illustrative SupplySarthi dashboard preview"
    >
      {/* Top App Chrome */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" aria-hidden="true" />
          <span className="ml-2 text-xs font-medium text-[#475569]">
            {DEMO_BUSINESS.name} &middot; {DEMO_BUSINESS.location}
          </span>
        </div>
        <span className="rounded-full border border-[#DCFCE7] bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-semibold text-[#15803D]">
          Demo Data
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Compact Sidebar (desktop) */}
        <aside className="hidden md:flex md:col-span-3 flex-col gap-1 border-r border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
          {[
            { label: 'Dashboard', icon: LayoutDashboard, active: true },
            { label: 'Orders', icon: ShoppingCart, active: false },
            { label: 'Deliveries', icon: Truck, active: false },
            { label: 'Customers', icon: Users, active: false },
            { label: 'GST Billing', icon: FileSpreadsheet, active: false },
            { label: 'Outstanding', icon: Wallet, active: false },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium ${
                  item.active
                    ? 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]'
                    : 'text-[#475569]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </div>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="md:col-span-9 p-4 space-y-4">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {HERO_PREVIEW_KPIS.map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-[#E2E8F0] bg-white p-3"
              >
                <p className="text-[11px] font-medium text-[#64748B]">{kpi.label}</p>
                <p className="mt-1 text-base sm:text-lg font-bold tracking-tight text-[#0F172A] tabular-nums">
                  {kpi.value}
                </p>
                <p
                  className={`mt-0.5 text-[11px] font-medium ${
                    kpi.tone === 'success'
                      ? 'text-[#15803D]'
                      : kpi.tone === 'warning'
                      ? 'text-[#D97706]'
                      : 'text-[#64748B]'
                  }`}
                >
                  {kpi.sub}
                </p>
              </div>
            ))}
          </div>

          {/* Recent Transactions Table */}
          <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
              <p className="text-xs font-semibold text-[#0F172A]">Recent Supply Activity</p>
              <span className="text-[11px] font-medium text-[#64748B]">INR (₹)</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2 font-medium">Customer</th>
                    <th className="hidden sm:table-cell px-3 py-2 font-medium">Challan</th>
                    <th className="px-3 py-2 font-medium text-right">Amount</th>
                    <th className="px-3 py-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {HERO_PREVIEW_ROWS.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-[#0F172A]">{row.customer}</p>
                        <p className="text-[10px] text-[#64748B]">{row.site}</p>
                      </td>
                      <td className="hidden sm:table-cell px-3 py-2.5 font-mono text-[11px] text-[#475569]">
                        {row.challan}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium text-[#0F172A] tabular-nums">
                        {formatINR(row.amount)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[row.status]}`}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-[11px] text-[#64748B] text-right">
            Fictional demonstration data for illustration only.
          </p>
        </div>
      </div>
    </div>
  );
}

