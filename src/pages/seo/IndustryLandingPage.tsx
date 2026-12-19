import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { FAQAccordion } from '@/components/public/FAQAccordion';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';
import { BRAND } from '@/config/brand';
import { trackMarketingEvent } from '@/marketing/utils/marketingAnalytics';
import type { IndustryPageData } from './industryPagesData';

interface IndustryLandingPageProps {
  data: IndustryPageData;
}

export function IndustryLandingPage({ data }: IndustryLandingPageProps) {
  useEffect(() => {
    trackMarketingEvent('industry_page_view', { industry: data.slug });
  }, [data.slug]);

  const jsonLd = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${BRAND.siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Solutions', item: `${BRAND.siteUrl}/solutions` },
        { '@type': 'ListItem', position: 3, name: data.eyebrow, item: `${BRAND.siteUrl}${data.path}` },
      ],
    },
    ...(data.faqs.length
      ? [
          {
            '@type': 'FAQPage',
            mainEntity: data.faqs.map((faq) => ({
              '@type': 'Question',
              name: faq.question,
              acceptedAnswer: { '@type': 'Answer', text: faq.answer },
            })),
          },
        ]
      : []),
  ];

  return (
    <PublicPageLayout>
      <PageSEO
        title={data.title}
        description={data.metaDescription}
        path={data.path}
        jsonLd={jsonLd}
      />

      <PageHero
        eyebrow={data.eyebrow}
        title={data.h1}
        description={data.intro}
        breadcrumbs={[{ label: 'Solutions', to: '/solutions' }, { label: data.eyebrow }]}
        actions={
          <>
            <Link
              to="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#14532D] transition-colors"
            >
              Start 14-Day Free Trial
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/book-demo"
              className="inline-flex items-center rounded-lg border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              Book a Free Demo
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0F172A]">Common daily challenges</h2>
            <ul className="space-y-2.5 text-sm text-[#475569]">
              {data.challenges.map((c) => (
                <li key={c} className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#14532D]">How SupplySarthi solves them</h2>
            <ul className="space-y-2.5 text-sm text-[#14532D]">
              {data.solutions.map((s) => (
                <li key={s} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] mt-0.5" aria-hidden="true" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-3">
          <h2 className="text-lg font-bold text-[#0F172A]">{data.exampleTitle}</h2>
          <p className="text-sm text-[#475569] leading-relaxed">{data.exampleText}</p>
        </section>

        <section className="space-y-5">
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Recommended modules for {data.eyebrow}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.keyModules.map((mod) => (
              <Link
                key={mod.to}
                to={mod.to}
                className="rounded-xl border border-[#E2E8F0] bg-white p-5 hover:border-[#15803D] transition-colors flex flex-col justify-between gap-3"
              >
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">{mod.label}</h3>
                  <p className="text-xs text-[#64748B] mt-1">{mod.detail}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                  Learn more <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {data.faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-[#0F172A]">Frequently Asked Questions</h2>
            <FAQAccordion items={data.faqs} />
          </section>
        )}

        <SupportContactBlock
          title={`See SupplySarthi configured for ${data.eyebrow}`}
          description="Start a 14-day free trial or request a walkthrough tailored to your supply workflow."
        />
      </div>
    </PublicPageLayout>
  );
}

