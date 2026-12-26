import { useMemo, useState } from 'react';
import { Check, MapPin, Search, ShieldCheck, ShieldOff, X } from 'lucide-react';
import { MobileBottomSheet } from '@/components/mobile';
import { Input } from '@/components/ui/primitives';
import { canSupplierPlaceOrderOnBehalf } from '@/services/businessRules';
import { CustomerSite, SupplierCustomer } from '@/types/database';
import { cn } from '@/utils/cn';

interface CustomerSelectionSheetProps {
  open: boolean;
  onClose: () => void;
  customers: SupplierCustomer[];
  sites: CustomerSite[];
  selectedCustomerId: string;
  onSelect: (customerId: string) => void;
}

export function CustomerSelectionSheet({
  open,
  onClose,
  customers,
  sites,
  selectedCustomerId,
  onSelect,
}: CustomerSelectionSheetProps) {
  const [query, setQuery] = useState('');

  const siteCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sites) {
      map.set(s.customer_id, (map.get(s.customer_id) ?? 0) + 1);
    }
    return map;
  }, [sites]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => `${c.business_name} ${c.contact_person ?? ''} ${c.mobile ?? ''}`.toLowerCase().includes(q));
  }, [customers, query]);

  return (
    <MobileBottomSheet open={open} onClose={onClose} title="Select Customer">
      <div className="space-y-3 pb-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customer name..."
            className="pl-9 pr-8 h-10 text-sm rounded-xl"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear customer search"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#667085]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#667085]">No matching customers found.</p>
          ) : (
            filtered.map((c) => {
              const selected = c.id === selectedCustomerId;
              const perm = canSupplierPlaceOrderOnBehalf(c);
              const count = siteCounts.get(c.id) ?? 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelect(c.id);
                    onClose();
                  }}
                  className={cn(
                    'w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition-colors',
                    selected ? 'bg-[#F0FDF4]' : 'hover:bg-[#F7F9FB]'
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101828] truncate">{c.business_name}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#667085]">
                      <span>{count} delivery site{count === 1 ? '' : 's'}</span>
                      {perm.allowed ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] px-2 py-0.2 font-medium">
                          <ShieldCheck className="w-3 h-3" /> Allowed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89] px-2 py-0.2 font-medium">
                          <ShieldOff className="w-3 h-3" /> Approval required
                        </span>
                      )}
                    </div>
                  </div>
                  {selected && (
                    <span className="w-6 h-6 rounded-full bg-[#167A45] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
        <p className="text-[11px] text-[#667085] text-center">
          Only customers who allow supplier orders can be submitted.
        </p>
      </div>
    </MobileBottomSheet>
  );
}

interface DeliverySiteSheetProps {
  open: boolean;
  onClose: () => void;
  sites: CustomerSite[];
  selectedSiteId: string;
  onSelect: (siteId: string) => void;
}

export function DeliverySiteSheet({
  open,
  onClose,
  sites,
  selectedSiteId,
  onSelect,
}: DeliverySiteSheetProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sites;
    return sites.filter((s) => `${s.site_name} ${s.address ?? ''}`.toLowerCase().includes(q));
  }, [sites, query]);

  return (
    <MobileBottomSheet open={open} onClose={onClose} title="Select Delivery Site">
      <div className="space-y-3 pb-4">
        {sites.length > 4 && (
          <div className="relative">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search delivery site..."
              className="pl-9 h-10 text-sm rounded-xl"
            />
          </div>
        )}

        <div className="max-h-[50vh] overflow-y-auto divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white">
          {filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#667085]">
              No delivery sites available for this customer.
            </p>
          ) : (
            filtered.map((s) => {
              const selected = s.id === selectedSiteId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    onSelect(s.id);
                    onClose();
                  }}
                  className={cn(
                    'w-full text-left px-3.5 py-3 flex items-center justify-between gap-3 transition-colors',
                    selected ? 'bg-[#F0FDF4]' : 'hover:bg-[#F7F9FB]'
                  )}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <MapPin className="w-4 h-4 text-[#167A45] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#101828] truncate">{s.site_name}</p>
                      {s.address && <p className="text-xs text-[#667085] truncate mt-0.5">{s.address}</p>}
                    </div>
                  </div>
                  {selected && (
                    <span className="w-6 h-6 rounded-full bg-[#167A45] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </MobileBottomSheet>
  );
}
