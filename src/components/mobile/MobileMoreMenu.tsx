import type { LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, LogOut, Share } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { cn } from '@/utils/cn';
import { MobileBottomSheet } from './MobileBottomSheet';
import { MobileSearchBar } from './MobileSearchBar';

export interface MoreMenuItem {
  to: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  badge?: string;
}

export interface MoreMenuGroup {
  label: string;
  items: MoreMenuItem[];
}

export function MobileMoreMenu({
  open,
  onClose,
  groups,
  userName,
  roleLabel,
  businessName,
  onLogout,
}: {
  open: boolean;
  onClose: () => void;
  groups: MoreMenuGroup[];
  userName?: string;
  roleLabel?: string;
  businessName?: string;
  onLogout: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [showIosSteps, setShowIosSteps] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const { canPrompt, isIOS, isInstalled, promptInstall } = usePwaInstall();

  const toggleGroup = (label: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            (item.description ?? '').toLowerCase().includes(q) ||
            group.label.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, query]);

  const handleNavigate = (to: string) => {
    setQuery('');
    onClose();
    navigate(to);
  };

  return (
    <MobileBottomSheet
      open={open}
      onClose={() => {
        setQuery('');
        setShowIosSteps(false);
        onClose();
      }}
      title={businessName || 'All Modules'}
      subtitle={userName ? `${userName}${roleLabel ? ` • ${roleLabel}` : ''}` : undefined}
      maxHeightClass="max-h-[90dvh]"
    >
      <div className="space-y-4">
        <MobileSearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search modules (e.g. GST, Tally, Stock)..."
        />

        {filteredGroups.length === 0 ? (
          <p className="text-center text-xs text-[#64748B] py-6">No matching modules found.</p>
        ) : (
          filteredGroups.map((group) => {
            const isExpanded = Boolean(query.trim()) || !collapsedGroups[group.label];
            return (
              <section key={group.label} className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  aria-expanded={isExpanded}
                  className="w-full flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#64748B] hover:text-[#0F172A] px-1 py-0.5 rounded-md transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <span>{group.label}</span>
                    {!isExpanded && (
                      <span className="text-[10px] font-bold px-1.5 py-0 rounded-full bg-[#F1F5F9] text-[#64748B]">
                        {group.items.length}
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 text-[#94A3B8] transition-transform duration-200',
                      isExpanded ? 'rotate-0' : '-rotate-90'
                    )}
                  />
                </button>
                {isExpanded && (
                  <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl divide-y divide-[#E2E8F0] overflow-hidden">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.to}
                          type="button"
                          onClick={() => handleNavigate(item.to)}
                          className="w-full flex items-center gap-3 px-3.5 py-3 text-left bg-white hover:bg-emerald-50/50 transition-colors touch-press"
                        >
                          <span className="w-9 h-9 rounded-xl bg-emerald-50 text-[#15803D] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-[#0F172A] truncate">{item.label}</span>
                              {item.badge && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-[#D97706] border border-amber-200">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p className="text-[11px] text-[#64748B] truncate">{item.description}</p>
                            )}
                          </div>
                          <ChevronRight className="w-4 h-4 text-[#94A3B8] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        )}

        {!isInstalled && (canPrompt || isIOS) && (
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] px-1">
              App Installation
            </h3>
            <button
              type="button"
              onClick={() => {
                if (canPrompt) void promptInstall();
                else setShowIosSteps((v) => !v);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl border border-emerald-200 bg-[#F0FDF4] text-left touch-press"
            >
              <span className="w-9 h-9 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0">
                <Download className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#052E16]">Install SupplySarthi</p>
                <p className="text-[11px] text-[#14532D]">
                  {canPrompt ? 'Add app icon to your home screen' : 'View Safari Add to Home Screen steps'}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#15803D]" />
            </button>
            {showIosSteps && (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#334155] space-y-1">
                <p>
                  1. Tap <strong className="inline-flex items-center gap-1"><Share className="w-3 h-3" /> Share</strong> in Safari.
                </p>
                <p>2. Select <strong>Add to Home Screen</strong>.</p>
                <p>3. Tap <strong>Add</strong> to install.</p>
              </div>
            )}
          </section>
        )}

        <button
          type="button"
          onClick={() => {
            setQuery('');
            onClose();
            onLogout();
          }}
          className="w-full flex items-center justify-center gap-2 h-11 rounded-xl border border-red-200 bg-red-50 text-[#DC2626] text-sm font-semibold hover:bg-red-100 transition-colors touch-press"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </MobileBottomSheet>
  );
}

