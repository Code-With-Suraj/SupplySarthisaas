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
        <div className="max-w-2xl mb-12">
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

