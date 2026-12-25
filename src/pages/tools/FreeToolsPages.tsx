import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ArrowRight, Download, Plus, Trash2 } from 'lucide-react';
import { PublicPageLayout } from '@/components/public/PublicPageLayout';
import { PageHero } from '@/components/public/PageHero';
import { PageSEO } from '@/components/public/PageSEO';
import { buildBreadcrumbJsonLd } from '@/config/publicSeoConfig';
import { trackMarketingEvent } from '@/marketing/utils/marketingAnalytics';
import { downloadRowsAsExcel } from './toolsExcel';

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function ToolCtaBanner({ heading, body }: { heading: string; body: string }) {
  return (
    <section className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="max-w-2xl space-y-1.5">
        <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F172A]">{heading}</h2>
        <p className="text-sm text-[#334155] leading-relaxed">{body}</p>
      </div>
      <div className="flex flex-wrap gap-3 shrink-0">
        <Link
          to="/onboarding"
          onClick={() => trackMarketingEvent('trial_signup_click', { location: 'free_tool' })}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46]"
        >
          Start Free Trial
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/tools"
          className="inline-flex items-center rounded-lg border border-[#047857] bg-white px-4 py-2.5 text-sm font-semibold text-[#047857] hover:bg-[#F0FDF4]"
        >
          All Free Tools
        </Link>
      </div>
    </section>
  );
}

/* ============================================================
 * 1. Delivery Challan Generator (/tools/delivery-challan-generator)
 * ============================================================ */
interface ChallanLine {
  id: number;
  item: string;
  hsn: string;
  qty: number;
  unit: string;
  rate: number;
}

