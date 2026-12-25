import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { buildBreadcrumbJsonLd } from '@/config/publicSeoConfig';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { trackMarketingEvent } from '@/marketing/utils/marketingAnalytics';
import { COMPARE_PAGES } from './compareData';

export function CompareHubPage() {
  return (
    <PublicPageLayout>
      <PageSEO
        title="Compare SupplySarthi vs Excel, WhatsApp, Tally & More | SupplySarthi"
        description="Honest, decision-oriented comparisons of SupplySarthi against Excel, WhatsApp orders, traditional ERPs, TallyPrime daily workflows, and Biizline."
        path="/compare"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Comparisons', path: '/compare' },
          ]),
        ]}
      />
      <PageHero
        eyebrow="Buyer Decision Guides"
        title="Compare SupplySarthi with Your Current Workflow"
        description="Honest side-by-side comparisons covering pricing, ordering portals, delivery challans, monthly consolidated GST billing, accounting export, and trade-offs."
        breadcrumbs={[{ label: 'Comparisons' }]}
      />
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {COMPARE_PAGES.map((c) => (
            <Link
              key={c.slug}
              to={c.path}
              className="group flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-6 hover:border-[#059669] hover:shadow-md transition-all"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                vs {c.alternativeName}
              </span>
              <h2 className="mt-2 font-display text-lg font-bold text-[#0F172A] group-hover:text-[#047857] transition-colors">
                {c.h1}
              </h2>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed flex-1">
                {c.summary}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857]">
                View Comparison
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </PublicPageLayout>
  );
}

export function CompareDetailPage() {
  const { slug } = useParams<{ slug?: string }>();
  const data = COMPARE_PAGES.find((c) => c.slug === slug);
  if (!data) return <NotFoundPage />;

  trackMarketingEvent('compare_page_view', { comparison: data.slug });

  return (
    <PublicPageLayout>
      <PageSEO
        title={data.title}
        description={data.description}
        path={data.path}
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Comparisons', path: '/compare' },
            { name: `vs ${data.alternativeName}`, path: data.path },
          ]),
        ]}
      />
      <PageHero
        eyebrow="Honest Comparison"
        title={data.h1}
        description={data.summary}
        breadcrumbs={[
          { label: 'Comparisons', to: '/compare' },
          { label: `vs ${data.alternativeName}` },
        ]}
      />

      <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-xs sm:text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <tr>
                <th className="px-5 py-3.5 font-bold text-[#0F172A] w-1/4">Dimension</th>
                <th className="px-5 py-3.5 font-bold text-[#047857] bg-[#ECFDF5]/60 w-[37.5%]">SupplySarthi</th>
                <th className="px-5 py-3.5 font-bold text-[#334155] w-[37.5%]">{data.alternativeName}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {data.rows.map((row) => (
                <tr key={row.dimension}>
                  <td className="px-5 py-3.5 font-semibold text-[#0F172A] align-top">{row.dimension}</td>
                  <td className="px-5 py-3.5 text-[#0F172A] bg-[#ECFDF5]/25 align-top">{row.supplysarthi}</td>
                  <td className="px-5 py-3.5 text-[#475569] align-top">{row.alternative}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5]/50 p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">When SupplySarthi Is a Better Fit</h2>
            <ul className="space-y-2 text-sm text-[#334155]">
              {data.bestForSupplySarthi.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">When {data.alternativeName} Makes Sense</h2>
            <ul className="space-y-2 text-sm text-[#334155]">
              {data.bestForAlternative.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-[#64748B] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs sm:text-sm text-[#475569]">
          <strong>Accuracy note:</strong> {data.limitationsNote}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6">
          <Link to="/compare" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#047857]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All Comparisons
          </Link>
          <div className="flex flex-wrap gap-3">
            <Link to="/onboarding" className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46]">
              Start 14-Day Free Trial
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/book-demo" className="inline-flex items-center rounded-lg border border-[#047857] px-5 py-2.5 text-sm font-semibold text-[#047857] hover:bg-[#F0FDF4]">
              Book a Demo
            </Link>
          </div>
        </div>
      </div>
    </PublicPageLayout>
  );
}
