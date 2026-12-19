import { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';
import { HELP_ARTICLES, HELP_CATEGORIES } from '@/content/help/helpArticles';
import { getSupportRequestUrl } from '@/utils/contactLinks';

export function HelpCenterPage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<string>(HELP_ARTICLES[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return HELP_ARTICLES.filter((art) => {
      const catMatch = activeCategory === 'All' || art.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.category.toLowerCase().includes(q) ||
        art.steps.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [query, activeCategory]);

  const activeArticle =
    filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null;

  return (
    <PublicPageLayout>
      <PageSEO
        title="Help Centre"
        description="Searchable SupplySarthi product documentation with step-by-step guides for products, customers, sites, pricing, orders, buyer portal, purchases, deliveries, GST invoices, payments, and Tally XML export."
        path="/help-center"
      />

      <PageHero
        eyebrow="Knowledge Base"
        title="SupplySarthi Help Centre"
        description="Search step-by-step instructions written from the actual SupplySarthi menus, workflows, and features."
        breadcrumbs={[{ label: 'Help Centre' }]}
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        {/* Search & Category Filter */}
        <div className="space-y-4">
          <div className="relative max-w-xl">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search help articles (e.g. Tally, monthly invoice, site rates)..."
              aria-label="Search help articles"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-4 py-2.5 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {['All', ...HELP_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#15803D] text-white border-[#15803D]'
                    : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#BBF7D0] hover:text-[#15803D]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Articles Grid + Reader */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-5 space-y-2.5">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-sm text-[#475569]">
                No help articles matched &ldquo;{query}&rdquo;.
              </div>
            ) : (
              filtered.map((art) => {
                const isSelected = activeArticle?.id === art.id;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setSelectedId(art.id)}
                    className={`w-full text-left rounded-xl border p-4 transition-colors ${
                      isSelected
                        ? 'border-[#15803D] bg-[#F0FDF4]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#BBF7D0]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
                      {art.category}
                    </p>
                    <h2 className="mt-1 text-sm font-bold text-[#0F172A]">{art.title}</h2>
                    <p className="mt-1 text-xs text-[#475569] leading-relaxed">{art.summary}</p>
                  </button>
                );
              })
            )}
          </aside>

          <article className="lg:col-span-7 lg:sticky lg:top-20">
            {activeArticle ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 space-y-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#15803D]">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {activeArticle.category}
                  </span>
                  <h2 className="mt-3 text-xl sm:text-2xl font-bold text-[#0F172A]">
                    {activeArticle.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#475569]">{activeArticle.summary}</p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#0F172A]">
                    Step-by-Step Instructions
                  </h3>
                  <ol className="space-y-3">
                    {activeArticle.steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm text-[#334155]">
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-[11px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed pt-0.5">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="pt-4 border-t border-[#F1F5F9]">
                  <a
                    href={getSupportRequestUrl(activeArticle.title)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#DCFCE7] transition-colors"
                  >
                    Need help with &ldquo;{activeArticle.title}&rdquo;? Ask on WhatsApp
                  </a>
                </div>
              </div>
            ) : null}
          </article>
        </div>

        <SupportContactBlock
          title="Still need guidance?"
          description="Reach out to our support team with the module name and we will guide you."
        />
      </div>
    </PublicPageLayout>
  );
}