export function DeliveryChallanGeneratorPage() {
  const [supplierName, setSupplierName] = useState('Fresh Supply Co.');
  const [supplierAddress, setSupplierAddress] = useState('Mandi Yard, New Delhi');
  const [customerName, setCustomerName] = useState('Sample Hotel Pvt Ltd');
  const [customerSite, setCustomerSite] = useState('Main Kitchen');
  const [challanNo, setChallanNo] = useState('DC-2026-001');
  const [challanDate, setChallanDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [lines, setLines] = useState<ChallanLine[]>([
    { id: 1, item: 'Fresh Tomato', hsn: '0702', qty: 25, unit: 'KG', rate: 32 },
    { id: 2, item: 'Potato', hsn: '0701', qty: 50, unit: 'KG', rate: 24 },
  ]);

  const totalAmount = useMemo(
    () => lines.reduce((sum, l) => sum + Math.max(0, l.qty) * Math.max(0, l.rate), 0),
    [lines]
  );

  function addLine() {
    setLines((prev) => [
      ...prev,
      { id: Date.now(), item: '', hsn: '', qty: 1, unit: 'KG', rate: 0 },
    ]);
  }

  function updateLine(id: number, patch: Partial<ChallanLine>) {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function exportPdf() {
    trackMarketingEvent('tool_usage', { tool: 'delivery_challan_generator', action: 'export_pdf' });
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('DELIVERY CHALLAN', 14, 18);
    doc.setFontSize(10);
    doc.text(`Challan No: ${challanNo}`, 140, 14);
    doc.text(`Date: ${challanDate}`, 140, 20);
    doc.text(`From: ${supplierName}`, 14, 28);
    doc.text(supplierAddress, 14, 33);
    doc.text(`To: ${customerName} (${customerSite})`, 14, 42);

    autoTable(doc, {
      startY: 50,
      head: [['#', 'Item Description', 'HSN', 'Qty', 'Unit', 'Rate (INR)', 'Amount (INR)']],
      body: lines.map((l, idx) => [
        idx + 1,
        l.item || '-',
        l.hsn || '-',
        l.qty,
        l.unit,
        l.rate.toFixed(2),
        (l.qty * l.rate).toFixed(2),
      ]),
      foot: [['', '', '', '', '', 'Estimated Total', totalAmount.toFixed(2)]],
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 120;
    doc.setFontSize(9);
    doc.text('Receiver Signature: ______________________', 14, finalY + 18);
    doc.text('Authorized Signatory: ____________________', 120, finalY + 18);
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text('Generated locally with SupplySarthi Free Delivery Challan Generator (supplysarthi.in).', 14, finalY + 30);
    doc.save(`Delivery-Challan-${challanNo || 'draft'}.pdf`);
  }

  function exportExcel() {
    trackMarketingEvent('tool_usage', { tool: 'delivery_challan_generator', action: 'export_excel' });
    void downloadRowsAsExcel({
      filename: `Delivery-Challan-${challanNo || 'draft'}.xlsx`,
      sheetName: 'Delivery Challan',
      title: `Delivery Challan — ${challanNo}`,
      subtitle: `From: ${supplierName} | To: ${customerName} (${customerSite}) | Date: ${challanDate}`,
      headers: ['#', 'Item Description', 'HSN', 'Qty', 'Unit', 'Rate (INR)', 'Amount (INR)'],
      rows: [
        ...lines.map((l, idx) => [idx + 1, l.item, l.hsn, l.qty, l.unit, l.rate, l.qty * l.rate]),
        ['', '', '', '', '', 'Total', totalAmount],
      ],
    });
  }

  return (
    <PublicPageLayout>
      <PageSEO
        title="Free Delivery Challan Generator (PDF & Excel) | SupplySarthi"
        description="Create a professional B2B delivery challan online for free and download as PDF or Excel. Runs locally in your browser—no login or data storage."
        path="/tools/delivery-challan-generator"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Free Tools', path: '/tools' },
            { name: 'Delivery Challan Generator', path: '/tools/delivery-challan-generator' },
          ]),
        ]}
      />
      <PageHero
        eyebrow="Free B2B Utility"
        title="Free Delivery Challan Generator"
        description="Generate clean, printable delivery challans with item descriptions, HSN codes, quantities, and receiver sign-off. Export instantly to PDF or Excel."
        breadcrumbs={[
          { label: 'Free Tools', to: '/tools' },
          { label: 'Delivery Challan Generator' },
        ]}
      />

      <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-8 shadow-sm space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block text-xs font-semibold text-[#334155]">
              Supplier Name
              <input value={supplierName} onChange={(e) => setSupplierName(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]" />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              Supplier Address
              <input value={supplierAddress} onChange={(e) => setSupplierAddress(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]" />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              Challan Number
              <input value={challanNo} onChange={(e) => setChallanNo(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]" />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              Customer Name
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]" />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              Delivery Site / Branch
              <input value={customerSite} onChange={(e) => setCustomerSite(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]" />
            </label>
            <label className="block text-xs font-semibold text-[#334155]">
              Challan Date
              <input type="date" value={challanDate} onChange={(e) => setChallanDate(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]" />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <tr>
                  <th className="px-3 py-2.5 font-semibold text-[#334155]">Item Description</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-24">HSN</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-24">Qty</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-24">Unit</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-28">Rate (₹)</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-28 text-right">Amount</th>
                  <th className="px-2 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {lines.map((l) => (
                  <tr key={l.id}>
                    <td className="px-2 py-2">
                      <input value={l.item} onChange={(e) => updateLine(l.id, { item: e.target.value })} placeholder="Item name" className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-sm" />
                    </td>
                    <td className="px-2 py-2">
                      <input value={l.hsn} onChange={(e) => updateLine(l.id, { hsn: e.target.value })} placeholder="HSN" className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-sm" />
                    </td>
                    <td className="px-2 py-2">
                      <input type="number" min="0" step="0.01" value={l.qty} onChange={(e) => updateLine(l.id, { qty: Number(e.target.value) })} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-sm tabular-nums" />
                    </td>
                    <td className="px-2 py-2">
                      <input value={l.unit} onChange={(e) => updateLine(l.id, { unit: e.target.value })} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-sm" />
                    </td>
                    <td className="px-2 py-2">
                      <input type="number" min="0" step="0.01" value={l.rate} onChange={(e) => updateLine(l.id, { rate: Number(e.target.value) })} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-sm tabular-nums" />
                    </td>
                    <td className="px-2 py-2 text-right font-semibold tabular-nums text-[#0F172A]">
                      {formatInr(Math.max(0, l.qty) * Math.max(0, l.rate))}
                    </td>
                    <td className="px-2 py-2 text-right">
                      {lines.length > 1 && (
                        <button type="button" onClick={() => setLines((prev) => prev.filter((x) => x.id !== l.id))} aria-label="Remove item" className="p-1 text-[#94A3B8] hover:text-[#DC2626]">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-4">
            <button type="button" onClick={addLine} className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Item Row
            </button>
            <div className="text-right">
              <p className="text-xs text-[#64748B]">Estimated Challan Value (Excl. Tax)</p>
              <p className="font-display text-2xl font-extrabold text-[#047857] tabular-nums">{formatInr(totalAmount)}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={exportPdf} className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46]">
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF Challan
            </button>
            <button type="button" onClick={exportExcel} className="inline-flex items-center gap-2 rounded-lg border border-[#047857] bg-white px-5 py-2.5 text-sm font-semibold text-[#047857] hover:bg-[#F0FDF4]">
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Excel (.xlsx)
            </button>
          </div>
          <p className="text-xs text-[#64748B]">
            Privacy note: This tool runs entirely in your browser. None of your business details or item lists are sent to or saved on our servers. Confirm statutory challan format requirements under GST rules with your Chartered Accountant.
          </p>
        </div>

        <ToolCtaBanner
          heading="Need to Convert 30 Daily Challans into One Monthly GST Invoice?"
          body="Stop generating manual challans one by one. SupplySarthi tracks delivered quantities, digital POD, unbilled challans, and consolidates them into one GST invoice automatically."
        />
      </div>
    </PublicPageLayout>
  );
}

/* ============================================================
 * 2. Monthly Supply Billing Calculator (/tools/monthly-supply-billing-calculator)
 * ============================================================ */
interface BillingEntry {
  id: number;
  date: string;
  challan: string;
  item: string;
  qty: number;
  rate: number;
  gstPct: number;
}

export function MonthlySupplyBillingCalculatorPage() {
  const [customerName, setCustomerName] = useState('Sample Hotel Pvt Ltd');
  const [entries, setEntries] = useState<BillingEntry[]>([
    { id: 1, date: '2026-12-01', challan: 'DC-001', item: 'Fresh Tomato', qty: 30, rate: 30, gstPct: 0 },
    { id: 2, date: '2026-12-08', challan: 'DC-008', item: 'Fresh Tomato', qty: 25, rate: 36, gstPct: 0 },
    { id: 3, date: '2026-12-10', challan: 'DC-010', item: 'Paneer Fresh', qty: 10, rate: 340, gstPct: 5 },
  ]);

  const summary = useMemo(() => {
    let taxable = 0;
    let tax = 0;
    for (const e of entries) {
      const amt = Math.max(0, e.qty) * Math.max(0, e.rate);
      const gst = (amt * Math.max(0, e.gstPct)) / 100;
      taxable += amt;
      tax += gst;
    }
    return { taxable, tax, total: taxable + tax };
  }, [entries]);

  function exportExcel() {
    trackMarketingEvent('tool_usage', { tool: 'monthly_supply_billing_calculator', action: 'export_excel' });
    void downloadRowsAsExcel({
      filename: 'Monthly-Supply-Billing-Summary.xlsx',
      sheetName: 'Monthly Billing',
      title: `Monthly Consolidated Billing Estimate — ${customerName}`,
      subtitle: 'Illustrative calculation only. Verify applicable GST rates and time-of-supply rules with your CA.',
      headers: ['Date', 'Challan No.', 'Item', 'Qty', 'Rate (INR)', 'Taxable Value (INR)', 'GST %', 'GST Amount (INR)', 'Line Total (INR)'],
      rows: [
        ...entries.map((e) => {
          const taxable = e.qty * e.rate;
          const gst = (taxable * e.gstPct) / 100;
          return [e.date, e.challan, e.item, e.qty, e.rate, taxable, e.gstPct, gst, taxable + gst];
        }),
        ['', '', 'TOTAL', '', '', summary.taxable, '', summary.tax, summary.total],
      ],
    });
  }

  return (
    <PublicPageLayout>
      <PageSEO
        title="Monthly Supply Billing Calculator (Daily Challans to Total) | SupplySarthi"
        description="Calculate consolidated monthly billing totals from daily delivery challans while preserving different daily rates and illustrative GST percentages."
        path="/tools/monthly-supply-billing-calculator"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Free Tools', path: '/tools' },
            { name: 'Monthly Supply Billing Calculator', path: '/tools/monthly-supply-billing-calculator' },
          ]),
        ]}
      />
      <PageHero
        eyebrow="Free B2B Calculator"
        title="Monthly Supply Billing Calculator"
        description="Combine multiple daily delivery entries into one consolidated monthly estimate without silently averaging changing daily rates."
        breadcrumbs={[
          { label: 'Free Tools', to: '/tools' },
          { label: 'Monthly Supply Billing Calculator' },
        ]}
      />

      <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-8 shadow-sm space-y-6">
          <label className="block max-w-sm text-xs font-semibold text-[#334155]">
            Customer Name (for Excel label)
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]" />
          </label>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <tr>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-32">Date</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-28">Challan</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155]">Item</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-20">Qty</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-24">Rate (₹)</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-20">GST %</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] w-28 text-right">Line Total</th>
                  <th className="px-2 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {entries.map((e) => {
                  const taxable = Math.max(0, e.qty) * Math.max(0, e.rate);
                  const total = taxable + (taxable * Math.max(0, e.gstPct)) / 100;
                  return (
                    <tr key={e.id}>
                      <td className="px-2 py-2"><input type="date" value={e.date} onChange={(ev) => setEntries((p) => p.map((x) => x.id === e.id ? { ...x, date: ev.target.value } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-xs" /></td>
                      <td className="px-2 py-2"><input value={e.challan} onChange={(ev) => setEntries((p) => p.map((x) => x.id === e.id ? { ...x, challan: ev.target.value } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-xs" /></td>
                      <td className="px-2 py-2"><input value={e.item} onChange={(ev) => setEntries((p) => p.map((x) => x.id === e.id ? { ...x, item: ev.target.value } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-xs" /></td>
                      <td className="px-2 py-2"><input type="number" min="0" step="0.01" value={e.qty} onChange={(ev) => setEntries((p) => p.map((x) => x.id === e.id ? { ...x, qty: Number(ev.target.value) } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-xs tabular-nums" /></td>
                      <td className="px-2 py-2"><input type="number" min="0" step="0.01" value={e.rate} onChange={(ev) => setEntries((p) => p.map((x) => x.id === e.id ? { ...x, rate: Number(ev.target.value) } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-xs tabular-nums" /></td>
                      <td className="px-2 py-2"><input type="number" min="0" max="28" step="0.5" value={e.gstPct} onChange={(ev) => setEntries((p) => p.map((x) => x.id === e.id ? { ...x, gstPct: Number(ev.target.value) } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-xs tabular-nums" /></td>
                      <td className="px-2 py-2 text-right font-semibold tabular-nums">{formatInr(total)}</td>
                      <td className="px-2 py-2 text-right">
                        {entries.length > 1 && (
                          <button type="button" onClick={() => setEntries((p) => p.filter((x) => x.id !== e.id))} aria-label="Remove row" className="p-1 text-[#94A3B8] hover:text-[#DC2626]"><Trash2 className="h-4 w-4" /></button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-4">
            <button type="button" onClick={() => setEntries((p) => [...p, { id: Date.now(), date: new Date().toISOString().slice(0, 10), challan: `DC-0${p.length + 1}`, item: '', qty: 1, rate: 0, gstPct: 0 }])} className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add Delivery Row
            </button>
            <div className="grid grid-cols-3 gap-4 text-right">
              <div><p className="text-[11px] text-[#64748B]">Taxable</p><p className="font-bold tabular-nums text-[#0F172A]">{formatInr(summary.taxable)}</p></div>
              <div><p className="text-[11px] text-[#64748B]">Est. GST</p><p className="font-bold tabular-nums text-[#0F172A]">{formatInr(summary.tax)}</p></div>
              <div><p className="text-[11px] text-[#64748B]">Grand Total</p><p className="font-display text-lg font-extrabold tabular-nums text-[#047857]">{formatInr(summary.total)}</p></div>
            </div>
          </div>

          <button type="button" onClick={exportExcel} className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46]">
            <Download className="h-4 w-4" aria-hidden="true" /> Export Summary to Excel
          </button>
          <p className="text-xs text-[#64748B]">
            Disclaimer: Tax figures calculated here are illustrative estimates only and do not constitute GST compliance or legal advice. Always verify HSN codes, GST rates, and eligibility for periodic consolidated invoicing with a qualified Chartered Accountant.
          </p>
        </div>

        <ToolCtaBanner
          heading="Automate Monthly Consolidated GST Invoicing"
          body="Inside SupplySarthi, select unbilled delivery challans for any customer or site and generate one GST invoice with duplicate-billing protection and automatic ledger posting."
        />
      </div>
    </PublicPageLayout>
  );
}

/* ============================================================
 * 3. Customer Outstanding Calculator (/tools/customer-outstanding-calculator)
 * ============================================================ */
interface InvoiceRow {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  amount: number;
  received: number;
}

export function CustomerOutstandingCalculatorPage() {
  const [rows, setRows] = useState<InvoiceRow[]>([
    { id: 1, invoiceNo: 'INV-101', invoiceDate: '2026-09-20', amount: 45000, received: 20000 },
    { id: 2, invoiceNo: 'INV-108', invoiceDate: '2026-11-10', amount: 32000, received: 0 },
    { id: 3, invoiceNo: 'INV-115', invoiceDate: '2026-12-12', amount: 18500, received: 0 },
  ]);

  const buckets = useMemo(() => {
    const todayMs = Date.now();
    const res = { b0_30: 0, b31_60: 0, b61_90: 0, b90plus: 0, totalDue: 0 };
    for (const r of rows) {
      const balance = Math.max(0, r.amount - r.received);
      if (balance <= 0) continue;
      const days = Math.max(0, Math.floor((todayMs - new Date(r.invoiceDate).getTime()) / 86400000));
      res.totalDue += balance;
      if (days <= 30) res.b0_30 += balance;
      else if (days <= 60) res.b31_60 += balance;
      else if (days <= 90) res.b61_90 += balance;
      else res.b90plus += balance;
    }
    return res;
  }, [rows]);

  function exportExcel() {
    trackMarketingEvent('tool_usage', { tool: 'customer_outstanding_calculator', action: 'export_excel' });
    const todayMs = Date.now();
    void downloadRowsAsExcel({
      filename: 'Customer-Outstanding-Ageing.xlsx',
      sheetName: 'Ageing Summary',
      title: 'Customer Outstanding & Ageing Summary',
      subtitle: 'Calculated locally using SupplySarthi Free Outstanding Calculator.',
      headers: ['Invoice No.', 'Invoice Date', 'Invoice Amount (INR)', 'Received (INR)', 'Balance Due (INR)', 'Age (Days)'],
      rows: [
        ...rows.map((r) => [
          r.invoiceNo,
          r.invoiceDate,
          r.amount,
          r.received,
          Math.max(0, r.amount - r.received),
          Math.max(0, Math.floor((todayMs - new Date(r.invoiceDate).getTime()) / 86400000)),
        ]),
        ['', '', '', 'Total Outstanding', buckets.totalDue, ''],
      ],
    });
  }

  return (
    <PublicPageLayout>
      <PageSEO
        title="Customer Outstanding & Ageing Calculator | SupplySarthi"
        description="Calculate customer overdue balances across 0–30, 31–60, 61–90, and >90 day ageing buckets. Free browser tool with Excel export."
        path="/tools/customer-outstanding-calculator"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Free Tools', path: '/tools' },
            { name: 'Customer Outstanding Calculator', path: '/tools/customer-outstanding-calculator' },
          ]),
        ]}
      />
      <PageHero
        eyebrow="Free Receivables Tool"
        title="Customer Outstanding & Ageing Calculator"
        description="Quickly see how much a customer owes and which ageing bucket (0–30, 31–60, 61–90, >90 days) requires urgent follow-up."
        breadcrumbs={[
          { label: 'Free Tools', to: '/tools' },
          { label: 'Customer Outstanding Calculator' },
        ]}
      />

      <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          {[
            { label: 'Total Pending', value: buckets.totalDue, highlight: true },
            { label: '0–30 Days', value: buckets.b0_30 },
            { label: '31–60 Days', value: buckets.b31_60 },
            { label: '61–90 Days', value: buckets.b61_90 },
            { label: '>90 Days', value: buckets.b90plus, danger: buckets.b90plus > 0 },
          ].map((card) => (
            <div key={card.label} className={`rounded-xl border p-4 ${card.highlight ? 'border-[#059669] bg-[#ECFDF5]' : card.danger ? 'border-red-200 bg-red-50' : 'border-[#E2E8F0] bg-white'}`}>
              <p className="text-xs font-medium text-[#64748B]">{card.label}</p>
              <p className={`mt-1 font-display text-lg font-extrabold tabular-nums ${card.highlight ? 'text-[#047857]' : card.danger ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}>
                {formatInr(card.value)}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-8 shadow-sm space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-xs sm:text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <tr>
                  <th className="px-2 py-2.5 font-semibold text-[#334155]">Invoice No.</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155]">Invoice Date</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155]">Amount (₹)</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155]">Received (₹)</th>
                  <th className="px-2 py-2.5 font-semibold text-[#334155] text-right">Balance Due</th>
                  <th className="px-2 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-2 py-2"><input value={r.invoiceNo} onChange={(e) => setRows((p) => p.map((x) => x.id === r.id ? { ...x, invoiceNo: e.target.value } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-sm" /></td>
                    <td className="px-2 py-2"><input type="date" value={r.invoiceDate} onChange={(e) => setRows((p) => p.map((x) => x.id === r.id ? { ...x, invoiceDate: e.target.value } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-sm" /></td>
                    <td className="px-2 py-2"><input type="number" min="0" value={r.amount} onChange={(e) => setRows((p) => p.map((x) => x.id === r.id ? { ...x, amount: Number(e.target.value) } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-sm tabular-nums" /></td>
                    <td className="px-2 py-2"><input type="number" min="0" value={r.received} onChange={(e) => setRows((p) => p.map((x) => x.id === r.id ? { ...x, received: Number(e.target.value) } : x))} className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-sm tabular-nums" /></td>
                    <td className="px-2 py-2 text-right font-semibold tabular-nums">{formatInr(Math.max(0, r.amount - r.received))}</td>
                    <td className="px-2 py-2 text-right">
                      {rows.length > 1 && (
                        <button type="button" onClick={() => setRows((p) => p.filter((x) => x.id !== r.id))} aria-label="Remove invoice" className="p-1 text-[#94A3B8] hover:text-[#DC2626]"><Trash2 className="h-4 w-4" /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => setRows((p) => [...p, { id: Date.now(), invoiceNo: `INV-${115 + p.length}`, invoiceDate: new Date().toISOString().slice(0, 10), amount: 0, received: 0 }])} className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add Invoice
            </button>
            <button type="button" onClick={exportExcel} className="inline-flex items-center gap-2 rounded-lg bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46]">
              <Download className="h-4 w-4" aria-hidden="true" /> Export Ageing to Excel
            </button>
          </div>
        </div>

        <ToolCtaBanner
          heading="Track Customer Ledgers & Overdue Ageing Automatically"
          body="SupplySarthi records payments with FIFO allocation, monitors credit limits across open orders and invoices, and updates ageing buckets in real time."
        />
      </div>
    </PublicPageLayout>
  );
}

/* ============================================================
 * 4. Missed Billing Loss Calculator (/tools/missed-billing-loss-calculator)
 * ============================================================ */
export function MissedBillingLossCalculatorPage() {
  const [customers, setCustomers] = useState(25);
  const [avgOrderValue, setAvgOrderValue] = useState(3500);
  const [missedChallansPerMonth, setMissedChallansPerMonth] = useState(3);
  const [rateMismatchPerOrder, setRateMismatchPerOrder] = useState(50);
  const [ordersPerMonth, setOrdersPerMonth] = useState(400);

  const missedMonthly = missedChallansPerMonth * avgOrderValue;
  const rateLossMonthly = ordersPerMonth * rateMismatchPerOrder;
  const totalMonthlyLoss = missedMonthly + rateLossMonthly;
  const annualLoss = totalMonthlyLoss * 12;

  function exportExcel() {
    trackMarketingEvent('tool_usage', { tool: 'missed_billing_loss_calculator', action: 'export_excel' });
    void downloadRowsAsExcel({
      filename: 'Missed-Billing-Loss-Estimate.xlsx',
      sheetName: 'Loss Estimate',
      title: 'Estimated Monthly & Annual Missed Billing Exposure',
      subtitle: 'Illustrative estimate based on your inputs — actual leakage varies by business.',
      headers: ['Metric', 'Value'],
      rows: [
        ['Active Customers', customers],
        ['Average Order / Challan Value (INR)', avgOrderValue],
        ['Estimated Missed Challans per Month', missedChallansPerMonth],
        ['Monthly Orders', ordersPerMonth],
        ['Average Rate Variance per Order (INR)', rateMismatchPerOrder],
        ['Monthly Missed Challan Exposure (INR)', missedMonthly],
        ['Monthly Rate Variance Exposure (INR)', rateLossMonthly],
        ['Total Estimated Monthly Exposure (INR)', totalMonthlyLoss],
        ['Annualized Exposure (INR)', annualLoss],
      ],
    });
  }

  return (
    <PublicPageLayout>
      <PageSEO
        title="Missed Billing Loss Calculator for B2B Suppliers | SupplySarthi"
        description="Estimate how much revenue may slip through missed delivery challans and unadjusted daily rates every month and year."
        path="/tools/missed-billing-loss-calculator"
        jsonLd={[
          buildBreadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Free Tools', path: '/tools' },
            { name: 'Missed Billing Loss Calculator', path: '/tools/missed-billing-loss-calculator' },
          ]),
        ]}
      />
      <PageHero
        eyebrow="Free ROI Estimator"
        title="Missed Billing Loss Calculator"
        description="See how quickly just a few unbilled delivery challans or outdated customer rates add up over 12 months."
        breadcrumbs={[
          { label: 'Free Tools', to: '/tools' },
          { label: 'Missed Billing Loss Calculator' },
        ]}
      />

      <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-5 shadow-sm">
            {[
              { label: 'Active B2B Customers', value: customers, set: setCustomers, max: 500, step: 1 },
              { label: 'Average Challan / Delivery Value (₹)', value: avgOrderValue, set: setAvgOrderValue, max: 50000, step: 100 },
              { label: 'Estimated Missed / Unbilled Challans per Month', value: missedChallansPerMonth, set: setMissedChallansPerMonth, max: 50, step: 1 },
              { label: 'Total Monthly Deliveries / Orders', value: ordersPerMonth, set: setOrdersPerMonth, max: 5000, step: 10 },
              { label: 'Avg. Unbilled Rate Variance per Order (₹)', value: rateMismatchPerOrder, set: setRateMismatchPerOrder, max: 1000, step: 10 },
            ].map((field) => (
              <label key={field.label} className="block space-y-1.5">
                <div className="flex justify-between text-xs sm:text-sm font-semibold text-[#334155]">
                  <span>{field.label}</span>
                  <span className="tabular-nums text-[#047857]">{field.value.toLocaleString('en-IN')}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={field.max}
                  step={field.step}
                  value={field.value}
                  onChange={(e) => field.set(Number(e.target.value))}
                  className="w-full accent-[#047857]"
                />
              </label>
            ))}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#047857]">Illustrative Estimate</p>
              <div>
                <p className="text-xs text-[#334155]">Monthly Revenue at Risk</p>
                <p className="font-display text-3xl font-extrabold text-[#0F172A] tabular-nums">{formatInr(totalMonthlyLoss)}</p>
              </div>
              <div className="border-t border-[#BBF7D0] pt-4">
                <p className="text-xs text-[#334155]">Annualized Revenue at Risk</p>
                <p className="font-display text-3xl font-extrabold text-[#047857] tabular-nums">{formatInr(annualLoss)}</p>
              </div>
              <ul className="space-y-1.5 text-xs text-[#334155] border-t border-[#BBF7D0] pt-3">
                <li>Missed challans: {formatInr(missedMonthly)}/month</li>
                <li>Rate variance: {formatInr(rateLossMonthly)}/month</li>
              </ul>
            </div>
            <button type="button" onClick={exportExcel} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#047857] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46]">
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Estimate (.xlsx)
            </button>
          </div>
        </div>

        <p className="text-xs text-[#64748B]">
          Note: This calculator provides an illustrative sensitivity estimate based solely on your assumptions. It does not guarantee savings or financial outcomes.
        </p>

        <ToolCtaBanner
          heading="Prevent Unbilled Challans & Rate Leakage"
          body="Even 1 prevented missed challan a month can pay for a SupplySarthi subscription. Track every order, rate, delivery, and invoice in one connected system."
        />
      </div>
    </PublicPageLayout>
  );
}
