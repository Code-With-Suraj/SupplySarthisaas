import { Minus, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';

export function MobileQuantityInput({
  value,
  onChange,
  step = 1,
  min = 0,
  unit,
  label,
  className,
}: {
  value: number;
  onChange: (next: number) => void;
  step?: number;
  min?: number;
  unit?: string;
  label?: string;
  className?: string;
}) {
  const safeValue = Number.isFinite(value) ? value : 0;

  const adjust = (delta: number) => {
    const next = Math.max(min, Number((safeValue + delta).toFixed(4)));
    onChange(next);
  };

  return (
    <div className={cn('inline-flex items-center rounded-xl border border-[#E2E8F0] bg-white overflow-hidden', className)}>
      <button
        type="button"
        aria-label={label ? `Decrease ${label}` : 'Decrease quantity'}
        onClick={() => adjust(-step)}
        disabled={safeValue <= min}
        className="w-10 h-10 inline-flex items-center justify-center text-[#15803D] hover:bg-emerald-50 disabled:opacity-35 transition-colors touch-press"
      >
        <Minus className="w-4 h-4" />
      </button>
      <div className="flex items-center border-x border-[#E2E8F0] px-1">
        <input
          type="number"
          inputMode="decimal"
          step="any"
          min={min}
          aria-label={label || 'Quantity'}
          value={safeValue === 0 ? '' : safeValue}
          onChange={(e) => {
            const parsed = parseFloat(e.target.value);
            if (e.target.value === '' || Number.isNaN(parsed)) {
              onChange(0);
              return;
            }
            onChange(Math.max(min, Number(parsed.toFixed(4))));
          }}
          placeholder="0"
          className="w-14 h-10 text-center text-sm font-semibold text-[#0F172A] tabular-nums focus:outline-none bg-transparent"
        />
        {unit && <span className="text-[10px] font-medium text-[#64748B] pr-1">{unit}</span>}
      </div>
      <button
        type="button"
        aria-label={label ? `Increase ${label}` : 'Increase quantity'}
        onClick={() => adjust(step)}
        className="w-10 h-10 inline-flex items-center justify-center text-[#15803D] hover:bg-emerald-50 transition-colors touch-press"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

