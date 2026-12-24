import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { PROBLEM_SOLUTION_PAIRS } from '../data/marketingContent';
import { useMarketingLang } from '../context/LanguageContext';

export function ProblemsSection() {
  const { t } = useMarketingLang();

  return (
    <section id="problems" className="bg-white py-16 sm:py-24 border-b border-[#E2E8F0]">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#047857]">
            {t('Why Businesses Switch', 'व्यवसाय क्यों बदलते हैं')}
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.025em] leading-[1.15] text-[#0F172A]">
            {t(
              'Still Managing Daily Supply on WhatsApp, Registers and Excel?',
              'क्या अभी भी रोज़ की सप्लाई WhatsApp, रजिस्टर और Excel पर चला रहे हैं?'
            )}
          </h2>
          <p className="mt-3 text-base text-[#475569] leading-relaxed">
            {t(
              'Daily supply becomes complicated when orders, rates, deliveries and payments are recorded in different places.',
              'जब ऑर्डर, रेट, डिलीवरी और पेमेंट अलग-अलग जगह लिखे जाते हैं, तो हिसाब संभालना मुश्किल हो जाता है।'
            )}
          </p>
        </div>

        <div className="overflow-hidden rounded-[14px] border border-[#E2E8F0] divide-y divide-[#E2E8F0]">
          {/* Table Header (desktop) */}
          <div className="hidden md:grid md:grid-cols-12 bg-[#F8FAFC] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            <div className="col-span-5">Without SupplySarthi (Before)</div>
            <div className="col-span-2 text-center">Shift</div>
            <div className="col-span-5 text-[#15803D]">With SupplySarthi (After)</div>
          </div>

          {PROBLEM_SOLUTION_PAIRS.map((pair) => (
            <div
              key={pair.problemTitle}
              className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 bg-white p-5 sm:px-6 sm:py-5 items-center hover:bg-[#F8FAFC]/60 transition-colors duration-150"
            >
              <div className="md:col-span-5 flex items-start gap-3">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" aria-hidden="true" />
                <div>
                  <p className="text-sm sm:text-[15px] font-semibold text-[#0F172A]">
                    {pair.problemTitle}
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-[#64748B] leading-relaxed">
                    {pair.problemDetail}
                  </p>
                </div>
              </div>

              <div className="hidden md:flex md:col-span-2 justify-center">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <div className="md:col-span-5 flex items-start gap-3 border-t border-[#F1F5F9] pt-3 md:border-t-0 md:pt-0">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
                <div>
                  <p className="text-sm sm:text-[15px] font-semibold text-[#14532D]">
                    {pair.solutionTitle}
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {pair.solutionDetail}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

