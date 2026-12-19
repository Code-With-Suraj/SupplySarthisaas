import React from 'react';
import { cn } from '@/utils/cn';

export interface MobileDataField {
  label: string;
  value: React.ReactNode;
  fullWidth?: boolean;
}

export function MobileDataCard({
  title,
  subtitle,
  badge,
  amount,
  amountLabel,
  fields = [],
  actions,
  onClick,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  amount?: React.ReactNode;
  amountLabel?: string;
  fields?: MobileDataField[];
  actions?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <article
      onClick={onClick}
      className={cn(
        'bg-white border border-[#E2E8F0] rounded-2xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
        onClick && 'cursor-pointer touch-press hover:border-emerald-200',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[15px] font-semibold text-[#0F172A] leading-snug break-words">{title}</h3>
            {badge}
          </div>
          {subtitle && <p className="text-xs text-[#64748B] mt-0.5 break-words">{subtitle}</p>}
        </div>
        {amount !== undefined && (
          <div className="text-right shrink-0">
            {amountLabel && <p className="text-[10px] font-medium text-[#64748B] uppercase tracking-wide">{amountLabel}</p>}
            <p className="text-base font-bold text-[#0F172A] tabular-nums">{amount}</p>
          </div>
        )}
      </div>

      {fields.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 mt-3 pt-3 border-t border-[#F1F5F9]">
          {fields.map((field, idx) => (
            <div key={`${field.label}-${idx}`} className={field.fullWidth ? 'col-span-2' : ''}>
              <dt className="text-[10px] font-medium uppercase tracking-wide text-[#64748B]">{field.label}</dt>
              <dd className="text-xs font-medium text-[#0F172A] mt-0.5 break-words">{field.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {actions && (
        <div
          className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-[#F1F5F9]"
          onClick={(e) => e.stopPropagation()}
        >
          {actions}
        </div>
      )}
    </article>
  );
}

