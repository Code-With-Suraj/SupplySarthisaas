import type { ReactNode } from 'react';
import { PageBreadcrumbs, type BreadcrumbItem } from './PageBreadcrumbs';

export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumbs,
  actions,
  meta,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <section className="border-b border-[#E2E8F0] bg-gradient-to-b from-[#F0FDF4] via-white to-white">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {breadcrumbs && <PageBreadcrumbs items={breadcrumbs} />}
        <div className="max-w-3xl">
          {eyebrow && (
            <p className="inline-flex items-center rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#14532D] mb-3">
              {eyebrow}
            </p>
          )}
          <h1 className="font-display text-[clamp(1.85rem,3.6vw,2.75rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            {title}
          </h1>
          <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#475569]">
            {description}
          </p>
          {meta && <div className="mt-4">{meta}</div>}
          {actions && <div className="mt-6 flex flex-wrap gap-3">{actions}</div>}
        </div>
      </div>
    </section>
  );
}

