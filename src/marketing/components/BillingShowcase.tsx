import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, RotateCcw } from 'lucide-react';
import { formatINR } from '@/utils/formatters';
import { MONTHLY_BILLING_CHALLANS, MONTHLY_BILLING_META } from '../data/demoData';
import { computeConsolidatedInvoice } from '../utils/demoCalculations';

export function BillingShowcase() {
  const [generated, setGenerated] = useState(false);
  const [isInterState, setIsInterState] = useState(false);
  const [showPreviewDetail, setShowPreviewDetail] = useState(false);

  const summary = useMemo(
    () =>
      computeConsolidatedInvoice(MONTHLY_BILLING_CHALLANS, {
        isInterState,
        gstRegistered: true,
      }),
    [isInterState]
  );

  function handleReset() {
    setGenerated(false);
    setShowPreviewDetail(false);
  }

  return (
    <section
      id="monthly-billing-showcase"
      className="bg-[#052E16] py-16 sm:py-24 text-white"
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#86EFAC]">
              Monthly Consolidated Billing Demonstration
            </p>
            <h2 className="mt-2 font-display text-[clamp(2rem,3.6vw,3rem)] font-bold tracking-[-0.025em] leading-[1.1] text-white">
              31 Delivery Challans. One Monthly GST Invoice.
            </h2>
            <p className="mt-3 text-base text-emerald-100/85 leading-relaxed">
              Deliver every day and bill your customer at month-end. Combine eligible unbilled
              deliveries into a consolidated GST invoice — with automatic Tax Invoice vs Bill of
              Supply and CGST+SGST vs IGST detection.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-2xl border border-emerald-700/70 shadow-lg">
              <img
                src="/images/landing/billing-office.jpg"
                alt="Clean modern Indian office desk showing financial GST billing dashboard and printed tax invoices"
                loading="lazy"
                className="w-full h-[190px] sm:h-[210px] object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#052E16]/70 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs text-white">
                <span className="font-semibold">Auto GST &amp; PoS Detection</span>
                <span className="rounded-md bg-[#16A34A] px-2 py-0.5 text-[10px] font-bold uppercase">
                  A4 B&amp;W PDF
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: 31 Daily Delivery Challans */}
          <div className="lg:col-span-5 flex flex-col rounded-[14px] border border-emerald-800/80 bg-[#14532D]/40 overflow-hidden">
            <div className="flex items-center justify-between border-b border-emerald-800/80 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                December 2026 Challans ({MONTHLY_BILLING_CHALLANS.length})
              </p>
              <span className="text-[11px] text-emerald-200/80">Sample GST 5%</span>
            </div>
            <ul className="max-h-[340px] overflow-y-auto divide-y divide-emerald-900/70 px-4 py-1 text-xs">
              {MONTHLY_BILLING_CHALLANS.map((ch) => (
                <li key={ch.challanNo} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-emerald-200">{ch.dateLabel}</span>
                    <span className="font-mono font-semibold text-white">{ch.challanNo}</span>
                    <span className="hidden sm:inline text-emerald-200/70">{ch.itemsSummary}</span>
                  </div>
                  <span className="font-mono font-medium text-white tabular-nums">
                    {formatINR(ch.taxableAmount)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-emerald-800/80 bg-[#052E16]/60 px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-emerald-200">Total Taxable ({summary.challanCount} challans)</span>
              <span className="font-mono font-bold text-white tabular-nums">
                {formatINR(summary.taxableAmount)}
              </span>
            </div>
          </div>

          {/* Centre: Consolidation Controls */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center gap-3 py-2">
            <div className="w-full rounded-xl border border-emerald-800 bg-[#14532D]/50 p-2 text-[11px]">
              <p className="text-center text-emerald-200 font-medium mb-1.5">Tax Supply Type</p>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setIsInterState(false)}
                  className={`rounded-md py-1 font-semibold transition-colors ${
                    !isInterState ? 'bg-white text-[#052E16]' : 'text-emerald-100 hover:bg-emerald-800/60'
                  }`}
                >
                  Intra
                </button>
                <button
                  type="button"
                  onClick={() => setIsInterState(true)}
                  className={`rounded-md py-1 font-semibold transition-colors ${
                    isInterState ? 'bg-white text-[#052E16]' : 'text-emerald-100 hover:bg-emerald-800/60'
                  }`}
                >
                  Inter
                </button>
              </div>
            </div>

            <button
              type="button"
              id="generate-monthly-invoice-btn"
              onClick={() => setGenerated(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-3 text-xs font-bold text-white shadow-sm hover:bg-[#15803D] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Generate Monthly Invoice
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              id="reset-monthly-invoice-btn"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-200 hover:text-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Example
            </button>
          </div>

          {/* Right: Consolidated Monthly GST Invoice Preview */}
          <div className="lg:col-span-5 rounded-[14px] border border-[#E2E8F0] bg-white p-5 sm:p-6 text-[#0F172A] shadow-xl flex flex-col justify-between">
            {!generated ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center py-10 space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
                  <FileText className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-base font-bold text-[#0F172A]">Ready to Consolidate</p>
                <p className="max-w-xs text-xs text-[#64748B] leading-relaxed">
                  Click &ldquo;Generate Monthly Invoice&rdquo; to combine all {summary.challanCount}{' '}
                  sample delivery challans into one mathematically reconciled GST Tax Invoice.
                </p>
              </div>
            ) : (
              <div id="consolidated-invoice-preview" className="space-y-4">
                <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[10px] font-semibold text-[#14532D]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Consolidated Demonstration Invoice
                    </span>
                    <h3 className="mt-2 text-base font-bold text-[#0F172A]">
                      {MONTHLY_BILLING_META.businessName}
                    </h3>
                    <p className="font-mono text-[11px] text-[#64748B]">
                      GSTIN: {MONTHLY_BILLING_META.businessGstin}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-xs font-bold text-[#15803D]">
                      {MONTHLY_BILLING_META.invoiceNumber}
                    </p>
                    <p className="text-[11px] text-[#64748B]">{MONTHLY_BILLING_META.billingMonth}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                  <div>
                    <span className="text-[#64748B] block">Customer</span>
                    <strong className="text-[#0F172A]">{MONTHLY_BILLING_META.customerName}</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Delivery Site</span>
                    <strong className="text-[#0F172A]">{MONTHLY_BILLING_META.deliverySite}</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Included Deliveries</span>
                    <strong className="font-mono text-[#15803D]">{summary.challanCount} Challans</strong>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Tax Mode</span>
                    <strong>{isInterState ? 'IGST (5%)' : 'CGST 2.5% + SGST 2.5%'}</strong>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#475569]">Taxable Amount</span>
                    <span className="font-mono font-medium tabular-nums">{formatINR(summary.taxableAmount)}</span>
                  </div>
                  {!isInterState ? (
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
                  ) : (
                    <div className="flex justify-between">
                      <span className="text-[#475569]">IGST @ 5%</span>
                      <span className="font-mono font-medium tabular-nums">{formatINR(summary.igstAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#E2E8F0] pt-2.5 text-base font-bold text-[#0F172A]">
                    <span>Invoice Total</span>
                    <span id="consolidated-invoice-total" className="font-mono text-[#15803D] tabular-nums">
                      {formatINR(summary.grandTotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPreviewDetail((p) => !p)}
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 text-xs font-semibold text-[#0F172A] hover:border-[#15803D] hover:text-[#15803D] transition-colors"
                >
                  {showPreviewDetail ? 'Hide Calculation Summary' : 'Preview Invoice'}
                </button>

                {showPreviewDetail && (
                  <p className="rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] p-3 text-[11px] text-[#14532D] leading-relaxed">
                    Calculated using SupplySarthi&apos;s live <code>calculateGSTLine()</code> rule.
                    All 31 sample delivery challans (DC-001 to DC-031) are summed line-by-line
                    without writing anything to the production database.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

