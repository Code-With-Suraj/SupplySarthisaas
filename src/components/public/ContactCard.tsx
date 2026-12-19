import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export function ContactCard({
  icon: Icon,
  title,
  value,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  value?: string;
  description?: string;
  action: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-sm hover:border-[#BBF7D0] transition-colors',
        className
      )}
    >
      <div>
        <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-base font-bold text-[#0F172A]">{title}</h2>
        {value && (
          <p className="mt-1 text-sm font-semibold text-[#14532D] break-all">{value}</p>
        )}
        {description && (
          <p className="mt-2 text-xs leading-relaxed text-[#475569]">{description}</p>
        )}
      </div>
      <div className="mt-5 pt-3 border-t border-[#F1F5F9]">{action}</div>
    </div>
  );
}

