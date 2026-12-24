import { Check, ClipboardCheck, PackageCheck, Receipt, ShoppingBag, Truck, XCircle } from 'lucide-react';
import { Order } from '@/types/database';
import { formatDateIN } from '@/utils/formatters';

interface OrderStatusTrackerProps {
  order: Order;
  isInvoiced: boolean;
  deliveredDate?: string;
}

const STEPS = [
  { key: 'placed', label: 'Order Placed', icon: ShoppingBag },
  { key: 'accepted', label: 'Accepted', icon: ClipboardCheck },
  { key: 'processing', label: 'Processing', icon: PackageCheck },
  { key: 'delivered', label: 'Delivered', icon: Truck },
  { key: 'invoiced', label: 'Invoiced', icon: Receipt },
] as const;

export function OrderStatusTracker({ order, isInvoiced, deliveredDate }: OrderStatusTrackerProps) {
  if (order.status === 'cancelled' || order.status === 'rejected') {
    return (
      <div className="mt-3 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2.5 flex items-start gap-2.5 text-xs text-[#991B1B]">
        <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
        <div className="min-w-0">
          <p className="font-semibold capitalize">Order {order.status}</p>
          {order.rejection_reason && (
            <p className="text-[11px] text-red-700 mt-0.5">{order.rejection_reason}</p>
          )}
        </div>
      </div>
    );
  }

  let activeIdx = 0;
  if (order.status === 'draft' || order.status === 'pending') activeIdx = 0;
  else if (order.status === 'accepted') activeIdx = 1;
  else if (order.status === 'processing') activeIdx = 2;
  else if (order.status === 'partially_delivered') activeIdx = 3;
  else if (order.status === 'delivered' || order.status === 'closed') activeIdx = isInvoiced ? 4 : 3;

  const allComplete = (order.status === 'delivered' || order.status === 'closed') && isInvoiced;
  const progressPct = allComplete ? 100 : (activeIdx / (STEPS.length - 1)) * 100;

  return (
    <div className="mt-3 pt-3 border-t border-[#F1F5F9]">
      <div className="relative flex items-start justify-between">
        {/* Background track */}
        <div
          aria-hidden="true"
          className="absolute top-3.5 left-[10%] right-[10%] h-0.5 bg-[#E2E8F0] rounded-full"
        />
        {/* Filled progress line */}
        <div
          aria-hidden="true"
          className="absolute top-3.5 left-[10%] h-0.5 bg-[#15803D] rounded-full transition-all duration-300"
          style={{ width: `${(progressPct * 0.8).toFixed(1)}%` }}
        />

        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const isPartialStep = step.key === 'delivered' && order.status === 'partially_delivered';
          const isInvoicedStepComplete = step.key === 'invoiced' && isInvoiced;
          const isCompleted = allComplete || idx < activeIdx || isInvoicedStepComplete;
          const isCurrent = !allComplete && !isInvoicedStepComplete && idx === activeIdx;

          let subtext = '';
          if (step.key === 'placed') subtext = formatDateIN(order.order_date).slice(0, 5);
          else if (step.key === 'delivered') {
            if (isPartialStep) subtext = 'Partial';
            else if (isCompleted || isCurrent) subtext = deliveredDate ? formatDateIN(deliveredDate).slice(0, 5) : 'Done';
            else subtext = `Exp ${formatDateIN(order.delivery_date).slice(0, 5)}`;
          } else if (step.key === 'invoiced' && isInvoiced) {
            subtext = 'Billed';
          } else if (isCurrent) {
            subtext = 'Active';
          }

          return (
            <div key={step.key} className="relative z-10 flex flex-col items-center flex-1 min-w-0 text-center px-0.5">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-all ${
                  isPartialStep
                    ? 'bg-[#D97706] border-[#D97706] text-white ring-4 ring-amber-100'
                    : isCompleted
                      ? 'bg-[#15803D] border-[#15803D] text-white'
                      : isCurrent
                        ? 'bg-white border-[#15803D] text-[#15803D] ring-4 ring-emerald-100'
                        : 'bg-white border-[#CBD5E1] text-[#94A3B8]'
                }`}
              >
                {isPartialStep ? (
                  <Icon className="w-3.5 h-3.5" />
                ) : isCompleted ? (
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
              </div>
              <span
                className={`mt-1.5 text-[10px] leading-tight truncate max-w-full ${
                  isPartialStep
                    ? 'font-semibold text-[#B45309]'
                    : isCompleted || isCurrent
                      ? 'font-semibold text-[#0F172A]'
                      : 'font-medium text-[#94A3B8]'
                }`}
              >
                {isPartialStep ? 'Part. Del.' : step.label}
              </span>
              {subtext && (
                <span className={`text-[9px] mt-0.5 ${isPartialStep ? 'text-[#B45309] font-semibold' : isCompleted && step.key === 'invoiced' ? 'text-[#15803D] font-semibold' : isCurrent ? 'text-[#15803D] font-semibold' : 'text-[#64748B]'}`}>
                  {subtext}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
