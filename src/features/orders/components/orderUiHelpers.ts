import { Order, OrderStatus } from '@/types/database';
import { formatDateIN } from '@/utils/formatters';

export type DatePreset = 'all' | 'today' | 'tomorrow' | 'yesterday' | 'this_week' | 'this_month' | 'custom';
export type OrderSortKey = 'newest' | 'oldest' | 'delivery_asc' | 'delivery_desc' | 'amount_desc' | 'amount_asc';

export interface OrderFilterState {
  search: string;
  status: string;
  datePreset: DatePreset;
  dateFrom: string;
  dateTo: string;
  customerId: string;
  siteId: string;
  sortBy: OrderSortKey;
}

export const INITIAL_ORDER_FILTERS: OrderFilterState = {
  search: '',
  status: 'all',
  datePreset: 'all',
  dateFrom: '',
  dateTo: '',
  customerId: 'all',
  siteId: 'all',
  sortBy: 'newest',
};

export interface StatusMeta {
  label: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotClass: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  draft: {
    label: 'Draft',
    bgClass: 'bg-[#F2F4F7]',
    textClass: 'text-[#344054]',
    borderClass: 'border-[#E4E7EC]',
    dotClass: 'bg-[#667085]',
  },
  pending: {
    label: 'Pending',
    bgClass: 'bg-[#FFFAEB]',
    textClass: 'text-[#B54708]',
    borderClass: 'border-[#FEDF89]',
    dotClass: 'bg-[#F79009]',
  },
  accepted: {
    label: 'Accepted',
    bgClass: 'bg-[#EFF8FF]',
    textClass: 'text-[#175CD3]',
    borderClass: 'border-[#B2DDFF]',
    dotClass: 'bg-[#2E90FA]',
  },
  processing: {
    label: 'Processing',
    bgClass: 'bg-[#F4F3FF]',
    textClass: 'text-[#5925DC]',
    borderClass: 'border-[#D9D6FE]',
    dotClass: 'bg-[#7A5AF8]',
  },
  partially_delivered: {
    label: 'Partial Delivery',
    bgClass: 'bg-[#EEF4FF]',
    textClass: 'text-[#3538CD]',
    borderClass: 'border-[#C7D7FE]',
    dotClass: 'bg-[#444CE7]',
  },
  delivered: {
    label: 'Delivered',
    bgClass: 'bg-[#ECFDF3]',
    textClass: 'text-[#067647]',
    borderClass: 'border-[#ABEFC6]',
    dotClass: 'bg-[#17B26A]',
  },
  rejected: {
    label: 'Rejected',
    bgClass: 'bg-[#FEF3F2]',
    textClass: 'text-[#B42318]',
    borderClass: 'border-[#FECDCA]',
    dotClass: 'bg-[#F04438]',
  },
  cancelled: {
    label: 'Cancelled',
    bgClass: 'bg-[#FEF3F2]',
    textClass: 'text-[#B42318]',
    borderClass: 'border-[#FECDCA]',
    dotClass: 'bg-[#F04438]',
  },
  closed: {
    label: 'Closed',
    bgClass: 'bg-[#F2F4F7]',
    textClass: 'text-[#344054]',
    borderClass: 'border-[#E4E7EC]',
    dotClass: 'bg-[#667085]',
  },
};

export function getLocalDateISO(offsetDays = 0): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offsetDays);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getDateRangeForPreset(preset: DatePreset, customFrom: string, customTo: string): { from: string; to: string } {
  if (preset === 'today') {
    const t = getLocalDateISO(0);
    return { from: t, to: t };
  }
  if (preset === 'tomorrow') {
    const t = getLocalDateISO(1);
    return { from: t, to: t };
  }
  if (preset === 'yesterday') {
    const y = getLocalDateISO(-1);
    return { from: y, to: y };
  }
  if (preset === 'this_week') {
    const now = new Date();
    const day = now.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const from = getLocalDateISO(diffToMon);
    const to = getLocalDateISO(diffToMon + 6);
    return { from, to };
  }
  if (preset === 'this_month') {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const lastDay = new Date(yyyy, now.getMonth() + 1, 0).getDate();
    return { from: `${yyyy}-${mm}-01`, to: `${yyyy}-${mm}-${String(lastDay).padStart(2, '0')}` };
  }
  if (preset === 'custom') {
    return { from: customFrom, to: customTo };
  }
  return { from: '', to: '' };
}

export function formatDeliveryDateSmart(dateStr: string, status: OrderStatus): {
  label: string;
  tag: 'today' | 'tomorrow' | 'overdue' | null;
  tagLabel: string | null;
} {
  const clean = (dateStr || '').slice(0, 10);
  const formatted = formatDateIN(clean);
  if (!clean) return { label: formatted, tag: null, tagLabel: null };

  const today = getLocalDateISO(0);
  const tomorrow = getLocalDateISO(1);
  const isCompleted = status === 'delivered' || status === 'cancelled' || status === 'rejected' || status === 'closed';

  if (clean === today) {
    return { label: formatted, tag: 'today', tagLabel: 'Today' };
  }
  if (clean === tomorrow) {
    return { label: formatted, tag: 'tomorrow', tagLabel: 'Tomorrow' };
  }
  if (!isCompleted && clean < today) {
    return { label: formatted, tag: 'overdue', tagLabel: 'Overdue' };
  }
  return { label: formatted, tag: null, tagLabel: null };
}

export function countActiveFilters(filters: OrderFilterState): number {
  let count = 0;
  if (filters.datePreset !== 'all') count += 1;
  if (filters.customerId !== 'all') count += 1;
  if (filters.siteId !== 'all') count += 1;
  if (filters.sortBy !== 'newest') count += 1;
  return count;
}

export function getNextActionLabel(status: OrderStatus): string {
  if (status === 'pending') return 'Review Order';
  return 'View Details';
}

export function exportOrdersToCsv(
  rows: Order[],
  customerNameById: Map<string, string>,
  siteNameById: Map<string, string>
): void {
  const headers = ['Order ID', 'Customer', 'Site', 'Order Date', 'Delivery Date', 'Items', 'Amount (INR)', 'Status'];
  const escape = (v: string | number) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csvLines = [
    headers.join(','),
    ...rows.map((o) =>
      [
        o.order_number,
        customerNameById.get(o.customer_id) ?? '',
        siteNameById.get(o.site_id) ?? '',
        o.order_date,
        o.delivery_date,
        o.items.length,
        o.total_amount.toFixed(2),
        ORDER_STATUS_META[o.status]?.label ?? o.status,
      ]
        .map(escape)
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `supplysarthi-orders-${getLocalDateISO(0)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
