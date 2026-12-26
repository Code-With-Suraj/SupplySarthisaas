import { OrderStatus } from '@/types/database';
import { cn } from '@/utils/cn';
import { ORDER_STATUS_META } from './orderUiHelpers';

interface OrderStatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.draft;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        meta.bgClass,
        meta.textClass,
        meta.borderClass,
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', meta.dotClass)} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
