import { AlertCircle, ClipboardList, Plus, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

interface OrderEmptyStateProps {
  mode: 'no_orders' | 'no_results' | 'error';
  onCreateOrder?: () => void;
  onClearFilters?: () => void;
  onRetry?: () => void;
}

export function OrderEmptyState({
  mode,
  onCreateOrder,
  onClearFilters,
  onRetry,
}: OrderEmptyStateProps) {
  if (mode === 'error') {
    return (
      <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-12 text-center">
        <div className="mx-auto w-11 h-11 rounded-full bg-[#FEF3F2] text-[#B42318] flex items-center justify-center mb-3">
          <AlertCircle className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-semibold text-[#101828]">Unable to load orders</h3>
        <p className="mt-1 text-xs text-[#667085]">Please check your connection and try again.</p>
        {onRetry && (
          <Button type="button" size="sm" variant="outline" className="mt-4" onClick={onRetry}>
            Retry
          </Button>
        )}
      </div>
    );
  }

  if (mode === 'no_results') {
    return (
      <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-12 text-center">
        <div className="mx-auto w-11 h-11 rounded-full bg-[#F2F4F7] text-[#475467] flex items-center justify-center mb-3">
          <SearchX className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-semibold text-[#101828]">No matching orders</h3>
        <p className="mt-1 text-xs text-[#667085]">Try another order ID, customer name or filter.</p>
        {onClearFilters && (
          <Button type="button" size="sm" variant="outline" className="mt-4" onClick={onClearFilters}>
            Clear Filters
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-12 text-center">
      <div className="mx-auto w-11 h-11 rounded-full bg-[#ECFDF3] text-[#167A45] flex items-center justify-center mb-3">
        <ClipboardList className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#101828]">No orders yet</h3>
      <p className="mt-1 text-xs text-[#667085]">Create your first customer order to get started.</p>
      {onCreateOrder && (
        <Button type="button" size="sm" className="mt-4 bg-[#167A45] hover:bg-[#116338]" onClick={onCreateOrder}>
          <Plus className="w-3.5 h-3.5" /> Create Order
        </Button>
      )}
    </div>
  );
}

export function OrderLoadingSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading orders">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-xl border border-[#E4E7EC] bg-white p-4">
            <div className="h-3 w-20 bg-[#F2F4F7] rounded" />
            <div className="h-6 w-24 bg-[#E4E7EC] rounded mt-3" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-[#E4E7EC] bg-white p-4 space-y-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-[#F2F4F7] last:border-b-0">
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-36 bg-[#E4E7EC] rounded" />
              <div className="h-3 w-52 bg-[#F2F4F7] rounded" />
            </div>
            <div className="h-6 w-20 bg-[#F2F4F7] rounded-full" />
            <div className="h-4 w-24 bg-[#E4E7EC] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
