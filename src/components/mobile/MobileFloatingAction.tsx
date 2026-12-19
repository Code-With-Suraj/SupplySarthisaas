import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMobileKeyboard } from '@/hooks/useMobileKeyboard';
import { MobileBottomSheet } from './MobileBottomSheet';
import { cn } from '@/utils/cn';

export interface QuickActionItem {
  label: string;
  description?: string;
  icon: LucideIcon;
  to?: string;
  onClick?: () => void;
}

export function MobileFloatingAction({
  actions,
  label = 'Quick create',
  directAction,
  className,
}: {
  actions: QuickActionItem[];
  label?: string;
  directAction?: () => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { isKeyboardOpen } = useMobileKeyboard();

  if (isKeyboardOpen || (actions.length === 0 && !directAction)) return null;

  const handlePress = () => {
    if (directAction) {
      directAction();
      return;
    }
    if (actions.length === 1) {
      const single = actions[0];
      if (single.onClick) single.onClick();
      else if (single.to) navigate(single.to);
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={handlePress}
        className={cn(
          'fixed right-4 bottom-mobile-nav z-30 w-14 h-14 rounded-2xl bg-[#15803D] text-white shadow-[0_6px_20px_rgba(21,128,61,0.35)] hover:bg-[#14532D] flex items-center justify-center touch-press no-print',
          className
        )}
      >
        <Plus className="w-6 h-6" strokeWidth={2.4} />
      </button>

      <MobileBottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Quick Actions"
        subtitle="Create a new transaction or record"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (action.onClick) action.onClick();
                  else if (action.to) navigate(action.to);
                }}
                className="flex flex-col items-start gap-2 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-emerald-50 hover:border-emerald-200 p-3.5 text-left transition-colors touch-press"
              >
                <span className="w-10 h-10 rounded-xl bg-white border border-[#E2E8F0] text-[#15803D] flex items-center justify-center shadow-sm">
                  <Icon className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#0F172A] leading-tight">{action.label}</p>
                  {action.description && (
                    <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">{action.description}</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>
    </>
  );
}

