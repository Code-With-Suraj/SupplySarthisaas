import React from 'react';
import { cn } from '@/utils/cn';

export function MobileStickyActions({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'sticky bottom-0 z-20 -mx-4 px-4 pt-3 pb-safe bg-white/95 backdrop-blur-sm border-t border-[#E2E8F0] shadow-[0_-4px_12px_rgba(15,23,42,0.05)]',
        className
      )}
    >
      <div className="pb-3">{children}</div>
    </div>
  );
}

export function MobileSkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 space-y-3 animate-pulse" aria-hidden="true">
      <div className="flex items-center justify-between gap-3">
        <div className="h-4 bg-slate-200 rounded w-1/2" />
        <div className="h-5 bg-slate-200 rounded-full w-16" />
      </div>
      {Array.from({ length: lines }).map((_, idx) => (
        <div key={idx} className={cn('h-3 bg-slate-100 rounded', idx === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

export function MobileErrorState({
  title = 'Something went wrong',
  description = 'Unable to load this section. Please check your connection and try again.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50/60 p-5 text-center space-y-2">
      <h3 className="text-sm font-semibold text-[#991B1B]">{title}</h3>
      <p className="text-xs text-[#7F1D1D] max-w-sm mx-auto">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 h-10 px-4 rounded-xl bg-[#DC2626] text-white text-xs font-semibold hover:bg-red-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}

