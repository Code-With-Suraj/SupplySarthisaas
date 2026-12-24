import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { Testimonial, fetchPublishedTestimonials } from '@/services/testimonials';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const CARDS_PER_PAGE = 3;

export function TestimonialsSection() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [selectedIndustry, setSelectedIndustry] = useState('All');
  const [page, setPage] = useState(0);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublishedTestimonials().then((rows) => {
      if (active) setItems(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  const industries = useMemo(() => {
    const unique = Array.from(
      new Set(items.map((t) => t.industry?.trim()).filter((x): x is string => Boolean(x)))
    );
    return unique.length > 1 ? ['All', ...unique] : [];
  }, [items]);

  const filtered = useMemo(() => {
    if (selectedIndustry === 'All') return items;
    return items.filter((t) => (t.industry?.trim() || '') === selectedIndustry);
  }, [items, selectedIndustry]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / CARDS_PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);

  const visibleItems = useMemo(() => {
    if (showAll) return filtered;
    const start = safePage * CARDS_PER_PAGE;
    return filtered.slice(start, start + CARDS_PER_PAGE);
  }, [filtered, showAll, safePage]);

  if (items.length === 0) return null;

  const avgRating = (items.reduce((sum, t) => sum + t.rating, 0) / items.length).toFixed(1);
  const canPaginate = !showAll && filtered.length > CARDS_PER_PAGE;

  return (
    <section
      id="testimonials"
      className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-[#E2E8F0] scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold tracking-wide text-[#15803D] uppercase">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Trusted by Indian Wholesalers &amp; Distributors
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            Real Businesses. Real Growth with SupplySarthi.
          </h2>
          <p className="text-sm text-[#64748B]">
            Verified reviews from suppliers who streamlined orders, GST billing, challans, and receivables.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#E2E8F0] px-3.5 py-1.5 shadow-sm">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span className="font-bold text-[#0F172A]">{avgRating}/5</span>
              <span className="text-[#64748B]">({items.length} verified review{items.length === 1 ? '' : 's'})</span>
            </div>
            <Link
              to="/app/testimonials"
              className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline"
            >
              Share Your Story <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Smart Industry Filter Pills + View Toggle when many reviews exist */}
        {(industries.length > 0 || filtered.length > CARDS_PER_PAGE) && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {industries.map((ind) => {
                const active = selectedIndustry === ind;
                return (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => {
                      setSelectedIndustry(ind);
                      setPage(0);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#15803D] text-white shadow-sm'
                        : 'bg-white border border-[#E2E8F0] text-[#475569] hover:border-[#15803D]/40 hover:text-[#15803D]'
                    }`}
                  >
                    {ind}
                  </button>
                );
              })}
            </div>

            {filtered.length > CARDS_PER_PAGE && (
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowAll((v) => !v)}
                  className="text-xs font-semibold text-[#15803D] hover:underline px-2"
                >
                  {showAll ? 'Show Compact View' : `View All (${filtered.length})`}
                </button>
                {canPaginate && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous testimonials"
                      disabled={safePage <= 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="w-8 h-8 rounded-full border border-[#E2E8F0] bg-white flex items-center justify-center text-[#334155] hover:border-[#15803D] hover:text-[#15803D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-semibold text-[#475569] tabular-nums min-w-[36px] text-center">
                      {safePage + 1}/{totalPages}
                    </span>
                    <button
                      type="button"
                      aria-label="Next testimonials"
                      disabled={safePage >= totalPages - 1}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      className="w-8 h-8 rounded-full border border-[#E2E8F0] bg-white flex items-center justify-center text-[#334155] hover:border-[#15803D] hover:text-[#15803D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleItems.map((t) => (
            <article
              key={t.id}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4 shadow-sm hover:border-[#15803D]/40 hover:shadow-md transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${s <= t.rating ? 'fill-amber-400 text-amber-400' : 'text-[#E2E8F0]'}`}
                      />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" /> Verified Supplier
                  </span>
                </div>

                {t.headline && (
                  <p className="text-xs font-bold text-[#14532D] bg-emerald-50/70 rounded-lg px-2.5 py-1 inline-block">
                    {t.headline}
                  </p>
                )}

                <p className="text-sm text-[#334155] leading-relaxed flex gap-2">
                  <Quote className="w-4 h-4 text-emerald-200 shrink-0 mt-0.5" />
                  <span>{t.quote}</span>
                </p>
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-[#F1F5F9]">
                <div className="w-10 h-10 rounded-full bg-[#15803D] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(t.author_name)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#0F172A] truncate">
                    {t.author_name}
                    <span className="font-normal text-[#64748B]"> • {t.author_role}</span>
                  </p>
                  <p className="text-[11px] font-medium text-[#475569] truncate">{t.business_name}</p>
                  {(t.industry || t.city) && (
                    <p className="text-[10px] text-[#64748B] truncate">
                      {[t.industry, t.city].filter(Boolean).join(' • ')}
                    </p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Carousel dot indicators */}
        {canPaginate && (
          <div className="flex items-center justify-center gap-1.5">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to testimonial page ${idx + 1}`}
                onClick={() => setPage(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === safePage ? 'w-6 bg-[#15803D]' : 'w-2 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
