import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  FileCode2,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Lock,
  MessageSquareWarning,
  Package,
  Palette,
  RefreshCcw,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
} from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

export function FeatureShowcase() {
  const { t } = useMarketingLang();

  return (
    <section
      id="features"
      className="border-b border-[#E2E8F0] bg-white py-16 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
            {t('Powerful Business Features', 'बिज़नेस के लिए ज़रूरी सभी फीचर्स')}
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold tracking-[-0.025em] leading-[1.12] text-[#0F172A]">
            {t(
              'Everything You Need to Run Your Daily Supply Business',
              'अपनी डेली सप्लाई चलाने के लिए सब कुछ एक ही जगह'
            )}
          </h2>
          <p className="mt-3 text-base text-[#475569] leading-relaxed">
            {t(
              'Connected workflows built around how Indian suppliers actually take orders, manage pricing, deliver goods, bill monthly and collect payments.',
              'ऑर्डर लेने से लेकर रेट मैनेजमेंट, डिलीवरी प्रूफ, मासिक बिलिंग और उधारी वसूली तक पूरा सिस्टम एक साथ।'
            )}
          </p>
        </div>

        {/* Asymmetric Bento Grid (6 cards) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* CARD 1: Smart Order Management (col-span-7) */}
          <article className="md:col-span-7 group flex flex-col justify-between rounded-[22px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-7 hover:border-[#BBF7D0] hover:bg-[#ECFDF5]/25 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                  <ClipboardList className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  All Plans
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                {t('Keep Every Order Organised.', 'हर ऑर्डर को व्यवस्थित रखें।')}
              </h3>
              <p className="mt-2 text-sm sm:text-[15px] text-[#475569] max-w-lg leading-relaxed">
                {t(
                  'Manage customer orders received through phone calls, manual entry and the customer ordering portal inside one searchable register.',
                  'फोन कॉल, व्हाट्सएप से मैनुअल एंट्री और कस्टमर पोर्टल से आने वाले सभी ऑर्डर एक ही जगह ट्रैक करें।'
                )}
              </p>
            </div>

            {/* Visual Preview: Order Register */}
            <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 bg-[#F8FAFC] border-b border-[#E2E8F0] px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                <span className="col-span-5">Customer</span>
                <span className="col-span-3">Source</span>
                <span className="col-span-2 text-right">Amount</span>
                <span className="col-span-2 text-right">Status</span>
              </div>
              {[
                { name: 'ABC Catering', source: 'Portal', amount: '₹5,800', status: 'Approved', cls: 'bg-[#ECFDF5] text-[#047857]' },
                { name: 'Shree Sai Hotel', source: 'Phone', amount: '₹3,420', status: 'Dispatched', cls: 'bg-blue-50 text-blue-700' },
                { name: 'Metro Canteen', source: 'Staff Entry', amount: '₹6,280', status: 'Delivered', cls: 'bg-emerald-50 text-emerald-700' },
              ].map((o) => (
                <div key={o.name} className="grid grid-cols-12 items-center border-t border-[#F1F5F9] px-4 py-2.5 text-xs">
                  <span className="col-span-5 font-semibold text-[#0F172A] truncate">{o.name}</span>
                  <span className="col-span-3 text-[#64748B]">{o.source}</span>
                  <span className="col-span-2 text-right font-mono font-medium text-[#0F172A] tabular-nums">{o.amount}</span>
                  <span className="col-span-2 text-right">
                    <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${o.cls}`}>
                      {o.status}
                    </span>
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5">
              <Link
                to="/features/b2b-order-management"
                onClick={() => trackMarketingEvent('feature_explore_click', { feature: 'order_management' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46]"
              >
                {t('Explore Feature', 'फीचर देखें')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* CARD 2: Customer & Site-Wise Pricing (col-span-5) */}
          <article className="md:col-span-5 group flex flex-col justify-between rounded-[22px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-7 hover:border-[#BBF7D0] hover:bg-[#ECFDF5]/25 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                  <IndianRupee className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#047857]">
                  Site Rate: Growth+
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                {t('The Right Rate for Every Customer.', 'हर ग्राहक के लिए सही रेट।')}
              </h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                {t(
                  'Automatically apply configured rates for individual customers and delivery locations.',
                  'ग्राहक और डिलीवरी लोकेशन के अनुसार सही रेट अपने आप लागू होता है।'
                )}
              </p>
            </div>

            {/* Visual Preview: Rate Hierarchy */}
            <div className="mt-6 space-y-2 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[#F1F5F9]">
                <span className="text-[#334155] font-medium">ABC Catering — Noida</span>
                <span className="font-mono font-bold text-[#047857] tabular-nums">₹58/L</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-[#F1F5F9]">
                <span className="text-[#334155] font-medium">ABC Catering — Gurgaon</span>
                <span className="font-mono font-bold text-[#047857] tabular-nums">₹62/L</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5">
                <span className="text-[#334155] font-medium">ABC Catering — Delhi</span>
                <span className="font-mono font-bold text-[#047857] tabular-nums">₹60/L</span>
              </div>
              <div className="pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-[#64748B]">
                <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[#047857]">Site Rate</span>
                <span>→</span>
                <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[#334155]">Customer Rate</span>
                <span>→</span>
                <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[#334155]">Default Rate</span>
              </div>
            </div>

            <div className="mt-5">
              <Link
                to="/features/site-wise-pricing"
                onClick={() => trackMarketingEvent('feature_explore_click', { feature: 'pricing' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46]"
              >
                {t('Explore Feature', 'फीचर देखें')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* CARD 3: Demand & Procurement (col-span-5) */}
          <article className="md:col-span-5 group flex flex-col justify-between rounded-[22px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-7 hover:border-[#BBF7D0] hover:bg-[#ECFDF5]/25 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                  <Package className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#047857]">
                  PO &amp; Stock: Growth+
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                {t('Know What to Purchase Tomorrow.', 'कल क्या खरीदना है, पहले से जानें।')}
              </h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                {t(
                  'Review consolidated item-wise demand and plan purchases based on upcoming customer orders.',
                  'ग्राहकों के सभी ऑर्डर अपने आप जोड़कर सुबह की खरीद की सही लिस्ट तैयार करें।'
                )}
              </p>
            </div>

            <div className="mt-6 space-y-2 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm text-xs">
              <div className="flex justify-between font-bold text-[#64748B] text-[10px] uppercase border-b border-[#F1F5F9] pb-1.5">
                <span>Product</span>
                <span>Required Qty</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="font-medium text-[#0F172A]">Full Cream Milk</span>
                <span className="font-mono font-bold text-[#047857] tabular-nums">340 Ltr</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="font-medium text-[#0F172A]">Fresh Paneer</span>
                <span className="font-mono font-bold text-[#047857] tabular-nums">45 kg</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="font-medium text-[#0F172A]">Tomato (Grade A)</span>
                <span className="font-mono font-bold text-[#047857] tabular-nums">120 kg</span>
              </div>
            </div>

            <div className="mt-5">
              <Link
                to="/features/order-consolidation"
                onClick={() => trackMarketingEvent('feature_explore_click', { feature: 'procurement' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46]"
              >
                {t('Explore Feature', 'फीचर देखें')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* CARD 4: Digital Delivery & POD (col-span-7) */}
          <article className="md:col-span-7 group flex flex-col justify-between rounded-[22px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-7 hover:border-[#BBF7D0] hover:bg-[#ECFDF5]/25 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  All Plans
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                {t('Keep Proof of Every Delivery.', 'हर डिलीवरी का पक्का प्रमाण रखें।')}
              </h3>
              <p className="mt-2 text-sm sm:text-[15px] text-[#475569] max-w-lg leading-relaxed">
                {t(
                  'Generate numbered digital delivery challans and record delivery verification with receiver details and Proof of Delivery (POD).',
                  'नंबर्ड डिजिटल डिलीवरी चालान बनाएँ और रिसीवर की जानकारी व डिजिटल प्रूफ से हर डिलीवरी सुरक्षित करें।'
                )}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#047857]">#CH-1045</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#047857]">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Verified
                  </span>
                </div>
                <p className="text-sm font-bold text-[#0F172A]">ABC Corporate Kitchen</p>
                <p className="text-xs text-[#64748B]">Received by: Ramesh Kumar (Store)</p>
                <p className="text-[11px] font-mono text-[#64748B]">07:42 AM · Milk 50 Ltr</p>
              </div>
              <div className="flex flex-col justify-center rounded-xl border border-dashed border-[#BBF7D0] bg-[#ECFDF5]/60 p-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">Digital POD Captured</p>
                <p className="mt-1 font-mono text-xs text-[#052E25]">Sign-off &amp; Photo Linked</p>
                <p className="mt-0.5 text-[10px] text-[#64748B]">Status: Unbilled (Ready for Month-End)</p>
              </div>
            </div>

            <div className="mt-5">
              <Link
                to="/features/delivery-challan-software"
                onClick={() => trackMarketingEvent('feature_explore_click', { feature: 'delivery_pod' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46]"
              >
                {t('Explore Feature', 'फीचर देखें')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* CARD 5: Monthly Billing (col-span-6) */}
          <article className="md:col-span-6 group flex flex-col justify-between rounded-[22px] border border-[#BBF7D0] bg-[#ECFDF5]/50 p-6 sm:p-7 hover:bg-[#ECFDF5] transition-colors">
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-[#BBF7D0] text-[#047857]">
                <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                {t('Turn Daily Deliveries Into Monthly Invoices.', 'रोज़ की डिलीवरी को मासिक बिल में बदलें।')}
              </h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                {t(
                  'Combine eligible unbilled delivery challans into a consolidated monthly GST Tax Invoice or Bill of Supply without duplicate billing.',
                  'महीने भर के अनबिल्ड चालान चुनें और बिना किसी गलती के एक ही GST बिल तैयार करें।'
                )}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-2 rounded-2xl border border-[#BBF7D0] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-1.5">
                {['CH-01', 'CH-02', 'CH-03'].map((c) => (
                  <span key={c} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5 font-mono text-[10px] font-bold text-[#334155]">
                    {c}
                  </span>
                ))}
                <span className="text-[11px] font-semibold text-[#64748B]">+28</span>
              </div>
              <ArrowRight className="h-4 w-4 text-[#059669] shrink-0" aria-hidden="true" />
              <div className="rounded-xl bg-[#052E25] px-3 py-2 text-right text-white">
                <p className="text-[9px] uppercase tracking-wide text-[#6EE7B7]">1 Monthly Bill</p>
                <p className="font-mono text-xs font-bold tabular-nums">₹48,500</p>
              </div>
            </div>

            <div className="mt-5">
              <Link
                to="/features/monthly-consolidated-billing"
                onClick={() => trackMarketingEvent('feature_explore_click', { feature: 'monthly_billing' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46]"
              >
                {t('Explore Feature', 'फीचर देखें')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* CARD 6: Payment Tracking (col-span-6) */}
          <article className="md:col-span-6 group flex flex-col justify-between rounded-[22px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-7 hover:border-[#BBF7D0] hover:bg-[#ECFDF5]/25 transition-colors">
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] border border-[#BBF7D0] text-[#047857]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                {t('Know Who Owes You Money.', 'जानें किस ग्राहक से कितना पैसा लेना है।')}
              </h3>
              <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                {t(
                  'Track customer ledgers, received payments with FIFO allocation, outstanding balances and overdue ageing buckets.',
                  'कस्टमर लेजर, FIFO पेमेंट एंट्री और बकाया बिलों की एजिंग रिपोर्ट एक नज़र में देखें।'
                )}
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#0F172A]">Receivables Ageing</span>
                <span className="font-mono font-bold text-[#DC2626] tabular-nums">₹1,24,500 Due</span>
              </div>
              <div className="grid grid-cols-4 gap-2 pt-1 text-center text-[10px]">
                {[
                  { label: '0–30d', amt: '₹72k', pct: 75, color: 'bg-[#059669]' },
                  { label: '31–60d', amt: '₹28k', pct: 45, color: 'bg-[#F59E0B]' },
                  { label: '61–90d', amt: '₹16k', pct: 28, color: 'bg-orange-500' },
                  { label: '>90d', amt: '₹8.5k', pct: 18, color: 'bg-[#DC2626]' },
                ].map((b) => (
                  <div key={b.label} className="space-y-1">
                    <div className="h-12 w-full rounded-lg bg-[#F1F5F9] flex items-end p-1">
                      <div className={`w-full rounded ${b.color}`} style={{ height: `${b.pct}%` }} />
                    </div>
                    <p className="font-mono font-bold text-[#0F172A]">{b.amt}</p>
                    <p className="text-[#64748B]">{b.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <Link
                to="/features/outstanding-payment-tracking"
                onClick={() => trackMarketingEvent('feature_explore_click', { feature: 'payments' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46]"
              >
                {t('Explore Feature', 'फीचर देखें')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </article>
        </div>

        {/* Complete Platform Modules Strip (ensures every real built feature is listed clearly) */}
        <div className="mt-12 rounded-[22px] border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                {t('Also Built Into SupplySarthi', 'SupplySarthi में शामिल अन्य मॉड्यूल')}
              </p>
              <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#0F172A]">
                {t(
                  'Complete Back-Office Control — From Purchases to Tally XML',
                  'खरीद और स्टॉक से लेकर Tally XML तक पूरा कंट्रोल'
                )}
              </h3>
            </div>
            <Link
              to="/features"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:text-[#065F46] shrink-0"
            >
              {t('See All Features', 'सभी फीचर्स देखें')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                icon: RefreshCcw,
                title: t('Cheque & PDC Register', 'चेक व PDC रजिस्टर'),
                desc: t('Track deposit, clearing dates, PDC alerts & bounce reversals.', 'जमा/क्लियरिंग डेट, PDC अलर्ट और बाउंस रिवर्सल ट्रैक करें।'),
                badge: 'Growth+',
              },
              {
                icon: Lock,
                title: t('Credit Limits & Recovery', 'क्रेडिट लिमिट व रिकवरी'),
                desc: t('Automatic credit checks, overdue order pause & smart follow-up.', 'क्रेडिट लिमिट चेक, ओवरड्यू ऑर्डर पॉज़ और रिकवरी फॉलो-अप।'),
                badge: 'Growth+',
              },
              {
                icon: MessageSquareWarning,
                title: t('Notes & Complaints', 'क्रेडिट/डेबिट नोट व शिकायतें'),
                desc: t('Credit/debit notes & buyer complaints with photo evidence upload.', 'फोटो प्रूफ के साथ शिकायतें और लिंक किए गए क्रेडिट/डेबिट नोट।'),
                badge: 'All Plans',
              },
              {
                icon: Package,
                title: t('Purchases & Inventory', 'खरीद, वेंडर और स्टॉक'),
                desc: t('POs, GRN, vendor ledgers, stock movements & delivered rate edits.', 'वेंडर खाते, GRN, स्टॉक मूवमेंट और डिलीवरी रेट एडजस्टमेंट।'),
                badge: 'Growth+',
              },
              {
                icon: FileCode2,
                title: t('Tally XML Export', 'Tally XML एक्सपोर्ट'),
                desc: t('Balanced Sales, Receipt, Credit & Debit Note vouchers for TallyPrime.', 'TallyPrime के लिए Sales, Receipt और Note वाउचर एक्सपोर्ट।'),
                badge: 'Growth+',
              },
              {
                icon: BarChart3,
                title: t('25 Reports & Analytics', '25 रिपोर्ट व एनालिटिक्स'),
                desc: t('Excel-safe exports, DSO trends, cohorts & customer concentration.', 'DSO ट्रेंड, ग्राहक विश्लेषण और सुरक्षित Excel एक्सपोर्ट।'),
                badge: 'Growth+',
              },
              {
                icon: Palette,
                title: t('Branding & Templates', 'ब्रांडिंग व डॉक्यूमेंट टेम्पलेट'),
                desc: t('Logo, signature, brand colors & A4 challan/invoice PDF layouts.', 'लोगो, सिग्नेचर और A4 चालान/इनवॉइस PDF टेम्पलेट।'),
                badge: 'Growth+',
              },
              {
                icon: Users,
                title: t('8 Staff Roles & Audit Logs', '8 स्टाफ रोल व ऑडिट लॉग'),
                desc: t('Separate rights for owner, accountant, sales, dispatch & delivery.', 'मालिक, अकाउंटेंट, सेल्स, डिस्पैच और डिलीवरी स्टाफ के अलग अधिकार।'),
                badge: 'All Plans',
              },
              {
                icon: Smartphone,
                title: t('Buyer Portal & Edit Window', 'बायर पोर्टल व एडिट विंडो'),
                desc: t('Multi-site ordering, supplier switcher, offline cart & cut-off rules.', 'मल्टी-साइट ऑर्डरिंग, ऑफलाइन कार्ट, QR इनवाइट और कट-ऑफ नियम।'),
                badge: 'All Plans',
              },
              {
                icon: FileText,
                title: t('Free B2B Tools', 'फ्री B2B टूल्स'),
                desc: t('Free challan generator, billing & missed-revenue calculators.', 'फ्री चालान जनरेटर और बकाया/बिलिंग कैलकुलेटर।'),
                badge: 'Free',
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 flex flex-col gap-2 hover:border-[#BBF7D0] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#047857]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                      {mod.badge}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#0F172A] leading-snug">{mod.title}</p>
                  <p className="text-xs text-[#64748B] leading-relaxed">{mod.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
