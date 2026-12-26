import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { Order } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import { toast } from 'sonner';

interface CustomerPermissionAlertProps {
  customerName: string;
  status: 'allowed' | 'blocked' | 'no_portal';
  onSelectAnotherCustomer?: () => void;
}

export function CustomerPermissionAlert({
  customerName,
  status,
  onSelectAnotherCustomer,
}: CustomerPermissionAlertProps) {
  const [expanded, setExpanded] = useState(false);

  if (status === 'allowed') {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-2 text-xs text-[#067647]">
        <ShieldCheck className="w-4 h-4 shrink-0 text-[#167A45]" />
        <span className="truncate">
          <strong>Permission granted:</strong> {customerName} allows ordering on their behalf.
        </span>
      </div>
    );
  }

  if (status !== 'blocked') return null;

  const instructions = `Hi ${customerName}, please enable supplier order permission in SupplySarthi: Open Buyer Portal → Account → Supplier Order Permissions → Allow orders on behalf.`;

  return (
    <div className="rounded-xl border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs text-[#93370D] space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <ShieldOff className="w-4 h-4 shrink-0 mt-0.5 text-[#B54708]" />
          <div className="min-w-0">
            <p className="font-semibold text-[#93370D]">Customer approval required</p>
            <p className="mt-0.5 text-[#B54708]">
              {customerName} hasn&apos;t enabled ordering on their behalf.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#93370D] hover:underline shrink-0"
        >
          {expanded ? 'Hide' : 'How to enable'}
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="rounded-lg bg-white/80 border border-[#FEDF89] p-2.5 space-y-2 text-[11px] text-[#7A2E0E]">
          <p>
            Ask the customer to open <strong>Buyer Portal → Account → Supplier Order Permissions</strong> and enable access.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(instructions);
                toast.success('Instructions copied!');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#FEDF89] bg-white text-[#93370D] font-semibold hover:bg-[#FFFAEB]"
            >
              <Copy className="w-3 h-3" /> Copy Instructions
            </button>
            {onSelectAnotherCustomer && (
              <button
                type="button"
                onClick={onSelectAnotherCustomer}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#93370D] text-white font-semibold hover:bg-[#7A2E0E]"
              >
                Select another customer
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface CustomerCreditSummaryProps {
  creditLimitEnabled: boolean;
  availableCredit: number;
  orderTotal: number;
}

export function CustomerCreditSummary({
  creditLimitEnabled,
  availableCredit,
  orderTotal,
}: CustomerCreditSummaryProps) {
  if (!creditLimitEnabled) {
    return (
      <div className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-2 text-[11px] flex items-center justify-between text-[#475467]">
        <span className="inline-flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5 text-[#667085]" /> Credit Limit
        </span>
        <span className="font-medium text-[#667085]">Not restricted</span>
      </div>
    );
  }

  const shortfall = orderTotal - availableCredit;
  const isExceeded = shortfall > 0.005;
  const estimatedBalance = availableCredit - orderTotal;

  return (
    <div
      className={cn(
        'rounded-lg border px-3 py-2.5 text-[11px] space-y-1',
        isExceeded
          ? 'bg-[#FEF3F2] border-[#FECDCA] text-[#B42318]'
          : 'bg-white border-[#E4E7EC] text-[#475467]'
      )}
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-medium">
          {isExceeded ? (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <CreditCard className="w-3.5 h-3.5 shrink-0 text-[#167A45]" />
          )}
          Available Credit
        </span>
        <strong className="tabular-nums font-semibold">{formatINR(availableCredit)}</strong>
      </div>
      {isExceeded ? (
        <p className="font-medium text-[#B42318]">
          Order exceeds available credit by <strong className="tabular-nums">{formatINR(shortfall)}</strong>.
        </p>
      ) : orderTotal > 0 ? (
        <div className="flex items-center justify-between text-[#667085]">
          <span>Estimated Balance</span>
          <span className="tabular-nums font-medium text-[#101828]">{formatINR(estimatedBalance)}</span>
        </div>
      ) : null}
    </div>
  );
}

interface OrderSuccessStateProps {
  order: Order;
  customerName: string;
  siteName: string;
  onViewOrder: () => void;
  onCreateAnother: () => void;
  onBackToOrders: () => void;
}

export function OrderSuccessState({
  order,
  customerName,
  siteName,
  onViewOrder,
  onCreateAnother,
  onBackToOrders,
}: OrderSuccessStateProps) {
  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-[#F7F9FB]">
      <div className="w-full max-w-md rounded-2xl border border-[#E4E7EC] bg-white p-6 text-center space-y-5 shadow-[0_4px_24px_rgba(16,24,40,0.06)]">
        <div className="mx-auto w-14 h-14 rounded-full bg-[#ECFDF3] border border-[#ABEFC6] flex items-center justify-center">
          <CheckCircle2 className="w-7 h-7 text-[#167A45]" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold text-[#101828]">Order Created Successfully</h2>
          <p className="inline-flex items-center rounded-full bg-[#ECFDF3] border border-[#ABEFC6] px-3 py-1 font-mono text-xs font-semibold text-[#067647]">
            {order.order_number}
          </p>
        </div>

        <div className="rounded-xl border border-[#E4E7EC] bg-[#F7F9FB] p-4 text-left text-xs space-y-2">
          <div className="flex justify-between gap-2">
            <span className="text-[#667085]">Customer</span>
            <span className="font-semibold text-[#101828] text-right">{customerName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#667085]">Delivery Site</span>
            <span className="font-medium text-[#101828] text-right">{siteName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#667085]">Delivery Date</span>
            <span className="font-medium text-[#101828]">{formatDateIN(order.delivery_date)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#667085]">Items</span>
            <span className="font-medium text-[#101828]">{order.items.length} item{order.items.length === 1 ? '' : 's'}</span>
          </div>
          <div className="flex justify-between gap-2 pt-2 border-t border-[#E4E7EC] text-sm font-semibold">
            <span className="text-[#101828]">Order Total</span>
            <span className="tabular-nums text-[#167A45]">{formatINR(order.total_amount)}</span>
          </div>
        </div>

        <div className="space-y-2">
          <Button type="button" className="w-full h-11 bg-[#167A45] hover:bg-[#116338]" onClick={onViewOrder}>
            View Order
          </Button>
          <Button type="button" variant="outline" className="w-full h-11" onClick={onCreateAnother}>
            Create Another Order
          </Button>
          <button
            type="button"
            onClick={onBackToOrders}
            className="w-full py-2 text-xs font-medium text-[#475467] hover:text-[#101828]"
          >
            Back to Orders
          </button>
        </div>
      </div>
    </div>
  );
}
