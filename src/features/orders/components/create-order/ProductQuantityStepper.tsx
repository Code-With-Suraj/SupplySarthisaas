import { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';

interface ProductQuantityStepperProps {
  productName: string;
  quantity: number;
  increment: number;
  minQty?: number;
  onChange: (nextQty: number) => void;
  compact?: boolean;
}

function roundQty(val: number): number {
  return Math.round(val * 1000) / 1000;
}

export function ProductQuantityStepper({
  productName,
  quantity,
  increment,
  minQty = 0,
  onChange,
  compact = false,
}: ProductQuantityStepperProps) {
  const step = increment > 0 ? increment : 1;
  const [draft, setDraft] = useState(quantity > 0 ? String(quantity) : '');
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(quantity > 0 ? String(quantity) : '');
    }
  }, [quantity, focused]);

  if (quantity <= 0) {
    return (
      <button
        type="button"
        aria-label={`Add ${productName}`}
        onClick={() => onChange(roundQty(minQty > 0 ? minQty : step))}
        className={cn(
          'inline-flex items-center justify-center gap-1 rounded-lg border border-[#167A45] bg-white text-[#167A45] font-semibold transition-colors hover:bg-[#ECFDF3] active:bg-[#D1FADF] shrink-0',
          compact ? 'h-9 px-3 text-xs' : 'h-9 px-3.5 text-xs'
        )}
      >
        <Plus className="w-3.5 h-3.5" /> Add
      </button>
    );
  }

  const handleDecrease = () => {
    const next = roundQty(quantity - step);
    if (next <= 0 || (minQty > 0 && next < minQty)) {
      onChange(0);
    } else {
      onChange(next);
    }
  };

  const handleIncrease = () => {
    onChange(roundQty(quantity + step));
  };

  const handleInputChange = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '') {
      // Allow temporary empty input while typing without deleting the row
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onChange(roundQty(parsed));
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (draft.trim() === '') {
      setDraft(quantity > 0 ? String(quantity) : '');
      return;
    }
    const parsed = Number(draft);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      onChange(0);
      setDraft('');
      return;
    }
    const normalized = roundQty(parsed);
    onChange(normalized);
    setDraft(String(normalized));
  };

  return (
    <div className="inline-flex items-center gap-1 shrink-0" role="group" aria-label={`Quantity for ${productName}`}>
      <button
        type="button"
        aria-label={`Decrease quantity of ${productName}`}
        onClick={handleDecrease}
        className={cn(
          'rounded-lg border border-[#E4E7EC] bg-white text-[#344054] flex items-center justify-center hover:bg-[#F2F4F7] active:bg-[#E4E7EC] transition-colors',
          compact ? 'w-9 h-9' : 'w-9 h-9'
        )}
      >
        <Minus className="w-3.5 h-3.5" />
      </button>
      <input
        type="text"
        inputMode="decimal"
        aria-label={`Quantity input for ${productName}`}
        value={draft}
        onFocus={(e) => {
          setFocused(true);
          e.currentTarget.select();
        }}
        onBlur={handleBlur}
        onChange={(e) => handleInputChange(e.target.value)}
        className={cn(
          'text-center rounded-lg border border-[#E4E7EC] bg-white font-semibold text-[#101828] tabular-nums focus:outline-none focus:border-[#167A45] focus:ring-2 focus:ring-[#ECFDF3]',
          compact ? 'w-14 h-9 text-sm' : 'w-16 h-9 text-sm'
        )}
      />
      <button
        type="button"
        aria-label={`Increase quantity of ${productName}`}
        onClick={handleIncrease}
        className={cn(
          'rounded-lg bg-[#167A45] text-white flex items-center justify-center hover:bg-[#116338] active:bg-[#0E522E] transition-colors',
          compact ? 'w-9 h-9' : 'w-9 h-9'
        )}
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
