import React from 'react';
import { cn } from '@/utils/cn';

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]', className)}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-[#E2E8F0]">
      <div>
        <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
        {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant = 'primary', size = 'md', className, children, ...props }: ButtonProps) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-[#15803D] text-white hover:bg-[#14532D] focus:ring-2 focus:ring-[#22C55E]/40',
    secondary: 'bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0]',
    outline: 'bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]',
    danger: 'bg-[#DC2626] text-white hover:bg-red-700',
    ghost: 'bg-transparent text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
  };
  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3 text-xs rounded-md',
    md: 'h-9 px-4 text-sm rounded-lg',
    lg: 'h-11 px-5 text-sm rounded-lg',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none focus:outline-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function Badge({ variant = 'default', className, children }: { variant?: BadgeVariant; className?: string; children: React.ReactNode }) {
  const styles: Record<BadgeVariant, string> = {
    default: 'bg-emerald-50 text-[#15803D] border-emerald-200',
    success: 'bg-green-50 text-[#16A34A] border-green-200',
    warning: 'bg-amber-50 text-[#D97706] border-amber-200',
    danger: 'bg-red-50 text-[#DC2626] border-red-200',
    info: 'bg-blue-50 text-[#2563EB] border-blue-200',
    neutral: 'bg-slate-100 text-[#64748B] border-slate-200',
  };
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border capitalize', styles[variant], className)}>
      {children}
    </span>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#22C55E]/20 disabled:bg-slate-50',
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'w-full h-9 px-3 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#22C55E]/20',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Label({ className, children, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={cn('block text-xs font-medium text-[#334155] mb-1', className)} {...props}>
      {children}
    </label>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  onClick?: () => void;
}) {
  const toneBorder = {
    default: 'border-l-[#15803D]',
    success: 'border-l-[#16A34A]',
    warning: 'border-l-[#D97706]',
    danger: 'border-l-[#DC2626]',
    info: 'border-l-[#2563EB]',
  }[tone];

  return (
    <div
      onClick={onClick}
      className={cn(
        'bg-white border border-[#E2E8F0] border-l-4 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-shadow',
        toneBorder,
        onClick && 'cursor-pointer hover:shadow-md'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-[#64748B]">{label}</p>
          <p className="text-xl font-bold text-[#0F172A] mt-1 tabular-nums">{value}</p>
          {sub && <p className="text-[11px] text-[#64748B] mt-1">{sub}</p>}
        </div>
        {icon && <div className="p-2 rounded-lg bg-[#F8FAFC] text-[#15803D]">{icon}</div>}
      </div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-[1px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          'bg-white rounded-t-2xl sm:rounded-xl border border-[#E2E8F0] shadow-xl w-full max-h-[92dvh] sm:max-h-[90vh] flex flex-col animate-sheet-up sm:animate-none',
          maxWidth
        )}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div className="flex items-center justify-between px-4 sm:px-5 pt-2 pb-3 sm:py-4 border-b border-[#E2E8F0] shrink-0">
          <h3 className="text-base font-semibold text-[#0F172A] truncate pr-2">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="touch-target inline-flex items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-xl leading-none -mr-2"
          >
            ×
          </button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain pb-safe">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      {icon && <div className="p-3 rounded-full bg-emerald-50 text-[#15803D] mb-3">{icon}</div>}
      <h4 className="text-sm font-semibold text-[#0F172A]">{title}</h4>
      <p className="text-xs text-[#64748B] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

