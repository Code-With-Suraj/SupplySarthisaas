import { useEffect, useState } from 'react';
import { Button, Input, Label, Select } from '@/components/ui/primitives';
import { MobileBottomSheet } from '@/components/mobile';
import { CustomerSite, SupplierCustomer } from '@/types/database';
import { cn } from '@/utils/cn';
import { DatePreset, INITIAL_ORDER_FILTERS, OrderFilterState, OrderSortKey } from './orderUiHelpers';

interface OrderFilterBottomSheetProps {
  open: boolean;
  onClose: () => void;
  filters: OrderFilterState;
  customers: SupplierCustomer[];
  sites: CustomerSite[];
  onApply: (next: OrderFilterState) => void;
}

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'all', label: 'All Dates' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
];

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'partially_delivered', label: 'Partial' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function OrderFilterBottomSheet({
  open,
  onClose,
  filters,
  customers,
  sites,
  onApply,
}: OrderFilterBottomSheetProps) {
  const [draft, setDraft] = useState<OrderFilterState>(filters);

  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  const availableSites = draft.customerId === 'all'
    ? sites
    : sites.filter((s) => s.customer_id === draft.customerId);

  const handleReset = () => {
    setDraft({ ...INITIAL_ORDER_FILTERS, search: filters.search });
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  return (
    <MobileBottomSheet open={open} onClose={onClose} title="Filters">
      <div className="space-y-4 pb-20">
        {/* Delivery Date Presets */}
        <div>
          <Label className="mb-2 block text-xs font-semibold text-[#344054]">Delivery Date</Label>
          <div className="flex flex-wrap gap-2">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, datePreset: p.value }))}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                  draft.datePreset === p.value
                    ? 'bg-[#167A45] text-white border-[#167A45]'
                    : 'bg-white text-[#475467] border-[#E4E7EC] hover:bg-[#F7F9FB]'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          {draft.datePreset === 'custom' && (
            <div className="grid grid-cols-2 gap-2.5 mt-3">
              <div>
                <Label className="text-[11px] text-[#667085]">From</Label>
                <Input
                  type="date"
                  value={draft.dateFrom}
                  onChange={(e) => setDraft((prev) => ({ ...prev, dateFrom: e.target.value }))}
                />
              </div>
              <div>
                <Label className="text-[11px] text-[#667085]">To</Label>
                <Input
                  type="date"
                  value={draft.dateTo}
                  onChange={(e) => setDraft((prev) => ({ ...prev, dateTo: e.target.value }))}
                />
              </div>
            </div>
          )}
        </div>

        {/* Customer */}
        <div>
          <Label className="mb-1.5 block text-xs font-semibold text-[#344054]">Customer</Label>
          <Select
            value={draft.customerId}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                customerId: e.target.value,
                siteId: 'all',
              }))
            }
          >
            <option value="all">All Customers</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.business_name}
              </option>
            ))}
          </Select>
        </div>

        {/* Delivery Site */}
        <div>
          <Label className="mb-1.5 block text-xs font-semibold text-[#344054]">Delivery Site</Label>
          <Select
            value={draft.siteId}
            onChange={(e) => setDraft((prev) => ({ ...prev, siteId: e.target.value }))}
          >
            <option value="all">All Sites</option>
            {availableSites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.site_name}
              </option>
            ))}
          </Select>
        </div>

        {/* Status Chips */}
        <div>
          <Label className="mb-2 block text-xs font-semibold text-[#344054]">Order Status</Label>
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, status: st.value }))}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                  draft.status === st.value
                    ? 'bg-[#ECFDF3] text-[#067647] border-[#167A45]'
                    : 'bg-white text-[#475467] border-[#E4E7EC] hover:bg-[#F7F9FB]'
                )}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Sort By */}
        <div>
          <Label className="mb-1.5 block text-xs font-semibold text-[#344054]">Sort By</Label>
          <Select
            value={draft.sortBy}
            onChange={(e) => setDraft((prev) => ({ ...prev, sortBy: e.target.value as OrderSortKey }))}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="delivery_asc">Delivery date (earliest)</option>
            <option value="delivery_desc">Delivery date (latest)</option>
            <option value="amount_desc">Amount (high to low)</option>
            <option value="amount_asc">Amount (low to high)</option>
          </Select>
        </div>

        {/* Sticky Footer */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E4E7EC] px-4 py-3 pb-safe flex gap-2.5 z-50">
          <Button type="button" variant="outline" className="flex-1 h-11" onClick={handleReset}>
            Reset Filters
          </Button>
          <Button type="button" className="flex-1 h-11 bg-[#167A45] hover:bg-[#116338]" onClick={handleApply}>
            Apply Filters
          </Button>
        </div>
      </div>
    </MobileBottomSheet>
  );
}
