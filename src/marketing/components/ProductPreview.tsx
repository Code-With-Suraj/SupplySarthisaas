import { CheckCircle2, FileText, PackageCheck, ShoppingBag, TrendingUp } from 'lucide-react';

const RECENT_ORDERS = [
  { customer: 'ABC Catering (Noida)', item: 'Milk 50 Ltr · Paneer 10 kg', amount: '₹5,800', status: 'Delivered' },
  { customer: 'Shree Sai Hotel', item: 'Tomato 25 kg · Onion 40 kg', amount: '₹3,420', status: 'Dispatched' },
  { customer: 'FreshMart Kitchen', item: 'Curd 20 kg · Butter 5 kg', amount: '₹4,150', status: 'Approved' },
  { customer: 'Metro Canteen (Site B)', item: 'Mixed Produce · 65 kg', amount: '₹6,280', status: 'Pending' },
];

const TREND_POINTS = [32, 48, 44, 62, 58, 76, 84, 79, 92, 88, 96, 100];

export function ProductPreview() {
  return (
    <div className="relative mx-auto w-full pt-2 pb-6 sm:pb-4">
      {/* Subtle Mint Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(5,150,105,0.14),transparent_70%)]"
      />

      {/* Browser Frame */}
      <div className="relative rounded-[20px] border border-[#CBD5E1]/90 bg-white shadow-[0_24px_60px_-20px_rgba(5,46,37,0.22)] overflow-hidden animate-hero-rise-delay-1">
        {/* Browser Top Chrome */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FCA5A5]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FCD34D]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#86EFAC]" />
          </div>
          <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-0.5 text-[11px] font-mono text-[#64748B]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
            app.supplysarthi.in/dashboard
          </div>
          <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#92400E]">
            Demo Data
          </span>
        </div>

        {/* App Dashboard Content */}
        <div className="p-4 sm:p-5 space-y-4 bg-[#F8FAFC]/60">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-[#64748B]">Monday Morning Overview</p>
              <p className="font-display text-sm sm:text-base font-bold text-[#0F172A]">
                Bharat Fresh Distributors
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-2.5 py-1 text-[10px] font-semibold text-[#047857]">
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
              FY 2026-27 · IST
            </span>
          </div>

          {/* 6 KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <p className="text-[10px] font-medium text-[#64748B]">Today&apos;s Orders</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#0F172A] tabular-nums">48</p>
              <p className="text-[10px] font-semibold text-[#059669]">+6 since 7 AM</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <p className="text-[10px] font-medium text-[#64748B]">Completed Deliveries</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#047857] tabular-nums">42</p>
              <p className="text-[10px] text-[#64748B]">POD verified</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <p className="text-[10px] font-medium text-[#64748B]">Pending Deliveries</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#D97706] tabular-nums">6</p>
              <p className="text-[10px] text-[#64748B]">On route</p>
            </div>
            <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5]/60 p-3">
              <p className="text-[10px] font-medium text-[#065F46]">Monthly Sales</p>
              <p className="mt-0.5 font-display text-base sm:text-lg font-bold text-[#052E25] tabular-nums">₹8,45,600</p>
              <p className="text-[10px] font-semibold text-[#047857]">December</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <p className="text-[10px] font-medium text-[#64748B]">Unbilled Challans</p>
              <p className="mt-0.5 font-display text-lg font-bold text-[#0F172A] tabular-nums">31</p>
              <p className="text-[10px] font-semibold text-[#059669]">Ready to bill</p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <p className="text-[10px] font-medium text-[#64748B]">Outstanding</p>
              <p className="mt-0.5 font-display text-base sm:text-lg font-bold text-[#DC2626] tabular-nums">₹1,24,500</p>
              <p className="text-[10px] text-[#64748B]">4 overdue bills</p>
            </div>
          </div>

          {/* Lower Split: Sales Trend + Recent Orders */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Sales Trend Mini Bar Chart */}
            <div className="sm:col-span-5 rounded-xl border border-[#E2E8F0] bg-white p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-[#0F172A]">Sales Trend</p>
                <span className="text-[10px] font-semibold text-[#059669]">12 Days</span>
              </div>
              <div className="mt-3 flex items-end gap-1 h-[84px]" aria-hidden="true">
                {TREND_POINTS.map((h, i) => (
                  <div
                    key={i}
                    style={{ height: `${h}%` }}
                    className={`flex-1 rounded-t-sm transition-all ${
                      i >= 9 ? 'bg-[#059669]' : 'bg-[#BBF7D0]'
                    }`}
                  />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[9px] text-[#94A3B8] font-mono">
                <span>01 Dec</span>
                <span>06 Dec</span>
                <span>12 Dec</span>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="sm:col-span-7 rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#F1F5F9] px-3 py-2">
                <p className="text-[11px] font-bold text-[#0F172A]">Recent Orders</p>
                <span className="text-[10px] font-medium text-[#64748B]">Customer Activity</span>
              </div>
              <ul className="divide-y divide-[#F1F5F9]">
                {RECENT_ORDERS.map((row) => (
                  <li key={row.customer} className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0F172A]">{row.customer}</p>
                      <p className="truncate text-[10px] text-[#64748B]">{row.item}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono font-semibold text-[#0F172A] tabular-nums">{row.amount}</p>
                      <span
                        className={`inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                          row.status === 'Delivered'
                            ? 'bg-[#ECFDF5] text-[#047857]'
                            : row.status === 'Dispatched'
                            ? 'bg-blue-50 text-blue-700'
                            : row.status === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Notification Cards (desktop positions cleanly outside dashboard content; stacked neatly on mobile) */}
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:block">
        {/* Card 1: New Order Received */}
        <div className="lg:absolute lg:-top-5 lg:-left-6 lg:w-[215px] rounded-2xl border border-[#E2E8F0] bg-white/95 backdrop-blur-md p-3 shadow-lg animate-notif-1">
          <div className="flex items-start gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#059669]">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#047857]">New Order Received</p>
              <p className="truncate text-xs font-bold text-[#0F172A]">ABC Catering</p>
              <p className="text-[11px] text-[#64748B]">Milk — 50 Ltr</p>
            </div>
          </div>
        </div>

        {/* Card 2: Delivery Completed */}
        <div className="lg:absolute lg:top-1/2 lg:-right-6 lg:-translate-y-1/2 lg:w-[210px] rounded-2xl border border-[#E2E8F0] bg-white/95 backdrop-blur-md p-3 shadow-lg animate-notif-2">
          <div className="flex items-start gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#059669]">
              <PackageCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#047857]">Delivery Completed</p>
              <p className="text-xs font-bold text-[#0F172A]">Challan #CH-1045</p>
              <p className="inline-flex items-center gap-1 text-[11px] text-[#059669] font-medium">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Delivery Verified
              </p>
            </div>
          </div>
        </div>

        {/* Card 3: Monthly Invoice Generated */}
        <div className="lg:absolute lg:-bottom-4 lg:left-6 lg:w-[235px] rounded-2xl border border-[#BBF7D0] bg-[#052E25] p-3 text-white shadow-xl animate-notif-3">
          <div className="flex items-start gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#86EFAC]">Monthly Invoice Generated</p>
              <p className="text-xs font-bold text-white">31 Challans Consolidated</p>
              <p className="font-mono text-xs font-bold text-[#6EE7B7] tabular-nums">₹48,500</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
