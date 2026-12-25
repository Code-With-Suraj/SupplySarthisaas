import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Download, FileSpreadsheet, FileText, ShieldCheck } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { buildBreadcrumbJsonLd } from '@/config/publicSeoConfig';
import { trackMarketingEvent } from '@/marketing/utils/marketingAnalytics';
import { downloadExcelTemplate, EXCEL_TEMPLATES } from './toolsExcel';

const FREE_TOOLS = [
  {
    to: '/tools/delivery-challan-generator',
    title: 'Free Delivery Challan Generator',
    description:
      'Create a clean, printable B2B delivery challan in seconds and download it as PDF or Excel. No login required.',
    badge: 'PDF & Excel Export',
    icon: FileText,
  },
  {
    to: '/tools/monthly-supply-billing-calculator',
    title: 'Monthly Supply Billing Calculator',
    description:
      'Calculate consolidated monthly billing totals from multiple delivery dates while keeping each day’s rate visible.',
    badge: 'Illustrative Estimate',
    icon: Calculator,
  },
  {
    to: '/tools/customer-outstanding-calculator',
    title: 'Customer Outstanding & Ageing Calculator',
    description:
      'Enter customer invoices and receipts to see net pending balance and 0–30, 31–60, 61–90, and >90 day ageing buckets.',
    badge: 'Cash Flow Tool',
    icon: Calculator,
  },
  {
    to: '/tools/missed-billing-loss-calculator',
    title: 'Missed Billing Loss Calculator',
    description:
      'Estimate how much monthly and annual revenue may slip through missed challans, unadjusted rate changes, or billing delays.',
    badge: 'ROI Estimator',
    icon: Calculator,
  },
];

export function ToolsHubPage() {
  return (
    <PublicPageLayout>
      <PageSEO
        title="Free B2B Supply Tools & Excel Templates | SupplySarthi"
        description="Free Delivery Challan Generator, Monthly Supply Billing Calculator, Outstanding Ageing Calculator, and downloadable Excel templates for Indian B2B suppliers."
        path="/tools"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Free Tools & Templates', path: '/tools' },
          ]),
        ]}
      />

      <PageHero
        eyebrow="Free Utilities for Indian Suppliers"
        title="Free B2B Supply Tools & Excel Templates"
        description="Practical browser-based calculators and downloadable Excel formats built for daily suppliers, wholesalers, and distributors. Everything runs locally in your browser—your inputs are never stored."
        breadcrumbs={[{ label: 'Free Tools & Templates' }]}
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        <section aria-labelledby="free-tools-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 id="free-tools-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
                Interactive Free Tools
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-[#475569]">
                Use directly on mobile or desktop with PDF and Excel export.
              </p>
            </div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#047857]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Runs locally in your browser — no signup needed
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {FREE_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Link
                  key={tool.to}
                  to={tool.to}
                  className="group rounded-2xl border border-[#E2E8F0] bg-white p-6 hover:border-[#059669] hover:shadow-md transition-all flex flex-col"
                >
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#047857]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[11px] font-semibold text-[#475569]">
                      {tool.badge}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A] group-hover:text-[#047857] transition-colors">
                    {tool.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#475569] leading-relaxed flex-1">
                    {tool.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857]">
                    Open Tool
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="templates-heading" className="space-y-6">
          <div>
            <h2 id="templates-heading" className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
              Downloadable Excel Templates (.xlsx)
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[#475569]">
              Ready-to-use formats with sample rows in Indian Rupee (INR) formatting.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {EXCEL_TEMPLATES.map((tpl) => (
              <div
                key={tpl.id}
                className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5"
              >
                <div className="flex items-center gap-2.5 text-[#047857] mb-3">
                  <FileSpreadsheet className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-semibold uppercase tracking-wide">.XLSX Template</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">{tpl.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#475569] leading-relaxed flex-1">
                  {tpl.description}
                </p>
                {tpl.downloadUrl ? (
                  <a
                    href={tpl.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={tpl.filename}
                    onClick={() => {
                      trackMarketingEvent('template_download', { template_id: tpl.id });
                    }}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#065F46] transition-colors"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download Excel Template
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      trackMarketingEvent('template_download', { template_id: tpl.id });
                      void downloadExcelTemplate(tpl);
                    }}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#065F46] transition-colors"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download Excel Template
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
              Outgrowing Spreadsheets &amp; Manual Challans?
            </h2>
            <p className="text-sm text-[#334155] leading-relaxed">
              SupplySarthi connects customer orders, individual rates, digital delivery challans,
              monthly consolidated GST billing, and outstanding ageing automatically.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46]"
            >
              Start Free Trial
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/book-demo"
              className="inline-flex items-center rounded-lg border border-[#047857] bg-white px-5 py-2.5 text-sm font-semibold text-[#047857] hover:bg-[#F0FDF4]"
            >
              Book a Demo
            </Link>
          </div>
        </section>
      </div>
    </PublicPageLayout>
  );
}
