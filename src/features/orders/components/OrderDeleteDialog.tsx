import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '@/components/ui/primitives';
import { Order } from '@/types/database';

interface OrderDeleteDialogProps {
  order: Order | null;
  customerName: string;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function OrderDeleteDialog({
  order,
  customerName,
  deleting,
  onClose,
  onConfirm,
}: OrderDeleteDialogProps) {
  return (
    <Modal
      open={Boolean(order)}
      onClose={() => {
        if (!deleting) onClose();
      }}
      title="Delete this order?"
      maxWidth="max-w-md"
    >
      {order && (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FEF3F2] border border-[#FECDCA] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-[#B42318]" />
            </div>
            <div className="text-sm text-[#475467] leading-relaxed">
              <p>
                You are about to delete order{' '}
                <strong className="font-mono text-[#101828]">{order.order_number}</strong> for{' '}
                <strong className="text-[#101828]">{customerName}</strong>.
              </p>
              <p className="mt-1.5 text-xs text-[#667085]">
                If linked deliveries or invoices exist, the backend will safely block deletion to protect your accounting records.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E4E7EC]">
            <Button type="button" variant="outline" disabled={deleting} onClick={onClose}>
              Keep Order
            </Button>
            <Button type="button" variant="danger" disabled={deleting} onClick={onConfirm}>
              {deleting ? 'Deleting...' : 'Delete Order'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
