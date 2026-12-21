import {
  BarChart3,
  Boxes,
  CheckCircle2,
  FileCode2,
  FileSpreadsheet,
  ShoppingBag,
  Truck,
  Wallet,
} from 'lucide-react';
import { formatINR } from '@/utils/formatters';
import { VERIFIED_REPORTS_GROUPS } from '../data/marketingContent';
import { PricingDemo } from './PricingDemo';
import { ProcurementDemo } from './ProcurementDemo';

export function FeatureShowcase() {
  return (
    <section id="features" className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 space-y-20 sm:space-y-28">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
            Product Features
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            Built Around Every Daily Supply Task
          </h2>
          <p className="mt-3 text-base text-[#475569] leading-relaxed">
            Every feature below maps directly to working SupplySarthi 2.0 modules — designed for
            Indian B2B suppliers, distributors and accounts teams.
          </p>
        </div>

        {/* Feature 1: Customer Ordering Portal */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] text-[#15803D]">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Let Your Customers Place Orders Directly
            </h3>
            <p className="text-base text-[#475569] leading-relaxed">
              Invite buyers to a clean, mobile-friendly ordering portal where they browse their
              approved catalogue, enter quantities, submit carts, and review order history.
            </p>
            <ul className="space-y-2 text-sm text-[#334155]">
              {[
                'Structured product catalogue with unit and price visibility',
                'Fast mobile cart and order history tracking',
                'Separate supplier context for multi-supplier buyers',
                'Customer-controlled permission before any supplier can order on their behalf',
              ].map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-7">
            <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <div className="mx-auto max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[#15803D]">Customer Portal Preview</p>
                    <p className="text-sm font-bold text-[#0F172A]">Green Kitchen Services</p>
                  </div>
                  <span className="rounded-full bg-[#F0FDF4] border border-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                    3 in Cart
                  </span>
                </div>
                {[
                  { name: 'Tomato (Hybrid)', unit: '25 kg', price: 35, total: 875 },
                  { name: 'Potato (Agra)', unit: '20 kg', price: 24, total: 480 },
                  { name: 'Onion (Nashik)', unit: '15 kg', price: 32, total: 480 },
                ].map((item) => (
                  <div key={item.name} className="flex items-center justify-between rounded-lg border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-[#0F172A]">{item.name}</p>
                      <p className="text-xs text-[#64748B]">{item.unit} &times; ₹{item.price}</p>
                    </div>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      {formatINR(item.total)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] text-sm font-bold">
                  <span className="text-[#475569]">Order Total</span>
                  <span className="font-mono text-[#15803D] tabular-nums">{formatINR(1835)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[#14532D]">
                      Allow Supplier Order-on-Behalf
                    </p>
                    <p className="text-[10px] text-[#166534]">
                      Only you can enable or revoke per supplier
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-[#15803D] p-0.5 justify-end"
                  >
                    <span className="h-4 w-4 rounded-full bg-white shadow" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature 2: 3-Level Pricing (Interactive) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 lg:order-2 space-y-4">
            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Different Customers. Different Rates. One System.
            </h3>
            <p className="text-base text-[#475569] leading-relaxed">
              Stop searching through old bills to recall negotiated rates. SupplySarthi applies a
              strict 3-level hierarchy automatically:
            </p>
            <ol className="space-y-2 text-sm text-[#334155]">
              <li className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-xs font-bold text-white">1</span>
                <span><strong>Site-specific rate</strong> (Growth &amp; Business plans)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-xs font-bold text-white">2</span>
                <span><strong>Customer-specific rate</strong> (All plans)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#64748B] text-xs font-bold text-white">3</span>
                <span><strong>Default product rate</strong> (Fallback when no override exists)</span>
              </li>
            </ol>
          </div>
          <div className="lg:col-span-6 lg:order-1">
            <PricingDemo />
          </div>
        </div>

        {/* Feature 3: Procurement Planning (Interactive) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              Know Exactly What You Need to Purchase
            </h3>
            <p className="text-base text-[#475569] leading-relaxed">
              Consolidate item-wise quantities across all customer orders into a single morning
              procurement requirement sheet before buying stock.
            </p>
            <ul className="space-y-2 text-sm text-[#334155]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                <span>Aggregates active customer orders automatically</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                <span>Excludes cancelled and rejected orders</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                <span>Try editing any customer quantity on the right</span>
              </li>
            </ul>
          </div>
          <div className="lg:col-span-7">
            <ProcurementDemo />
          </div>
        </div>

        {/* Features 4, 5, 6, 7, 8, 9 — Structured Capability Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-4 border-t border-[#E2E8F0]">
          {[
            {
              icon: Boxes,
              title: 'Keep Purchases and Stock Organised',
              desc: 'Create purchase orders, record goods receipt (GRN), vendor payments, notes, and ledgers. Full Inventory & Stock Control (movements, wastage, low-stock alerts) is included on Growth & Business plans.',
              tag: 'Purchases & Inventory',
            },
            {
              icon: Truck,
              title: 'Stay in Control of Every Delivery',
              desc: 'Track actual delivered quantities, delivery statuses, linked delivery challans, delivered product rates, and unbilled billing eligibility from one table.',
              tag: 'Delivery Management',
            },
            {
              icon: FileSpreadsheet,
              title: 'Simplify Daily and Monthly GST Billing',
              desc: 'Create daily or monthly consolidated customer-wise and site-wise invoices with CGST/SGST or IGST calculation, printable layouts, and PDF downloads.',
              tag: 'GST Billing',
            },
            {
              icon: Wallet,
              title: 'Know Who Owes You and How Much',
              desc: 'Record receipts with FIFO allocation, maintain running customer ledgers, issue debit/credit notes, and track overdue receivables ageing.',
              tag: 'Payments & Receivables',
            },
            {
              icon: FileCode2,
              title: 'Make Accounting Data Transfer Easier',
              desc: 'Map your ledger names and download Tally-compatible XML vouchers (Sales, Receipt, Credit Note, Debit Note) ready for manual import into TallyPrime / Tally.ERP 9.',
              tag: 'Tally XML Export',
            },
            {
              icon: BarChart3,
              title: 'Understand Your Supply Business Better',
              desc: 'Review 25 built-in reports including sales, demand, procurement, deliveries, GST summary, customer ledgers, outstanding ageing, and delivered rate reports.',
              tag: 'Business Reports',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.title}
                className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-[#E2E8F0] text-[#15803D]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-semibold text-[#15803D]">{card.tag}</span>
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">{card.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{card.desc}</p>
              </article>
            );
          })}
        </div>

        {/* Verified Reports Summary Strip */}
        <div className="rounded-[14px] border border-[#E2E8F0] bg-white p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {VERIFIED_REPORTS_GROUPS.map((grp) => (
              <div key={grp.title}>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-2">
                  {grp.title}
                </p>
                <ul className="space-y-1.5 text-sm text-[#475569]">
                  {grp.items.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

