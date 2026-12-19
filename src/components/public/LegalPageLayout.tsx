import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ChevronDown, List } from 'lucide-react';
import { PublicPageLayout } from './PublicPageLayout';
import { PageHero } from './PageHero';
import { PageSEO } from './PageSEO';
import { LastUpdatedDate } from './ContactButtons';
import { SupportContactBlock } from './SupportContactBlock';
import type { SupportEmailSubjectKey } from '@/utils/contactLinks';
import { cn } from '@/utils/cn';

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  note?: string;
}

const LEGAL_NAV_LINKS = [
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms-and-conditions', label: 'Terms & Conditions' },
  { to: '/refund-policy', label: 'Refund & Cancellation' },
  { to: '/service-delivery', label: 'Service Delivery' },
  { to: '/cookie-policy', label: 'Cookie & Storage Policy' },
  { to: '/security', label: 'Security' },
  { to: '/data-deletion', label: 'Data Deletion' },
  { to: '/account-deletion', label: 'Account Deletion' },
  { to: '/disclaimer', label: 'Disclaimer' },
  { to: '/acceptable-use', label: 'Acceptable Use' },
  { to: '/grievance', label: 'Grievance' },
];

export function LegalPageLayout({
  title,
  description,
  path,
  lastUpdated,
  reviewNotice,
  sections,
  emailSubjectKey = 'privacy',
  extraContent,
  noindex = false,
}: {
  title: string;
  description: string;
  path: string;
  lastUpdated: string;
  reviewNotice?: string;
  sections: LegalSection[];
  emailSubjectKey?: SupportEmailSubjectKey;
  extraContent?: ReactNode;
  noindex?: boolean;
}) {
  const [tocOpen, setTocOpen] = useState(false);

  return (
    <PublicPageLayout>
      <PageSEO
        title={title}
        description={description}
        path={path}
        noindex={noindex}
      />

      <PageHero
        eyebrow="Legal & Policy Documentation"
        title={title}
        description={description}
        breadcrumbs={[{ label: title }]}
        meta={<LastUpdatedDate date={lastUpdated} />}
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        {reviewNotice && (
          <div
            role="note"
            className="mb-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">{reviewNotice}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Table of Contents */}
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-20 space-y-4">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <button
                  type="button"
                  onClick={() => setTocOpen((v) => !v)}
                  aria-expanded={tocOpen}
                  className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wider text-[#0F172A] lg:pointer-events-none"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <List className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                    On This Page
                  </span>
                  <ChevronDown
                    className={cn('h-4 w-4 transition-transform lg:hidden', tocOpen && 'rotate-180')}
                    aria-hidden="true"
                  />
                </button>
                <nav
                  aria-label="Table of contents"
                  className={cn('mt-3 space-y-1.5', tocOpen ? 'block' : 'hidden lg:block')}
                >
                  {sections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      onClick={() => setTocOpen(false)}
                      className="block rounded-md px-2 py-1 text-xs text-[#475569] hover:bg-white hover:text-[#15803D] transition-colors"
                    >
                      {section.heading}
                    </a>
                  ))}
                </nav>
              </div>

              <div className="hidden lg:block rounded-xl border border-[#E2E8F0] bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2.5">
                  All Policies
                </p>
                <ul className="space-y-1.5 text-xs">
                  {LEGAL_NAV_LINKS.map((link) => (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        className={cn(
                          'block rounded-md px-2 py-1 transition-colors',
                          link.to === path
                            ? 'bg-[#F0FDF4] font-semibold text-[#15803D]'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        )}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>

          {/* Document Body */}
          <article className="lg:col-span-9 space-y-8">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 space-y-8">
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 space-y-3 border-b border-[#F1F5F9] pb-7 last:border-b-0 last:pb-0"
                >
                  <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
                    {section.heading}
                  </h2>
                  {section.paragraphs?.map((p, idx) => (
                    <p key={idx} className="text-sm leading-relaxed text-[#475569]">
                      {p}
                    </p>
                  ))}
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#475569] leading-relaxed">
                      {section.bullets.map((b, idx) => (
                        <li key={idx}>{b}</li>
                      ))}
                    </ul>
                  )}
                  {section.note && (
                    <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#334155] leading-relaxed">
                      {section.note}
                    </p>
                  )}
                </section>
              ))}
            </div>

            {extraContent}

            <SupportContactBlock
              title="Questions about this policy?"
              description="Contact the SupplySarthi team (Suraj Automation) using the official contact channels below."
              emailSubjectKey={emailSubjectKey}
            />
          </article>
        </div>
      </div>
    </PublicPageLayout>
  );
}

