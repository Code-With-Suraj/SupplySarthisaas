import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Quote, Star } from 'lucide-react';
import { Testimonial, fetchPublishedTestimonials } from '@/services/testimonials';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function TestimonialsSection() {
  const [items, setItems] = useState<Testimonial[]>([]);

  useEffect(() => {
    let active = true;
    void fetchPublishedTestimonials().then((rows) => {
      if (active) setItems(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0) return null;

  const avgRating = (items.reduce((sum, t) => sum + t.rating, 0) / items.length).toFixed(1);

  return (
    <section
      id="testimonials"
      className="py-16 sm:py-20 bg-[#F8FAFC] border-b border-[#E2E8F0]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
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
              <span className="text-[#64748B]">({items.length} review{items.length === 1 ? '' : 's'})</span>
            </div>
            <Link
              to="/app/testimonials"
              className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline"
            >
              Share Your Story <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((t) => (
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
      </div>
    </section>
  );
}
