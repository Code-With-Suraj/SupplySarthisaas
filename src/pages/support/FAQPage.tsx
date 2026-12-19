import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { FAQAccordion } from '@/components/public/FAQAccordion';
import { SupportContactBlock } from '@/components/public/SupportContactBlock';
import { FAQ_CATEGORIES } from '@/content/faq/faqData';

export function FAQPage() {
  const [query, setQuery] = useState('');

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_CATEGORIES;
    return FAQ_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) =>
          item.question.toLowerCase().includes(q) ||
          item.answer.toLowerCase().includes(q) ||
          cat.category.toLowerCase().includes(q)
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [query]);

  const faqSchema = {
    '@type': 'FAQPage',
    mainEntity: FAQ_CATEGORIES.flatMap((cat) =>
      cat.items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      }))
    ),
  };

  return (
    <PublicPageLayout>
      <PageSEO
        title="Frequently Asked Questions"
        description="Find clear answers to common questions about SupplySarthi, Suraj Automation, features, pricing plans, free trial, accounts, privacy, and security."
        path="/faq"
        jsonLd={faqSchema}
      />

      <PageHero
        eyebrow="FAQs"
        title="Frequently Asked Questions"
        description="Clear, concise answers about SupplySarthi functionality, plans, accounts, privacy, and support."
        breadcrumbs={[{ label: 'FAQs' }]}
      />

      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        <div className="relative max-w-xl">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions (e.g. Tally, pricing, site rates, deletion)..."
            aria-label="Search frequently asked questions"
            className="w-full rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-4 py-2.5 text-sm text-[#0F172A] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
          />
        </div>

        {filteredCategories.length === 0 ? (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-sm text-[#475569]">
            No questions matched &ldquo;{query}&rdquo;.
          </div>
        ) : (
          filteredCategories.map((cat) => (
            <section key={cat.category} className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">{cat.category}</h2>
              <FAQAccordion
                items={cat.items}
                idPrefix={`faq-${cat.category.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
              />
            </section>
          ))
        )}

        <SupportContactBlock
          title="Did not find your answer?"
          description="Send us your question on WhatsApp or email and our team will assist you."
        />
      </div>
    </PublicPageLayout>
  );
}

