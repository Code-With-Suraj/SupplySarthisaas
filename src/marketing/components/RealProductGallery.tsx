import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { useMarketingLang } from '../context/LanguageContext';

interface ProductShot {
  id: string;
  src: string;
  label: string;
  labelHi: string;
  title: string;
  description: string;
  urlPath: string;
  isPdf?: boolean;
}

interface GalleryGroup {
  id: string;
  label: string;
  labelHi: string;
  shots: ProductShot[];
}

const GALLERY_GROUPS: GalleryGroup[] = [
  {
    id: 'overview',
    label: 'Dashboard & Orders',
    labelHi: 'डैशबोर्ड व ऑर्डर',
    shots: [
      {
        id: 'dashboard',
        src: '/images/product/01-supplier-dashboard.png',
        label: 'Supplier Dashboard',
        labelHi: 'सप्लायर डैशबोर्ड',
        title: 'Live Supplier Dashboard Overview',
        description:
          'Track today’s orders, pending deliveries, monthly invoiced sales, total outstanding, overdue amount, quick actions, and live collection trends on one clean screen.',
        urlPath: 'app.supplysarthi.in/app',
      },
      {
        id: 'orders',
        src: '/images/product/02-order-management.png',
        label: 'Order Management',
        labelHi: 'ऑर्डर मैनेजमेंट',
        title: 'Centralised B2B Order Register',
        description:
          'View every order with customer site, delivery date, item count, total value, and real-time fulfilment status (Delivered, Partially Delivered, Pending).',
        urlPath: 'app.supplysarthi.in/app/orders',
      },
      {
        id: 'demand',
        src: '/images/product/03-demand-planning.png',
        label: 'Demand Planning',
        labelHi: 'डिमांड प्लानिंग',
        title: 'Morning Demand Planning & Procurement Sheet',
        description:
          'Automatically consolidate active customer orders into item-wise procurement totals with Pending to Procure quantities, B&W print sheet, WhatsApp share, and Excel export.',
        urlPath: 'app.supplysarthi.in/app/demand',
      },
    ],
  },
  {
    id: 'delivery',
    label: 'Deliveries & Challans',
    labelHi: 'डिलीवरी व चालान',
    shots: [
      {
        id: 'deliveries',
        src: '/images/product/04-delivery-management.png',
        label: 'Delivery Management',
        labelHi: 'डिलीवरी मैनेजमेंट',
        title: 'Partial & Full Delivery Tracking',
        description:
          'Record partial or full deliveries against orders, monitor POD status, check Billed vs Unbilled status per challan, and download challan PDFs in one click.',
        urlPath: 'app.supplysarthi.in/app/deliveries',
      },
      {
        id: 'challans',
        src: '/images/product/05-delivery-challans.png',
        label: 'Delivery Challans',
        labelHi: 'डिलीवरी चालान',
        title: 'Digital Delivery Challans (With or Without Rates)',
        description:
          'Compare Order Qty vs Delivered Qty and download clean A4 delivery challans — choose “Without Rates” for dispatch drivers or “With Rates” for billing verification.',
        urlPath: 'app.supplysarthi.in/app/challans',
      },
    ],
  },
  {
    id: 'pricing',
    label: 'Pricing Control',
    labelHi: 'प्राइसिंग कंट्रोल',
    shots: [
      {
        id: 'dynamic-pricing',
        src: '/images/product/07-dynamic-pricing.png',
        label: 'Customer-Wise Rates',
        labelHi: 'ग्राहक-वार रेट',
        title: 'Dynamic Customer-Wise & Site-Wise Pricing',
        description:
          'Maintain negotiated rates per customer with bulk % adjustments, effective rate visibility, and optional site-wise pricing unlocked on Growth & Business plans.',
        urlPath: 'app.supplysarthi.in/app/pricing',
      },
      {
        id: 'delivered-pricing',
        src: '/images/product/06-delivered-pricing.png',
        label: 'Delivered Rate Adjustment',
        labelHi: 'डिलीवर्ड रेट बदलाव',
        title: 'Adjust Billing Rates Before Invoicing',
        description:
          'Handle daily mandi or market rate revisions cleanly: update billing rates on unbilled deliveries individually or in bulk before generating monthly invoices.',
        urlPath: 'app.supplysarthi.in/app/delivered-pricing',
      },
    ],
  },
  {
    id: 'billing',
    label: 'GST Billing & PDF',
    labelHi: 'GST बिलिंग व PDF',
    shots: [
      {
        id: 'gst-invoices',
        src: '/images/product/08-gst-invoices.png',
        label: 'GST Invoice Register',
        labelHi: 'GST इनवॉइस रजिस्टर',
        title: 'GST & Invoice Management',
        description:
          'Auto-detects Tax Invoice vs Bill of Supply and CGST+SGST vs IGST per Indian GST rules, with posted status, outstanding balance, and instant A4 PDF downloads.',
        urlPath: 'app.supplysarthi.in/app/invoices',
      },
      {
        id: 'tax-invoice-pdf',
        src: '/images/product/09-tax-invoice-pdf.png',
        label: 'A4 Tax Invoice PDF',
        labelHi: 'A4 टैक्स इनवॉइस PDF',
        title: 'Print-Ready A4 GST Tax Invoice PDF',
        description:
          'Clean B&W-friendly Tax Invoice featuring Bill To / Ship To site details, HSN/SAC tax summary table, amount in words, bank details, and authorised signature block.',
        urlPath: 'Sample A4 PDF Output',
        isPdf: true,
      },
    ],
  },
  {
    id: 'ledger',
    label: 'Ledger & Notes',
    labelHi: 'लेजर व नोट्स',
    shots: [
      {
        id: 'customer-ledger',
        src: '/images/product/10-customer-ledger.png',
        label: 'Customer Ledger',
        labelHi: 'कस्टमर लेजर',
        title: 'Immutable Customer Receivables Ledger',
        description:
          'Audit-ready running balance combining Sales Invoices, Credit Notes, and Payments Received — complete with Statement PDF, Excel export, and WhatsApp Balance share.',
        urlPath: 'app.supplysarthi.in/app/ledger',
      },
      {
        id: 'ledger-pdf',
        src: '/images/product/11-ledger-statement-pdf.png',
        label: 'Ledger Statement PDF',
        labelHi: 'लेजर स्टेटमेंट PDF',
        title: 'Printable Customer Ledger Statement PDF',
        description:
          'Share clean black-and-white account statements with opening/total debit/credit columns and exact Dr/Cr closing balance for fast payment reconciliation.',
        urlPath: 'Sample Statement PDF Output',
        isPdf: true,
      },
      {
        id: 'notes',
        src: '/images/product/12-credit-debit-notes.png',
        label: 'Credit & Debit Notes',
        labelHi: 'क्रेडिट / डेबिट नोट',
        title: 'Credit Notes & Debit Notes Management',
        description:
          'Issue Credit Notes for complaints, returns, or rate differences and Debit Notes for additional charges — automatically reflected inside customer ledgers.',
        urlPath: 'app.supplysarthi.in/app/notes',
      },
    ],
  },
];

