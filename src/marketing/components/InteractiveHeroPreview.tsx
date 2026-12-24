import { useState } from 'react';
import { ArrowDown, CalendarDays, CheckCircle2, FileCheck2, FileText, Milk } from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

const DAY_OPTIONS = [7, 15, 30] as const;
type DayOption = (typeof DAY_OPTIONS)[number];

const DAILY_QTY_LITRES = 50;
const RATE_PER_LITRE = 60;

export function InteractiveHeroPreview() {
  const { lang, t } = useMarketingLang();
  const [days, setDays] = useState<DayOption>(30);

  const totalLitres = days * DAILY_QTY_LITRES;
  const totalAmount = totalLitres * RATE_PER_LITRE;

  const sampleDates = Array.from({ length: 4 }, (_, idx) => {
    const dayNum = Math.min(days, idx === 3 ? days : idx + 1);
    return {
      day: String(dayNum).padStart(2, '0'),
      label: `${String(dayNum).padStart(2, '0')} Apr`,
      challan: `CH-${String(dayNum).padStart(2, '0')}`,
      qty: DAILY_QTY_LITRES,
      amt: DAILY_QTY_LITRES * RATE_PER_LITRE,
    };
  });

  const handleSelectDays = (d: DayOption) => {
    setDays(d);
    trackMarketingEvent('product_preview_interaction', {
      location: 'hero_preview',
      days: d,
    });
  };

  const scrollToBilling = () => {
    const el = document.getElementById('billing-showcase') ?? document.getElementById('sandbox');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative mx-auto w-full pt-2 pb-2">
      {/* Subtle Mint Backdrop Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-3xl bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.14),transparent_72%)]"
      />

      <div className="relative rounded-2xl border border-[#CBD5E1] bg-white shadow-[0_24px_60px_-24px_rgba(5,46,37,0.22)] overflow-hidden">
        {/* Top Chrome */}
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FCA5A5]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FCD34D]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#86EFAC]" />
          </div>
          <span className="text-[11px] font-mono text-[#64748B] hidden sm:inline">
            supplysarthi.in &middot; {t('Monthly Billing Engine', 'मासिक बिलिंग इंजन')}
          </span>
          <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#92400E]">
            {t('Sample Data', 'सैंपल डेटा')}
          </span>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-5">
          {/* Customer & Product Card */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                <Milk className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0F172A] truncate">Sunrise Café</p>
                <p className="text-xs text-[#64748B]">
                  {t('Milk', 'दूध')} &middot; {DAILY_QTY_LITRES} {t('L/day', 'ली/दिन')} &middot; ₹{RATE_PER_LITRE}/{t('L', 'ली')}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-2.5 py-1 text-[11px] font-semibold text-[#047857]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Customer Rate Applied', 'ग्राहक रेट लागू')}
            </span>
          </div>

          {/* Interactive Days Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#334155]">
                <CalendarDays className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                {t('Select Supply Days', 'सप्लाई के दिन चुनें')}
              </span>
              <span className="text-[11px] text-[#64748B]">
                {t('Tap to calculate', 'गणना के लिए दबाएँ')}
              </span>
            </div>
            <div
              role="group"
              aria-label={t('Select supply days', 'सप्लाई के दिन चुनें')}
              className="grid grid-cols-3 gap-2 rounded-xl bg-[#F1F5F9] p-1"
            >
              {DAY_OPTIONS.map((opt) => {
                const active = days === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectDays(opt)}
                    className={`min-h-[42px] rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] ${
                      active
                        ? 'bg-[#047857] text-white shadow-sm'
                        : 'text-[#334155] hover:bg-white/70 hover:text-[#0F172A]'
                    }`}
                  >
                    {lang === 'hi' ? `${opt} दिन` : `${opt} Days`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sample Delivery Challan Rows */}
          <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
            <div className="flex items-center justify-between bg-[#F8FAFC] px-3.5 py-2 border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
              <span>{t('Daily Delivery Challans', 'दैनिक डिलीवरी चालान')}</span>
              <span className="font-mono text-[#047857]">{days} {t('Challans', 'चालान')}</span>
            </div>
            <div className="divide-y divide-[#F1F5F9] text-xs">
              {sampleDates.map((row, idx) => (
                <div
                  key={`${days}-${row.challan}`}
                  className={`flex items-center justify-between px-3.5 py-2 ${idx === 3 ? 'bg-[#ECFDF5]/40' : 'bg-white'}`}
                >
                  <div className="flex items-center gap-2 text-[#334155]">
                    <FileCheck2 className="h-3.5 w-3.5 text-[#059669] shrink-0" aria-hidden="true" />
                    <span className="font-mono font-semibold text-[#0F172A]">#{row.challan}</span>
                    <span className="text-[#64748B]">{idx === 2 && days > 4 ? '...' : row.label}</span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-[#64748B]">{row.qty} L</span>
                    <span className="font-semibold text-[#0F172A] w-16 text-right">
                      ₹{row.amt.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Consolidated Monthly Invoice Result */}
          <div className="rounded-xl bg-[#052E25] p-4 text-white">
            <div className="grid grid-cols-3 gap-2 pb-3 border-b border-white/15 text-center">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-emerald-200/80">
                  {t('Challans', 'चालान')}
                </p>
                <p className="font-display text-lg sm:text-xl font-extrabold tabular-nums transition-all duration-200">
                  {days}
                </p>
              </div>
              <div className="border-x border-white/15">
                <p className="text-[10px] uppercase tracking-wide text-emerald-200/80">
                  {t('Total Qty', 'कुल मात्रा')}
                </p>
                <p className="font-display text-lg sm:text-xl font-extrabold tabular-nums transition-all duration-200">
                  {totalLitres.toLocaleString('en-IN')} L
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-emerald-200/80">
                  {t('Invoice', 'इनवॉइस')}
                </p>
                <p className="font-display text-lg sm:text-xl font-extrabold text-[#6EE7B7]">
                  1 Bill
                </p>
              </div>
            </div>

            <div className="pt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#059669] text-white">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-emerald-200/80">
                    {t('Consolidated Invoice Total', 'एकमुश्त बिल कुल राशि')}
                  </p>
                  <p className="font-display text-xl sm:text-2xl font-extrabold tabular-nums text-white transition-all duration-200">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={scrollToBilling}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-2 text-[11px] font-semibold text-white transition-colors shrink-0"
              >
                {t('See How', 'कैसे काम करता है')}
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
