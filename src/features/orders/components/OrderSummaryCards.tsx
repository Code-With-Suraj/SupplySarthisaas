import { ClipboardList, Clock, IndianRupee, Truck } from 'lucide-react';
import { formatINR } from '@/utils/formatters';
import { cn } from '@/utils/cn';

interface OrderSummaryCardsProps {
  totalOrders: number;
  pendingOrders: number;
  todaysDeliveries: number;
  orderValue: number;
  activeCard: 'all' | 'pending' | 'today' | null;
  onSelectCard: (card: 'all' | 'pending' | 'today') => void;
}

export function OrderSummaryCards({
  totalOrders,
  pendingOrders,
  todaysDeliveries,
  orderValue,
  activeCard,
  onSelectCard,
}: OrderSummaryCardsProps) {
  const cards = [
    {
      key: 'all' as const,
      label: 'Total Orders',
      value: String(totalOrders),
      caption: 'All business orders',
      icon: ClipboardList,
      iconBg: 'bg-[#F2F4F7] text-[#344054]',
      activeBorder: 'border-[#167A45] ring-1 ring-[#167A45]/20',
      interactive: true,
    },
    {
      key: 'pending' as const,
      label: 'Pending Orders',
      value: String(pendingOrders),
      caption: pendingOrders > 0 ? 'Needs review' : 'All caught up',
      icon: Clock,
      iconBg: pendingOrders > 0 ? 'bg-[#FFFAEB] text-[#B54708]' : 'bg-[#F2F4F7] text-[#667085]',
      activeBorder: 'border-[#F79009] ring-1 ring-[#F79009]/25',
      interactive: true,
    },
    {
      key: 'today' as const,
      label: "Today's Deliveries",
      value: String(todaysDeliveries),
      caption: 'Scheduled for today',
      icon: Truck,
      iconBg: 'bg-[#EFF8FF] text-[#175CD3]',
      activeBorder: 'border-[#2E90FA] ring-1 ring-[#2E90FA]/25',
      interactive: true,
    },
    {
      key: 'value' as const,
      label: 'Order Value',
      value: formatINR(orderValue),
      caption: 'Matching orders total',
      icon: IndianRupee,
      iconBg: 'bg-[#ECFDF3] text-[#167A45]',
      activeBorder: '',
      interactive: false,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        const isActive = c.interactive && activeCard === c.key;
        const cardKey = c.key;
        if (cardKey === 'value') {
          return (
            <div
              key={cardKey}
              className="rounded-xl border border-[#E4E7EC] bg-white p-3 sm:p-4 flex flex-col justify-between min-w-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-medium text-[#475467] truncate">{c.label}</span>
                <span className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', c.iconBg)}>
                  <Icon className="w-3.5 h-3.5" />
                </span>
              </div>
              <p className="mt-2 text-base sm:text-xl font-semibold text-[#101828] tabular-nums tracking-tight truncate">
                {c.value}
              </p>
              <p className="mt-0.5 text-[11px] text-[#667085] truncate hidden sm:block">{c.caption}</p>
            </div>
          );
        }
        return (
          <button
            key={cardKey}
            type="button"
            onClick={() => onSelectCard(cardKey)}
            className={cn(
              'text-left rounded-xl border bg-white p-3 sm:p-4 transition-all hover:border-[#D0D5DD] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#167A45] min-w-0',
              isActive ? c.activeBorder : 'border-[#E4E7EC]'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] sm:text-xs font-medium text-[#475467] truncate">{c.label}</span>
              <span className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', c.iconBg)}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 text-base sm:text-xl font-semibold text-[#101828] tabular-nums tracking-tight truncate">
              {c.value}
            </p>
            <p className="mt-0.5 text-[11px] text-[#667085] truncate hidden sm:block">{c.caption}</p>
          </button>
        );
      })}
    </div>
  );
}
