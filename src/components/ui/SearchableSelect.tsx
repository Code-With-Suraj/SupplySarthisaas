import { useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableSelectProps {
  value: string;
  options: SearchableOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  ariaLabel?: string;
  icon?: LucideIcon;
  variant?: 'default' | 'emerald' | 'hero';
  className?: string;
  dropdownAlign?: 'left' | 'right';
}

export function SearchableSelect({
  value,
  options,
  onChange,
  placeholder = 'Select...',
  searchPlaceholder = 'Search...',
  emptyText = 'No matches found',
  ariaLabel,
  icon: Icon,
  variant = 'default',
  className,
  dropdownAlign = 'left',
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.sublabel ? o.sublabel.toLowerCase().includes(q) : false)
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
      window.clearTimeout(t);
    };
  }, [open]);

  const triggerStyles =
    variant === 'emerald'
      ? 'bg-emerald-50 border-emerald-200 text-[#14532D] hover:bg-emerald-100/70'
      : variant === 'hero'
      ? 'bg-white border-white/80 text-[#0F172A] hover:bg-[#F8FAFC] shadow-sm'
      : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]';

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'w-full h-9 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D]',
          triggerStyles
        )}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {Icon && (
            <Icon
              className={cn(
                'w-3.5 h-3.5 shrink-0',
                variant === 'emerald' ? 'text-[#15803D]' : 'text-[#64748B]'
              )}
            />
          )}
          <span className="truncate">{selected?.label ?? placeholder}</span>
        </span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 shrink-0 text-[#64748B] transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            'absolute z-50 mt-1.5 w-64 sm:w-72 rounded-xl border border-[#E2E8F0] bg-white shadow-xl overflow-hidden',
            dropdownAlign === 'right' ? 'right-0' : 'left-0'
          )}
        >
          <div className="p-2 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-8 pl-8 pr-7 rounded-lg border border-[#E2E8F0] bg-white text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#15803D]"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <ul className="max-h-60 overflow-y-auto py-1 divide-y divide-[#F1F5F9]">
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-[#64748B]">{emptyText}</li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={cn(
                        'w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors',
                        isSelected
                          ? 'bg-[#F0FDF4] text-[#14532D]'
                          : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold truncate">{opt.label}</span>
                        {opt.sublabel && (
                          <span className="block text-[11px] text-[#64748B] truncate">
                            {opt.sublabel}
                          </span>
                        )}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

