import { Search, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export function MobileSearchBar({
  value,
  onChange,
  placeholder = 'Search...',
  resultCount,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  resultCount?: number;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1', className)}>
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 pointer-events-none" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full h-11 pl-10 pr-10 text-sm bg-white border border-[#E2E8F0] rounded-xl text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#22C55E]/20"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange('')}
            className="touch-target absolute right-0 inline-flex items-center justify-center text-[#64748B] hover:text-[#0F172A]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {typeof resultCount === 'number' && value.trim().length > 0 && (
        <p className="text-[11px] text-[#64748B] px-1">
          {resultCount} {resultCount === 1 ? 'result' : 'results'} found
        </p>
      )}
    </div>
  );
}

