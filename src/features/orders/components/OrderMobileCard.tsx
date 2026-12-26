import { ArrowRight, Calendar, MapPin, Package } from 'lucide-react';
import { Order } from '@/types/database';
import { formatINR } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import { OrderStatusBadge } from './OrderStatusBadge';
import { OrderActionsMenu } from './OrderActionsMenu';
import { formatDeliveryDateSmart, getNextActionLabel } from './orderUiHelpers';

interface OrderMobileCardProps {
  order: Order;
  customerName: string;
  siteName: string;
  selected: boolean;
  canApprove: boolean;
  canCancel: boolean;
  onToggleSelect: (checked: boolean) => void;
  onView: () => void;
  onCopyId: () => void;
  onAccept: () => void;
  onReject: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

export function OrderMobileCard({
  order,
  customerName,
  siteName,
  selected,
  canApprove,
  canCancel,
  onToggleSelect,
  onView,
  onCopyId,
  onAccept,
  onReject,
  onCancel,
  onDelete,
}: OrderMobileCardProps) {
  const delivery = formatDeliveryDateSmart(order.delivery_date, order.status);
  const actionLabel = getNextActionLabel(order.status);
  const itemCount = order.items.length;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onView}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onView();
        }
      }}
      className={cn(
        'w-full text-left rounded-xl border bg-white p-3.5 transition-all active:bg-[#F7F9FB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167A45]',
        selected ? 'border-[#167A45] ring-1 ring-[#167A45]/30' : 'border-[#E4E7EC]'
      )}
    >
      {/* Row 1: Customer Name + Status Badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {order.status === 'pending' && canApprove && (
            <input
              type="checkbox"
              checked={selected}
              aria-label={`Select order ${order.order_number}`}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => onToggleSelect(e.target.checked)}
              className="w-4 h-4 rounded accent-[#167A45] shrink-0"
            />
          )}
          <h3 className="text-[15px] font-semibold text-[#101828] truncate leading-snug">
            {customerName}
          </h3>
        </div>
        <OrderStatusBadge status={order.status} className="shrink-0" />
      </div>

      {/* Row 2: Location Icon + Site Name */}
      {siteName && (
        <div className="mt-1 flex items-center gap-1.5 text-xs text-[#475467] min-w-0">
          <MapPin className="w-3.5 h-3.5 text-[#167A45] shrink-0" />
          <span className="truncate">{siteName}</span>
        </div>
      )}

      {/* Row 3: Order ID + More Actions */}
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium text-[#167A45] truncate">
          {order.order_number}
        </span>
        <OrderActionsMenu
          order={order}
          canApprove={canApprove}
          canCancel={canCancel}
          onView={onView}
          onCopyId={onCopyId}
          onAccept={onAccept}
          onReject={onReject}
          onCancel={onCancel}
          onDelete={onDelete}
          variant="mobile"
        />
      </div>

      {/* Row 4: Delivery Date + Item Count */}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#667085]">
        <span className="inline-flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-[#98A2B3]" />
          <span>{delivery.label}</span>
          {delivery.tag === 'today' && (
            <span className="ml-0.5 rounded-full bg-[#EFF8FF] text-[#175CD3] border border-[#B2DDFF] px-1.5 py-0.2 text-[10px] font-semibold">
              Today
            </span>
          )}
          {delivery.tag === 'tomorrow' && (
            <span className="ml-0.5 rounded-full bg-[#F2F4F7] text-[#344054] px-1.5 py-0.2 text-[10px] font-medium">
              Tomorrow
            </span>
          )}
          {delivery.tag === 'overdue' && (
            <span className="ml-0.5 rounded-full bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA] px-1.5 py-0.2 text-[10px] font-semibold">
              Overdue
            </span>
          )}
        </span>
        <span className="inline-flex items-center gap-1">
          <Package className="w-3.5 h-3.5 text-[#98A2B3]" />
          <span>{itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
        </span>
      </div>

      {/* Bottom Row: Order Amount + Contextual Action */}
      <div className="mt-3 pt-2.5 border-t border-[#F2F4F7] flex items-center justify-between gap-2">
        <span className="text-base font-semibold text-[#101828] tabular-nums">
          {formatINR(order.total_amount)}
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1 text-xs font-semibold',
            order.status === 'pending' ? 'text-[#167A45]' : 'text-[#344054]'
          )}
        >
          {actionLabel} <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
}
