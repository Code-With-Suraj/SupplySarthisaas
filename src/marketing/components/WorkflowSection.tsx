import {
  Boxes,
  ClipboardList,
  FileCheck2,
  FileSpreadsheet,
  ShoppingCart,
  Truck,
  Wallet,
} from 'lucide-react';
import { WORKFLOW_STEPS } from '../data/marketingContent';

const STEP_ICONS = [
  ShoppingCart,
  ClipboardList,
  Boxes,
  Truck,
  FileCheck2,
  FileSpreadsheet,
  Wallet,
];

export function WorkflowSection() {
  return (
    <section id="how-it-works" className="bg-[#F8FAFC] py-16 sm:py-24 border-b border-[#E2E8F0]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
            How SupplySarthi Works
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            One Connected Workflow for Your Supply Business
          </h2>
          <p className="mt-3 text-base text-[#475569]">
            Every order, delivery challan, invoice and payment stays linked — so you know what you
            supplied, billed and collected.
          </p>
        </div>

        {/* Visual Editorial Feature Banner */}
        <div className="mb-8 grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
          <div className="lg:col-span-7 relative min-h-[220px] sm:min-h-[260px]">
            <img
              src="/images/landing/workflow-dispatch.jpg"
              alt="Delivery executive capturing digital proof of delivery on smartphone while delivering wholesale crates"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          </div>
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center bg-gradient-to-br from-[#F0FDF4] via-white to-[#F8FAFC] space-y-4">
            <p className="inline-flex w-fit items-center rounded-full bg-[#DCFCE7] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#14532D]">
              Field-Ready Dispatch &amp; POD
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] leading-snug">
              Record Actual Delivered Qty &amp; Digital Proof of Delivery
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              Capture receiver sign-off and photo proof right at the customer&apos;s gate — generate
              clean delivery challans instantly and prevent billing disputes at month-end.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs font-medium text-[#14532D]">
              <span className="rounded-lg bg-white border border-[#BBF7D0] px-2.5 py-1">
                ✓ Included on All Plans
              </span>
              <span className="rounded-lg bg-white border border-[#BBF7D0] px-2.5 py-1">
                ✓ B&amp;W Print Ready
              </span>
              <span className="rounded-lg bg-white border border-[#BBF7D0] px-2.5 py-1">
                ✓ Auto Stock Sync
              </span>
            </div>
          </div>
        </div>

        {/* Desktop balanced multi-row grid; Mobile clean vertical timeline */}
        <ol className="relative space-y-4 md:space-y-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-4">
          {WORKFLOW_STEPS.map((item, idx) => {
            const Icon = STEP_ICONS[idx] ?? ClipboardList;
            const isLast = idx === WORKFLOW_STEPS.length - 1;
            return (
              <li
                key={item.step}
                className={`relative rounded-[14px] border border-[#E2E8F0] bg-white p-5 transition-colors duration-150 hover:border-[#15803D]/40 ${
                  isLast ? 'lg:col-span-2 bg-[#F0FDF4] border-[#DCFCE7]' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] text-[#15803D]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#64748B]">
                    Step {String(item.step).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0F172A]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-[#475569] leading-relaxed">
                  {item.description}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

