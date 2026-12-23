import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { formatINR } from '@/utils/formatters';
import { MONTHLY_BILLING_CHALLANS, MONTHLY_BILLING_META } from '../data/demoData';
import { useMarketingLang } from '../context/LanguageContext';
import { computeConsolidatedInvoice } from '../utils/demoCalculations';
import { trackMarketingEvent } from '../utils/marketingAnalytics';

export function BillingShowcase() {
  const { t } = useMarketingLang();
  const [generated, setGenerated] = useState(false);
  const [isConsolidating, setIsConsolidating] = useState(false);
  const [isInterState, setIsInterState] = useState(false);
  const [isGstInvoice, setIsGstInvoice] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const summary = useMemo(
    () =>
      computeConsolidatedInvoice(MONTHLY_BILLING_CHALLANS, {
        isInterState,
        gstRegistered: isGstInvoice,
      }),
    [isInterState, isGstInvoice]
  );

  const visibleChallans = expanded
    ? MONTHLY_BILLING_CHALLANS
    : MONTHLY_BILLING_CHALLANS.slice(0, 3);
  const remainingChallans = MONTHLY_BILLING_CHALLANS.slice(3);
  const remainingTotal = remainingChallans.reduce((acc, ch) => acc + ch.taxableAmount, 0);

  function handleGenerate() {
    setIsConsolidating(true);
    trackMarketingEvent('billing_demo_generate', {
      taxType: isGstInvoice ? (isInterState ? 'IGST' : 'CGST_SGST') : 'BOS',
      challans: MONTHLY_BILLING_CHALLANS.length,
    });
    trackMarketingEvent('monthly_invoice_demo', {
      challans: MONTHLY_BILLING_CHALLANS.length,
    });
    window.setTimeout(() => {
      setIsConsolidating(false);
      setGenerated(true);
    }, 650);
  }

  function handleReset() {
    setGenerated(false);
    setIsConsolidating(false);
  }

  async function handleDownloadSamplePdf() {
    trackMarketingEvent('sample_invoice_download', {
      taxType: isGstInvoice ? (isInterState ? 'IGST' : 'CGST_SGST') : 'BOS',
    });
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });

    // Watermark Banner
    doc.setFillColor(254, 243, 199);
    doc.rect(40, 32, 515, 26, 'F');
    doc.setTextColor(146, 64, 14);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('SAMPLE — NOT FOR COMMERCIAL USE (DEMONSTRATION ONLY)', 297.5, 49, { align: 'center' });

    // Title & Header
    doc.setTextColor(5, 46, 37);
    doc.setFontSize(20);
    doc.text(isGstInvoice ? 'TAX INVOICE (SAMPLE)' : 'BILL OF SUPPLY (SAMPLE)', 40, 92);

    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.setFont('helvetica', 'normal');
    doc.text(`Supplier: ${MONTHLY_BILLING_META.businessName}`, 40, 114);
    doc.text(`GSTIN: ${MONTHLY_BILLING_META.businessGstin}`, 40, 129);
    doc.text(`Billing Period: ${MONTHLY_BILLING_META.billingMonth}`, 40, 144);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`Ref: ${MONTHLY_BILLING_META.invoiceNumber}`, 400, 114);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(`Customer: ${MONTHLY_BILLING_META.customerName}`, 400, 129);
    doc.text(`Site: ${MONTHLY_BILLING_META.deliverySite}`, 400, 144);

    // Table Header
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.rect(40, 170, 515, 24, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('Particulars / Consolidated Delivery Reference', 50, 186);
    doc.text('Challans', 350, 186);
    doc.text('Amount (INR)', 545, 186, { align: 'right' });

    // Line Row
    doc.setFont('helvetica', 'normal');
    doc.text('Consolidated Daily B2B Supplies (DC-001 to DC-031)', 50, 214);
    doc.text(String(summary.challanCount), 368, 214);
    doc.text(summary.taxableAmount.toFixed(2), 545, 214, { align: 'right' });

    // Totals Block
    let y = 260;
    doc.line(320, y - 14, 555, y - 14);
    doc.text('Taxable Amount:', 330, y);
    doc.text(`INR ${summary.taxableAmount.toFixed(2)}`, 545, y, { align: 'right' });
    y += 18;
    if (isGstInvoice && !isInterState) {
      doc.text('CGST @ 2.5%:', 330, y);
      doc.text(`INR ${summary.cgstAmount.toFixed(2)}`, 545, y, { align: 'right' });
      y += 18;
      doc.text('SGST @ 2.5%:', 330, y);
      doc.text(`INR ${summary.sgstAmount.toFixed(2)}`, 545, y, { align: 'right' });
      y += 18;
    } else if (isGstInvoice && isInterState) {
      doc.text('IGST @ 5%:', 330, y);
      doc.text(`INR ${summary.igstAmount.toFixed(2)}`, 545, y, { align: 'right' });
      y += 18;
    }
    doc.setFillColor(236, 253, 245);
    doc.rect(320, y - 4, 235, 28, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(5, 46, 37);
    doc.text('Total Payable:', 330, y + 14);
    doc.text(`INR ${summary.grandTotal.toFixed(2)}`, 545, y + 14, { align: 'right' });

    // Challan References
    y += 58;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text('Included Sample Delivery Challans:', 40, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    const refs = MONTHLY_BILLING_CHALLANS.map((c) => c.challanNo).join(', ');
    const splitRefs = doc.splitTextToSize(refs, 515);
    doc.text(splitRefs, 40, y);

    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      'Generated via SupplySarthi Interactive Demo (https://supplysarthi.in). Fictional sample data only.',
      40,
      790
    );

    doc.save('SupplySarthi-Sample-Monthly-Invoice.pdf');
  }

  return (
    <section
      id="monthly-billing-showcase"
      className="relative overflow-hidden bg-[#052E25] py-16 sm:py-24 lg:py-28 text-white"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 ss-dark-grid" />

      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center mb-12">
          <span className="inline-flex items-center rounded-full border border-emerald-700/70 bg-emerald-900/50 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#6EE7B7]">
            {t('Monthly Billing Made Simple', 'मासिक बिलिंग अब बेहद आसान')}
          </span>
          <h2 className="mt-4 font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-[-0.025em] leading-[1.1] text-white">
            {t('31 Delivery Challans. One Monthly Invoice.', '31 डिलीवरी चालान। एक मासिक बिल।')}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-emerald-100/80 leading-relaxed">
            {t(
              'Deliver products throughout the month and combine eligible delivery challans into a single customer invoice — with exact tax calculation and source challan references.',
              'पूरे महीने रोज़ डिलीवरी करें और महीने के अंत में सभी अनबिल्ड चालान को एक ही GST बिल या बिल ऑफ सप्लाई में जोड़ें।'
            )}
          </p>
        </div>

        {/* Mode Toggles Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
          <div
            role="group"
            aria-label="Invoice document type"
            className="inline-flex rounded-xl border border-emerald-800 bg-[#073B30] p-1 text-xs"
          >
            <button
              type="button"
              onClick={() => setIsGstInvoice(true)}
              className={`rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
                isGstInvoice ? 'bg-[#059669] text-white' : 'text-emerald-200 hover:text-white'
              }`}
            >
              GST Tax Invoice
            </button>
            <button
              type="button"
              onClick={() => setIsGstInvoice(false)}
              className={`rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
                !isGstInvoice ? 'bg-[#059669] text-white' : 'text-emerald-200 hover:text-white'
              }`}
            >
              Bill of Supply
            </button>
          </div>

          {isGstInvoice && (
            <div
              role="group"
              aria-label="GST supply type"
              className="inline-flex rounded-xl border border-emerald-800 bg-[#073B30] p-1 text-xs"
            >
              <button
                type="button"
                onClick={() => setIsInterState(false)}
                className={`rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
                  !isInterState ? 'bg-white text-[#052E25]' : 'text-emerald-200 hover:text-white'
                }`}
              >
                Intra-State (CGST + SGST)
              </button>
              <button
                type="button"
                onClick={() => setIsInterState(true)}
                className={`rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
                  isInterState ? 'bg-white text-[#052E25]' : 'text-emerald-200 hover:text-white'
                }`}
              >
                Inter-State (IGST)
              </button>
            </div>
          )}
        </div>

        {/* Two-Column Interactive Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT: Delivery Challan Register */}
          <div className="lg:col-span-5 flex flex-col rounded-[20px] border border-emerald-800/80 bg-[#073B30]/75 overflow-hidden shadow-lg">
            <div className="flex items-center justify-between border-b border-emerald-800/80 px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6EE7B7]">
                  Delivery Challan Register
                </p>
                <p className="mt-0.5 text-sm font-bold text-white">
                  {MONTHLY_BILLING_META.customerName}
                </p>
              </div>
              <div className="text-right">
                <span className="rounded-full bg-emerald-900/90 border border-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-100">
                  {MONTHLY_BILLING_CHALLANS.length} Challans
                </span>
                <p className="mt-1 text-[10px] text-emerald-200/75">{MONTHLY_BILLING_META.billingMonth}</p>
              </div>
            </div>

            <ul className="max-h-[320px] overflow-y-auto divide-y divide-emerald-900/80 px-5 py-2 text-xs">
              {visibleChallans.map((ch) => (
                <li key={ch.challanNo} className="flex items-center justify-between py-2.5 gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[#6EE7B7] font-semibold shrink-0">{ch.challanNo}</span>
                    <span className="text-emerald-200/80 shrink-0">{ch.dateLabel}</span>
                    <span className="hidden sm:inline truncate text-emerald-100/65">{ch.itemsSummary}</span>
                  </div>
                  <span className="font-mono font-semibold text-white tabular-nums shrink-0">
                    {formatINR(ch.taxableAmount)}
                  </span>
                </li>
              ))}

              {!expanded && (
                <li className="flex items-center justify-between py-3 text-emerald-200/85">
                  <span>{remainingChallans.length} additional sample challans (DC-004 to DC-031)</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatINR(remainingTotal)}
                  </span>
                </li>
              )}
            </ul>

            <div className="border-t border-emerald-800/80 bg-[#052E25]/80 px-5 py-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#6EE7B7] hover:text-white transition-colors"
              >
                {expanded ? (
                  <>
                    Show Summary <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    Expand All 31 Challans <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
              <div className="text-right">
                <p className="text-[10px] text-emerald-200/70">Total Taxable</p>
                <p className="font-mono text-sm font-bold text-white tabular-nums">
                  {formatINR(summary.taxableAmount)}
                </p>
              </div>
            </div>
          </div>

          {/* CENTER: Action Control */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center gap-3 py-2">
            <button
              type="button"
              id="generate-monthly-invoice-btn"
              disabled={isConsolidating}
              onClick={handleGenerate}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-[12px] bg-[#059669] px-3 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-950/40 hover:bg-[#10B981] transition-colors disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isConsolidating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Consolidating...
                </>
              ) : (
                <>
                  {t('Generate Monthly Invoice', 'मासिक बिल बनाएँ')}
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </>
              )}
            </button>

            <button
              type="button"
              id="reset-monthly-invoice-btn"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-200 hover:text-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Reset Demo', 'डेमो रीसेट करें')}
            </button>
          </div>

          {/* RIGHT: Generated Monthly Invoice Preview */}
          <div className="lg:col-span-5 rounded-[20px] border border-[#E2E8F0] bg-white p-5 sm:p-6 text-[#0F172A] shadow-2xl flex flex-col justify-between">
            {!generated && !isConsolidating ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center py-10 space-y-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#059669] border border-[#BBF7D0]">
                  <FileText className="h-7 w-7" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-lg font-bold text-[#0F172A]">
                    {t('Monthly Invoice Preview', 'मासिक बिल प्रीव्यू')}
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs sm:text-sm text-[#64748B] leading-relaxed">
                    Click &ldquo;Generate Monthly Invoice&rdquo; to combine all {summary.challanCount}{' '}
                    sample delivery challans into one reconciled invoice.
                  </p>
                </div>
                <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#92400E]">
                  Sample — Not For Commercial Use
                </span>
              </div>
            ) : isConsolidating ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center py-12 space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-[#059669]" aria-hidden="true" />
                <p className="text-sm font-bold text-[#0F172A]">Consolidating 31 Delivery Challans...</p>
                <p className="text-xs text-[#64748B]">Verifying quantities, rates and tax split</p>
              </div>
            ) : (
              <div id="consolidated-invoice-preview" className="space-y-4 animate-fade-in">
                <div className="rounded-lg bg-[#FEF3C7] border border-[#FDE68A] px-3 py-1.5 text-center text-[10px] font-bold uppercase tracking-wide text-[#92400E]">
                  Sample — Not For Commercial Use
                </div>

                <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-2.5 py-0.5 text-[10px] font-semibold text-[#047857]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {isGstInvoice ? 'GST Tax Invoice' : 'Bill of Supply'}
                    </span>
                    <h3 className="mt-2 font-display text-base font-bold text-[#0F172A]">
                      {MONTHLY_BILLING_META.businessName}
                    </h3>
                    <p className="font-mono text-[11px] text-[#64748B]">
                      GSTIN: {MONTHLY_BILLING_META.businessGstin}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs font-bold text-[#047857]">
                      {MONTHLY_BILLING_META.invoiceNumber}
                    </p>
                    <p className="text-[11px] text-[#64748B]">{MONTHLY_BILLING_META.billingMonth}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                  <div>
                    <span className="text-[#64748B] block">Customer</span>
                    <strong className="text-[#0F172A]">{MONTHLY_BILLING_META.customerName}</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Delivery Site</span>
                    <strong className="text-[#0F172A]">{MONTHLY_BILLING_META.deliverySite}</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Source Challans</span>
                    <strong className="font-mono text-[#047857]">DC-001 to DC-031 ({summary.challanCount})</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Tax Mode</span>
                    <strong>
                      {!isGstInvoice ? 'Exempt / BoS (0%)' : isInterState ? 'IGST (5%)' : 'CGST 2.5% + SGST 2.5%'}
                    </strong>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#475569]">Taxable Amount</span>
                    <span className="font-mono font-medium tabular-nums">{formatINR(summary.taxableAmount)}</span>
                  </div>
                  {isGstInvoice && !isInterState && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">CGST @ 2.5%</span>
                        <span className="font-mono font-medium tabular-nums">{formatINR(summary.cgstAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">SGST @ 2.5%</span>
                        <span className="font-mono font-medium tabular-nums">{formatINR(summary.sgstAmount)}</span>
                      </div>
                    </>
                  )}
                  {isGstInvoice && isInterState && (
                    <div className="flex justify-between">
                      <span className="text-[#475569]">IGST @ 5%</span>
                      <span className="font-mono font-medium tabular-nums">{formatINR(summary.igstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#E2E8F0] pt-2.5 text-base font-bold text-[#0F172A]">
                    <span>Final Payable Amount</span>
                    <span id="consolidated-invoice-total" className="font-mono text-[#047857] tabular-nums">
                      {formatINR(summary.grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="button"
                    id="download-sample-pdf-btn"
                    onClick={handleDownloadSamplePdf}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#047857] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#065F46] transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download Sample PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs font-semibold text-[#334155] hover:border-[#059669]/50 transition-colors"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