const ALL_SHOTS = GALLERY_GROUPS.flatMap((g) => g.shots);

export function RealProductGallery() {
  const { lang, t } = useMarketingLang();
  const [groupId, setGroupId] = useState(GALLERY_GROUPS[0].id);
  const [shotId, setShotId] = useState(GALLERY_GROUPS[0].shots[0].id);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const activeGroup = GALLERY_GROUPS.find((g) => g.id === groupId) ?? GALLERY_GROUPS[0];
  const activeShot = activeGroup.shots.find((s) => s.id === shotId) ?? activeGroup.shots[0];

  function handleSelectGroup(nextGroup: GalleryGroup) {
    setGroupId(nextGroup.id);
    setShotId(nextGroup.shots[0].id);
  }

  function openLightbox(shot: ProductShot) {
    const idx = ALL_SHOTS.findIndex((s) => s.id === shot.id);
    if (idx !== -1) setLightboxIndex(idx);
  }

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % ALL_SHOTS.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) => (i === null ? null : (i - 1 + ALL_SHOTS.length) % ALL_SHOTS.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex]);

  const lightboxShot = lightboxIndex !== null ? ALL_SHOTS[lightboxIndex] : null;

  return (
    <section
      id="real-product-screenshots"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center mb-10">
          <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">
            {t('Real Product Screenshots', 'असली सॉफ्टवेयर स्क्रीनशॉट')}
          </p>
          <h2 className="mt-2 font-display text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold tracking-[-0.025em] leading-[1.12] text-[#0F172A]">
            {t('Inside the Real SupplySarthi Workspace', 'SupplySarthi का असली डैशबोर्ड और बिल देखें')}
          </h2>
          <p className="mt-3 text-base text-[#475569]">
            {t(
              'Explore actual supplier screens, A4 GST invoices, delivery challans, and ledger PDFs — click any screen to zoom in.',
              'असली ऑर्डर, चालान, GST बिल PDF और लेजर स्क्रीन देखें — ज़ूम करने के लिए किसी भी स्क्रीन पर क्लिक करें।'
            )}
          </p>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Product screenshot categories"
          className="flex flex-wrap items-center justify-center gap-2 mb-6"
        >
          {GALLERY_GROUPS.map((group) => {
            const active = group.id === groupId;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectGroup(group)}
                className={`rounded-full border px-4 py-2 text-xs sm:text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                  active
                    ? 'border-[#047857] bg-[#047857] text-white shadow-sm'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#BBF7D0] hover:text-[#047857]'
                }`}
              >
                {lang === 'hi' ? group.labelHi : group.label}
              </button>
            );
          })}
        </div>

        {/* Main Showcase Card */}
        <div className="rounded-[24px] border border-[#E2E8F0] bg-white shadow-[0_20px_50px_-24px_rgba(5,46,37,0.18)] overflow-hidden">
          {/* Browser Chrome Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 sm:px-5 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FCA5A5]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FCD34D]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#86EFAC]" />
              </div>
              <span className="truncate rounded-md border border-[#E2E8F0] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#64748B]">
                {activeShot.urlPath}
              </span>
            </div>

            <button
              type="button"
              onClick={() => openLightbox(activeShot)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#059669]/50 hover:text-[#047857] transition-colors"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Zoom Full Screen', 'बड़ा करके देखें')}
            </button>
          </div>

          {/* Active Screenshot Display */}
          <button
            type="button"
            onClick={() => openLightbox(activeShot)}
            aria-label={`Open full screen view of ${activeShot.title}`}
            className={`group relative block w-full overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#059669] ${
              activeShot.isPdf ? 'bg-[#E2E8F0]/50 py-6 px-4' : 'bg-white'
            }`}
          >
            <img
              src={activeShot.src}
              alt={activeShot.title}
              loading="lazy"
              className={`mx-auto block transition-transform duration-300 group-hover:scale-[1.01] ${
                activeShot.isPdf
                  ? 'max-h-[560px] w-auto rounded-lg border border-[#CBD5E1] shadow-lg'
                  : 'w-full h-auto max-h-[600px] object-contain object-top'
              }`}
            />
            <span className="pointer-events-none absolute bottom-4 right-4 hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#0F172A]/80 px-3 py-1.5 text-xs font-semibold text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Click to inspect full resolution
            </span>
          </button>

          {/* Caption + Sub-Screen Switcher */}
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                  {lang === 'hi' ? activeShot.labelHi : activeShot.label}
                </p>
                <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-[#0F172A]">
                  {activeShot.title}
                </h3>
                <p className="mt-1 text-sm text-[#475569] leading-relaxed">
                  {activeShot.description}
                </p>
              </div>

              {/* Screen Switcher Pills within Active Category */}
              <div className="flex flex-wrap gap-2 shrink-0">
                {activeGroup.shots.map((shot) => {
                  const selected = shot.id === activeShot.id;
                  return (
                    <button
                      key={shot.id}
                      type="button"
                      onClick={() => setShotId(shot.id)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                        selected
                          ? 'border-[#059669] bg-[#ECFDF5] text-[#047857] shadow-sm'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#BBF7D0] hover:text-[#0F172A]'
                      }`}
                    >
                      {lang === 'hi' ? shot.labelHi : shot.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Compact Thumbnail Strip of All 12 Screens */}
        <div className="mt-6 flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
          {ALL_SHOTS.map((shot, idx) => {
            const isCurrent = shot.id === activeShot.id;
            const parentGroup = GALLERY_GROUPS.find((g) => g.shots.some((s) => s.id === shot.id));
            return (
              <button
                key={shot.id}
                type="button"
                onClick={() => {
                  if (parentGroup) setGroupId(parentGroup.id);
                  setShotId(shot.id);
                }}
                className={`group shrink-0 w-[132px] rounded-xl border p-1.5 text-left transition-all ${
                  isCurrent
                    ? 'border-[#059669] bg-[#ECFDF5] ring-2 ring-[#059669]/20'
                    : 'border-[#E2E8F0] bg-white hover:border-[#BBF7D0]'
                }`}
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                  <img
                    src={shot.src}
                    alt={`${idx + 1}. ${shot.label}`}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <p
                  className={`mt-1.5 truncate text-[10px] font-semibold px-0.5 ${
                    isCurrent ? 'text-[#047857]' : 'text-[#475569]'
                  }`}
                >
                  {lang === 'hi' ? shot.labelHi : shot.label}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Resolution Lightbox Modal */}
      {lightboxShot && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxShot.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 sm:p-6 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close full screen preview"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() =>
              setLightboxIndex((lightboxIndex - 1 + ALL_SHOTS.length) % ALL_SHOTS.length)
            }
            aria-label="Previous screenshot"
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <div className="max-w-[92vw] max-h-[88vh] flex flex-col items-center gap-3">
            <img
              src={lightboxShot.src}
              alt={lightboxShot.title}
              className="max-h-[78vh] w-auto rounded-xl bg-white shadow-2xl object-contain"
            />
            <div className="text-center text-white">
              <p className="text-sm font-bold">
                {lightboxIndex + 1} / {ALL_SHOTS.length} — {lightboxShot.title}
              </p>
              <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
                {lightboxShot.description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLightboxIndex((lightboxIndex + 1) % ALL_SHOTS.length)}
            aria-label="Next screenshot"
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 transition-colors"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </section>
  );
}

