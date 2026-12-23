import { CheckCircle2, FileText, MessageSquare, Phone, Repeat, ShoppingCart, Smartphone } from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';

const OPTIONS = [
  {
    step: '01',
    icon: MessageSquare,
    title: 'WhatsApp Orders',
    titleHi: 'WhatsApp ऑर्डर',
    desc: 'Receive customer orders on WhatsApp as you do today and manually record them inside SupplySarthi.',
  },
  {
    step: '02',
    icon: Phone,
    title: 'Phone Orders',
    titleHi: 'फोन ऑर्डर',
    desc: 'Take orders over a quick call and enter them directly into the supplier panel with auto-applied rates.',
  },
  {
    step: '03',
    icon: Smartphone,
    title: 'Customer Portal',
    titleHi: 'कस्टमर पोर्टल',
    desc: 'Invite regular buyers to use their own browser-based ordering portal whenever they are ready.',
  },
];

export function CustomerAdoptionSection() {
  const { lang, t } = useMarketingLang();

  return (
    <section
      id="customer-adoption"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* LEFT: 3-Step Adoption */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
                {t('Gradual Adoption', 'आसान शुरुआत')}
              </p>
              <h2 className="mt-2 font-display text-[clamp(1.85rem,3.3vw,2.65rem)] font-bold tracking-[-0.025em] leading-[1.12] text-[#0F172A]">
                {t(
                  'Your Customers Can Continue Ordering on WhatsApp.',
                  'आपके ग्राहक पहले की तरह WhatsApp पर ऑर्डर दे सकते हैं।'
                )}
              </h2>
              <p className="mt-3 text-base text-[#475569] leading-relaxed">
                {t(
                  'Start managing your own orders, challans and monthly billing without forcing customers to change their ordering habits on Day 1.',
                  'बिना किसी ग्राहक पर दबाव डाले पहले दिन से ही अपना हिसाब, चालान और बिलिंग व्यवस्थित करें।'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {OPTIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.step}
                    className="rounded-[20px] border border-[#E2E8F0] bg-white p-5 space-y-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-bold text-[#94A3B8]">{item.step}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A]">
                      {lang === 'hi' ? item.titleHi : item.title}
                    </h3>
                    <p className="text-xs text-[#475569] leading-relaxed">{item.desc}</p>
                  </article>
                );
              })}
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-[#334155]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                <span>No mandatory customer app installation required</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                <span>Staff enter WhatsApp/phone orders manually (no auto-scraping claim)</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                <span>Invite customers to self-service portal gradually</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
                <span>Respects customer portal permissions &amp; setup</span>
              </li>
            </ul>
          </div>

          {/* RIGHT: Compact Mobile Customer Portal Mockup */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="mb-4 text-center">
              <h3 className="font-display text-lg font-bold text-[#0F172A]">
                {t('Give Your Customers Their Own Ordering Portal.', 'ग्राहकों को दें उनका अपना ऑर्डरिंग पोर्टल।')}
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                Mobile preview — Orders, rates, challans, invoices &amp; ledger
              </p>
            </div>

            {/* Phone Frame */}
            <div className="w-[290px] sm:w-[310px] rounded-[34px] border-[8px] border-[#0F172A] bg-white shadow-2xl overflow-hidden">
              {/* Notch */}
              <div className="flex items-center justify-center bg-[#0F172A] py-2">
                <span className="h-1.5 w-16 rounded-full bg-slate-700" />
              </div>

              {/* Portal Header */}
              <div className="bg-[#052E25] px-4 py-3 text-white flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-[#6EE7B7] font-semibold">Buyer Portal (Demo)</p>
                  <p className="text-xs font-bold">ABC Corporate Kitchen</p>
                </div>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#059669]">
                  <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>

              {/* Portal Body */}
              <div className="p-3.5 space-y-3 bg-[#F8FAFC]">
                {/* Quick Action */}
                <div className="flex items-center justify-between rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] p-2.5">
                  <div className="flex items-center gap-2">
                    <Repeat className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                    <div>
                      <p className="text-[11px] font-bold text-[#052E25]">Repeat Last Order</p>
                      <p className="text-[10px] text-[#475569]">3 items · ₹4,850</p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#047857] px-2 py-1 text-[10px] font-bold text-white">
                    Reorder
                  </span>
                </div>

                {/* Approved Products with Customer Rates */}
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-2.5 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Your Approved Rates
                  </p>
                  {[
                    { name: 'Full Cream Milk', rate: '₹58/Ltr', qty: '50 Ltr' },
                    { name: 'Fresh Paneer', rate: '₹340/kg', qty: '5 kg' },
                  ].map((p) => (
                    <div key={p.name} className="flex items-center justify-between text-xs border-t border-[#F1F5F9] pt-2">
                      <div>
                        <p className="font-semibold text-[#0F172A]">{p.name}</p>
                        <p className="text-[10px] text-[#047857] font-mono font-bold">{p.rate}</p>
                      </div>
                      <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#334155]">
                        {p.qty}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Documents Access */}
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {[
                    { label: 'Challans', count: '31' },
                    { label: 'Invoices', count: '12' },
                    { label: 'Ledger', count: 'PDF' },
                  ].map((d) => (
                    <div key={d.label} className="rounded-xl border border-[#E2E8F0] bg-white p-2">
                      <FileText className="mx-auto h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                      <p className="mt-1 text-[10px] font-bold text-[#0F172A]">{d.label}</p>
                      <p className="text-[9px] font-mono text-[#64748B]">{d.count}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
