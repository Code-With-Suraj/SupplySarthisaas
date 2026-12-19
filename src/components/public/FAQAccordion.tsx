import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface FAQEntry {
  question: string;
  answer: string;
}

export function FAQAccordion({
  items,
  idPrefix = 'faq',
}: {
  items: FAQEntry[];
  idPrefix?: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        const triggerId = `${idPrefix}-trigger-${idx}`;
        const panelId = `${idPrefix}-panel-${idx}`;
        return (
          <div key={item.question}>
            <button
              id={triggerId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#F8FAFC] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#15803D]"
            >
              <span className="text-sm font-semibold text-[#0F172A]">{item.question}</span>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-[#475569] transition-transform duration-200',
                  isOpen && 'rotate-180 text-[#15803D]'
                )}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                className="px-5 pb-4 text-sm leading-relaxed text-[#475569]"
              >
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

