import { Building2, FileCode2, FileSpreadsheet, IndianRupee, ShoppingBag } from 'lucide-react';
import { CREDIBILITY_ITEMS } from '../data/marketingContent';

const ICONS = [Building2, FileSpreadsheet, ShoppingBag, IndianRupee, FileCode2];

export function CredibilityStrip() {
  return (
    <section
      aria-label="Core platform capabilities"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-5"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {CREDIBILITY_ITEMS.map((label, idx) => {
            const Icon = ICONS[idx] ?? Building2;
            return (
              <li
                key={label}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#475569]"
              >
                <Icon className="h-4 w-4 text-[#15803D] shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

