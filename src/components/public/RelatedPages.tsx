import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export interface RelatedPageItem {
  title: string;
  description: string;
  to: string;
}

export function RelatedPages({
  heading = 'Related Pages',
  items,
}: {
  heading?: string;
  items: RelatedPageItem[];
}) {
  return (
    <section className="mt-10 pt-8 border-t border-[#E2E8F0]">
      <h2 className="text-base font-bold text-[#0F172A] mb-4">{heading}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group rounded-xl border border-[#E2E8F0] bg-white p-4 hover:border-[#15803D] transition-colors flex flex-col justify-between"
          >
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] group-hover:text-[#15803D] transition-colors">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">{item.description}</p>
            </div>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
              View page <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

