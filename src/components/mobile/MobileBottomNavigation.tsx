import type { LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useMobileKeyboard } from '@/hooks/useMobileKeyboard';
import { cn } from '@/utils/cn';

export interface BottomNavItem {
  to?: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: number;
  onClick?: () => void;
  active?: boolean;
}

export function MobileBottomNavigation({
  items,
  className,
}: {
  items: BottomNavItem[];
  className?: string;
}) {
  const { isKeyboardOpen } = useMobileKeyboard();

  if (isKeyboardOpen) return null;

  return (
    <nav
      aria-label="Mobile navigation"
      className={cn(
        'fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] pb-safe no-print',
        className
      )}
    >
      <div
        className="grid h-16 max-w-2xl mx-auto"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const badge =
            item.badge && item.badge > 0 ? (
              <span className="absolute top-1 right-[calc(50%-18px)] min-w-[16px] h-4 px-1 rounded-full bg-[#DC2626] text-white text-[9px] font-bold flex items-center justify-center leading-none">
                {item.badge > 99 ? '99+' : item.badge}
              </span>
            ) : null;

          if (item.onClick) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                aria-pressed={item.active}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors touch-press',
                  item.active ? 'text-[#15803D]' : 'text-[#64748B]'
                )}
              >
                <span
                  className={cn(
                    'flex items-center justify-center w-10 h-7 rounded-full transition-colors',
                    item.active && 'bg-emerald-50'
                  )}
                >
                  <Icon className="w-5 h-5" strokeWidth={item.active ? 2.4 : 1.9} />
                </span>
                {badge}
                <span className="truncate max-w-full px-1">{item.label}</span>
              </button>
            );
          }

          return (
            <NavLink
              key={item.to ?? item.label}
              to={item.to ?? '/'}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors touch-press',
                  isActive ? 'text-[#15803D]' : 'text-[#64748B]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex items-center justify-center w-10 h-7 rounded-full transition-colors',
                      isActive && 'bg-emerald-50'
                    )}
                  >
                    <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
                  </span>
                  {badge}
                  <span className="truncate max-w-full px-1">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

