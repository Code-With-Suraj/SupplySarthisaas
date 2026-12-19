import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { FAQAccordion } from '@/components/public/FAQAccordion';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';
import { BRAND } from '@/config/brand';
import type { FeaturePageData } from './featurePagesData';

interface FeatureLandingPageProps {
  data: FeaturePageData;
}

export function FeatureLandingPage({ data }: FeatureLandingPageProps) {
  const jsonLd = [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${BRAND.siteUrl}/` },
        { '@type': 'ListItem', position: 2, name: 'Features', item: `${BRAND.siteUrl}/features` },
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
        breadcrumbs={[{ label: 'Features', to: '/features' }, { label: data.eyebrow }]}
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
        <div className="inline-flex items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-1 text-xs font-semibold text-[#14532D]">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          Plan availability: {data.planBadge}
        </div>

        {/* Problem & Solution */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0F172A]">{data.problemTitle}</h2>
            <ul className="space-y-2.5 text-sm text-[#475569]">
              {data.problemPoints.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#14532D]">{data.solutionTitle}</h2>
            <ul className="space-y-2.5 text-sm text-[#14532D]">
              {data.solutionPoints.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D] mt-0.5" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Workflow Steps */}
        <section className="space-y-5">
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A]">How it works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.workflowSteps.map((ws) => (
              <div
                key={ws.step}
                className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-2"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#15803D] text-xs font-bold text-white">
                  {ws.step}
                </span>
                <h3 className="text-sm font-bold text-[#0F172A]">{ws.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{ws.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Illustrative Example */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#0F172A]">{data.exampleTitle}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <tbody>
                {data.exampleRows.map((row) => (
                  <tr key={row.label} className="border-b border-[#E2E8F0] last:border-b-0">
                    <th scope="row" className="py-3 pr-4 font-semibold text-[#0F172A] whitespace-nowrap">
                      {row.label}
                    </th>
                    <td className="py-3 text-[#475569]">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[#64748B]">{data.exampleNote}</p>
        </section>

        {/* Limitations & Transparency */}
        <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 space-y-2.5">
          <h2 className="text-sm font-bold text-amber-950">Important scope &amp; limitations</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-amber-900 leading-relaxed">
            {data.limitations.map((lim) => (
              <li key={lim}>{lim}</li>
            ))}
          </ul>
        </section>

        {/* FAQs */}
        {data.faqs.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-[#0F172A]">Frequently Asked Questions</h2>
            <FAQAccordion items={data.faqs} />
          </section>
        )}

        {/* Internal Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <section className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0F172A]">Related features</h2>
            <ul className="space-y-2">
              {data.relatedFeatures.map((rf) => (
                <li key={rf.to}>
                  <Link
                    to={rf.to}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D] hover:underline"
                  >
                    {rf.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0F172A]">Industries using this workflow</h2>
            <ul className="space-y-2">
              {data.relatedIndustries.map((ri) => (
                <li key={ri.to}>
                  <Link
                    to={ri.to}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D] hover:underline"
                  >
                    {ri.label}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <SupportContactBlock
          title="Ready to try this workflow with your business data?"
          description="Start a 14-day free trial or book a live demo with the SupplySarthi team."
        />
      </div>
    </PublicPageLayout>
  );
}

