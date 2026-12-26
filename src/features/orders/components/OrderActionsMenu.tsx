import { Ban, Check, Copy, Eye, MoreVertical, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MobileBottomSheet } from '@/components/mobile';
import { Order } from '@/types/database';
import { cn } from '@/utils/cn';

interface OrderActionsMenuProps {
  order: Order;
  canApprove: boolean;
  canCancel: boolean;
  onView: () => void;
  onCopyId: () => void;
  onAccept?: () => void;
  onReject?: () => void;
  onCancel?: () => void;
  onDelete?: () => void;
  variant?: 'desktop' | 'mobile';
}

export function OrderActionsMenu({
  order,
  canApprove,
  canCancel,
  onView,
  onCopyId,
  onAccept,
  onReject,
  onCancel,
  onDelete,
  variant = 'desktop',
}: OrderActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || variant === 'mobile') return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, variant]);

  const stop = (fn?: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(false);
    fn?.();
  };

  if (variant === 'mobile') {
    return (
      <>
        <button
          type="button"
          aria-label={`More actions for ${order.order_number}`}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#475467] hover:bg-[#F2F4F7] active:bg-[#E4E7EC] shrink-0"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
        <MobileBottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title={order.order_number}
        >
          <div className="space-y-1 pb-2">
            <button
              type="button"
              onClick={stop(onView)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-[#101828] hover:bg-[#F7F9FB] active:bg-[#F2F4F7]"
            >
              <Eye className="w-4 h-4 text-[#475467]" /> {order.status === 'pending' ? 'Review Order' : 'View Order Details'}
            </button>
            <button
              type="button"
              onClick={stop(onCopyId)}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-[#101828] hover:bg-[#F7F9FB] active:bg-[#F2F4F7]"
            >
              <Copy className="w-4 h-4 text-[#475467]" /> Copy Order ID
            </button>
            {order.status === 'pending' && canApprove && onAccept && (
              <button
                type="button"
                onClick={stop(onAccept)}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-[#067647] hover:bg-[#ECFDF3]"
              >
                <Check className="w-4 h-4" /> Accept Order
              </button>
            )}
            {order.status === 'pending' && canApprove && onReject && (
              <button
                type="button"
                onClick={stop(onReject)}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-[#B54708] hover:bg-[#FFFAEB]"
              >
                <X className="w-4 h-4" /> Reject Order
              </button>
            )}
            {order.status === 'accepted' && canCancel && onCancel && (
              <button
                type="button"
                onClick={stop(onCancel)}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-[#475467] hover:bg-[#F7F9FB]"
              >
                <Ban className="w-4 h-4" /> Cancel Order
              </button>
            )}
            {canCancel && onDelete && (
              <>
                <div className="my-2 border-t border-[#E4E7EC]" />
                <button
                  type="button"
                  onClick={stop(onDelete)}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-[#B42318] hover:bg-[#FEF3F2]"
                >
                  <Trash2 className="w-4 h-4" /> Delete Order
                </button>
              </>
            )}
          </div>
        </MobileBottomSheet>
      </>
    );
  }

  return (
    <div className="relative inline-block" ref={menuRef}>
      <button
        type="button"
        aria-label={`More actions for ${order.order_number}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={cn(
          'inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#475467] hover:bg-[#F2F4F7] hover:text-[#101828] transition-colors',
          open && 'bg-[#F2F4F7] text-[#101828]'
        )}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1 w-48 rounded-xl border border-[#E4E7EC] bg-white py-1.5 shadow-[0_8px_24px_rgba(16,24,40,0.12)] z-40"
        >
          <button
            type="button"
            role="menuitem"
            onClick={stop(onView)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#101828] hover:bg-[#F7F9FB]"
          >
            <Eye className="w-3.5 h-3.5 text-[#667085]" /> {order.status === 'pending' ? 'Review Order' : 'View Order'}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={stop(onCopyId)}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#101828] hover:bg-[#F7F9FB]"
          >
            <Copy className="w-3.5 h-3.5 text-[#667085]" /> Copy Order ID
          </button>
          {order.status === 'pending' && canApprove && onAccept && (
            <button
              type="button"
              role="menuitem"
              onClick={stop(onAccept)}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#067647] hover:bg-[#ECFDF3]"
            >
              <Check className="w-3.5 h-3.5" /> Accept Order
            </button>
          )}
          {order.status === 'pending' && canApprove && onReject && (
            <button
              type="button"
              role="menuitem"
              onClick={stop(onReject)}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#B54708] hover:bg-[#FFFAEB]"
            >
              <X className="w-3.5 h-3.5" /> Reject Order
            </button>
          )}
          {order.status === 'accepted' && canCancel && onCancel && (
            <button
              type="button"
              role="menuitem"
              onClick={stop(onCancel)}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#475467] hover:bg-[#F7F9FB]"
            >
              <Ban className="w-3.5 h-3.5" /> Cancel Order
            </button>
          )}
          {canCancel && onDelete && (
            <>
              <div className="my-1 border-t border-[#E4E7EC]" />
              <button
                type="button"
                role="menuitem"
                onClick={stop(onDelete)}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#B42318] hover:bg-[#FEF3F2]"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Order
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
