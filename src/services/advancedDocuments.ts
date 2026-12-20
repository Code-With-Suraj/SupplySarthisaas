import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import {
  Delivery,
  DeliveryProof,
  ProcurementPlanItem,
  SupplierCustomer,
  Tenant,
} from '@/types/database';
import { formatDateIN, formatINR, formatQty, round2, sanitizeSpreadsheetCell } from '@/utils/formatters';
import { CustomerProfitRow, GSTR1Report } from '@/services/advancedRules';

export type ProcurementPdfFormat =
  | 'detailed'
  | 'mandi'
  | 'vendor'
  | 'category'
  | 'without_rates'
  | 'compact';

const GREEN: [number, number, number] = [21, 128, 61];
const NAVY: [number, number, number] = [15, 23, 42];
const MUTED: [number, number, number] = [100, 116, 139];
const LIGHT_BG: [number, number, number] = [248, 250, 252];
const BORDER: [number, number, number] = [226, 232, 240];

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJSONFile(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

function addBrandFooter(doc: jsPDF, subtitle: string) {
  const pageCount = doc.getNumberOfPages();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.25);
    doc.line(12, pageH - 12, pageW - 12, pageH - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(`SupplySarthi  •  ${subtitle}`, 12, pageH - 7);
    doc.text(`Page ${i} of ${pageCount}`, pageW - 12, pageH - 7, { align: 'right' });
  }
}

/**
 * Generates a modern, print-ready Procurement Plan PDF (6 formats supported).
 * Handles 100+ items smoothly with automatic pagination and repeated table headings.
 */
export function generateProcurementPDF(params: {
  tenant: Tenant;
  planNumber: string;
  deliveryDate: string;
  status: string;
  items: ProcurementPlanItem[];
  totalOrders: number;
  totalCustomers: number;
  format?: ProcurementPdfFormat;
  orientation?: 'portrait' | 'landscape';
  preparedBy?: string;
  vendorName?: string;
  action?: 'download' | 'preview';
}): string | void {
  const {
    tenant,
    planNumber,
    deliveryDate,
    status,
    format = 'detailed',
    orientation = format === 'detailed' ? 'landscape' : 'portrait',
    preparedBy = tenant.owner_name,
    vendorName,
    action = 'download',
  } = params;

  const items = params.items.filter((it) => !it.is_excluded && (format === 'detailed' || it.final_qty > 0));
  const doc = new jsPDF({ orientation, unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 12;

  // Header accent bar
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, pageW, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...NAVY);
  const titleMap: Record<ProcurementPdfFormat, string> = {
    detailed: 'DAILY PROCUREMENT PLAN',
    mandi: 'MANDI PURCHASE LIST',
    vendor: `VENDOR PURCHASE LIST${vendorName ? ` — ${vendorName}` : ''}`,
    category: 'CATEGORY-WISE PURCHASE LIST',
    without_rates: 'PURCHASE LIST (NO RATES)',
    compact: 'COMPACT PURCHASE LIST',
  };
  doc.text(titleMap[format], margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...GREEN);
  doc.text(
    format === 'mandi'
      ? `Kal Kitna Maal Lena Hai  •  Delivery Date: ${formatDateIN(deliveryDate)}`
      : `Tomorrow's Purchase Requirement  •  Plan: ${planNumber}`,
    margin,
    19.5
  );

  // Right-side status badge & supplier info
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  doc.text(tenant.name, pageW - margin, 13.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  const contactLine = [tenant.city, tenant.mobile].filter(Boolean).join('  |  ');
  if (contactLine) doc.text(contactLine, pageW - margin, 18, { align: 'right' });
  doc.text(`Status: ${status.toUpperCase()}  •  Generated: ${formatDateIN(new Date().toISOString().slice(0, 10))}`, pageW - margin, 22.5, { align: 'right' });

  // KPI strip
  const estTotal = round2(items.reduce((s, it) => s + it.final_qty * it.estimated_rate, 0));
  const itemsToBuy = items.filter((it) => it.final_qty > 0).length;

  const kpiY = 26;
  const kpis =
    format === 'vendor' || format === 'without_rates' || format === 'mandi'
      ? [
          ['Delivery Date', formatDateIN(deliveryDate)],
          ['Items to Buy', String(itemsToBuy)],
          ['Prepared By', preparedBy],
          ['Plan No.', planNumber],
        ]
      : [
          ['Total Orders', String(params.totalOrders)],
          ['Customers', String(params.totalCustomers)],
          ['Products', String(items.length)],
          ['Items to Buy', String(itemsToBuy)],
          ['Est. Purchase Value', formatINR(estTotal)],
        ];
  const boxW = (pageW - margin * 2) / kpis.length;
  kpis.forEach(([label, val], idx) => {
    const x = margin + idx * boxW;
    doc.setFillColor(...LIGHT_BG);
    doc.setDrawColor(...BORDER);
    doc.rect(x, kpiY, boxW - 1.5, 11.5, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text(label, x + 2.5, kpiY + 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...NAVY);
    doc.text(val, x + 2.5, kpiY + 9);
  });

  // Table columns by format
  let head: string[][] = [];
  let body: (string | number)[][] = [];

  if (format === 'mandi') {
    head = [['[ ]', 'S.No', 'Product Name', 'Qty to Buy', 'Unit', 'Remarks']];
    body = items.map((it, idx) => ['☐', idx + 1, it.product_name, formatQty(it.final_qty), it.unit_code, it.remarks ?? '']);
  } else if (format === 'vendor') {
    // Never expose internal stock, customer details, or margins to vendors
    head = [['S.No', 'Product Name', 'Unit', 'Purchase Qty', 'Remarks']];
    body = items.map((it, idx) => [idx + 1, it.product_name, it.unit_code, formatQty(it.final_qty), it.remarks ?? '']);
  } else if (format === 'without_rates') {
    head = [['S.No', 'Product Name', 'Unit', 'Demand', 'Available', 'Incoming', 'Purchase Qty', 'Remarks']];
    body = items.map((it, idx) => [
      idx + 1,
      it.product_name,
      it.unit_code,
      formatQty(it.remaining_demand),
      formatQty(it.usable_stock),
      formatQty(it.incoming_qty),
      formatQty(it.final_qty),
      it.remarks ?? '',
    ]);
  } else if (format === 'compact') {
    head = [['#', 'Product', 'Qty', 'Unit', 'Est. Rate', 'Amount']];
    body = items.map((it, idx) => [
      idx + 1,
      it.product_name,
      formatQty(it.final_qty),
      it.unit_code,
      it.estimated_rate > 0 ? formatINR(it.estimated_rate) : '—',
      it.estimated_rate > 0 ? formatINR(round2(it.final_qty * it.estimated_rate)) : '—',
    ]);
  } else if (format === 'category') {
    const sorted = [...items].sort((a, b) => (a.category_name ?? 'General').localeCompare(b.category_name ?? 'General'));
    head = [['S.No', 'Category', 'Product Name', 'Unit', 'Purchase Qty', 'Est. Rate', 'Est. Amount']];
    body = sorted.map((it, idx) => [
      idx + 1,
      it.category_name ?? 'General',
      it.product_name,
      it.unit_code,
      formatQty(it.final_qty),
      it.estimated_rate > 0 ? formatINR(it.estimated_rate) : '—',
      it.estimated_rate > 0 ? formatINR(round2(it.final_qty * it.estimated_rate)) : '—',
    ]);
  } else {
    head = [['S.No', 'Product Name', 'Unit', 'Demand', 'Available', 'Incoming', 'Purchase Qty', 'Rate', 'Amount', 'Vendor', 'Remarks']];
    body = items.map((it, idx) => [
      idx + 1,
      it.product_name,
      it.unit_code,
      formatQty(it.remaining_demand),
      formatQty(it.usable_stock),
      formatQty(it.incoming_qty),
      formatQty(it.final_qty),
      it.estimated_rate > 0 ? formatINR(it.estimated_rate) : '—',
      it.estimated_rate > 0 ? formatINR(round2(it.final_qty * it.estimated_rate)) : '—',
      it.vendor_name ?? '—',
      it.remarks ?? '',
    ]);
  }

  autoTable(doc, {
    startY: kpiY + 15,
    head,
    body,
    theme: 'grid',
    margin: { left: margin, right: margin, bottom: 18 },
    styles: {
      font: 'helvetica',
      fontSize: format === 'mandi' ? 10 : format === 'compact' ? 7.5 : 8,
      cellPadding: format === 'mandi' ? 3 : 2,
      textColor: NAVY,
      lineColor: BORDER,
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: { fillColor: LIGHT_BG },
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
  });

  // Signature block after table
  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  const pageH = doc.internal.pageSize.getHeight();
  const sigY = finalY + 12 > pageH - 25 ? (doc.addPage(), 25) : finalY + 12;

  if (format !== 'vendor' && format !== 'without_rates' && format !== 'mandi') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    doc.text(`Total Estimated Purchase Value: ${formatINR(estTotal)}`, pageW - margin, sigY, { align: 'right' });
  }

  const lineY = sigY + 16;
  const colW = (pageW - margin * 2) / 3;
  ['Prepared By', 'Checked By', 'Approved By'].forEach((label, i) => {
    const cx = margin + i * colW;
    doc.setDrawColor(...MUTED);
    doc.line(cx, lineY, cx + colW - 14, lineY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(label, cx, lineY + 4.5);
  });

  addBrandFooter(doc, `Daily Procurement Plan • ${planNumber}`);

  if (action === 'preview') {
    return doc.output('datauristring');
  }
  doc.save(`Procurement-Plan-${planNumber}-${format}.pdf`);
}

/**
 * Removes any hardcoded 15-item truncation limit by splitting long procurement
 * lists into clearly numbered WhatsApp-ready message segments.
 */
export function buildWhatsAppProcurementSegments(params: {
  title: string;
  deliveryDate: string;
  items: ProcurementPlanItem[];
  maxCharsPerSegment?: number;
}): string[] {
  const maxChars = params.maxCharsPerSegment ?? 1800;
  const active = params.items.filter((i) => !i.is_excluded && i.final_qty > 0);
  if (active.length === 0) return [`${params.title} (${formatDateIN(params.deliveryDate)}): No items to purchase.`];

  const lines = active.map(
    (it, idx) => `${idx + 1}. ${it.product_name}: ${formatQty(it.final_qty)} ${it.unit_code}`
  );
  const rawChunks: string[] = [];
  let buf = '';
  for (const line of lines) {
    if (buf.length + line.length + 1 > maxChars && buf.length > 0) {
      rawChunks.push(buf);
      buf = line;
    } else {
      buf = buf ? `${buf}\n${line}` : line;
    }
  }
  if (buf) rawChunks.push(buf);

  return rawChunks.map(
    (chunk, idx) =>
      `*${params.title}*\nDate: ${formatDateIN(params.deliveryDate)}${
        rawChunks.length > 1 ? ` (Part ${idx + 1}/${rawChunks.length})` : ''
      }\n\n${chunk}`
  );
}

/**
 * Generates a Digital Proof of Delivery (POD) PDF with item-wise reconciliation
 * and embedded receiver signature.
 */
export function generatePODPdf(params: {
  tenant: Tenant;
  customer: SupplierCustomer;
  delivery: Delivery;
  proof: DeliveryProof;
}) {
  const { tenant, customer, delivery, proof } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;

  doc.setFillColor(...GREEN);
  doc.rect(0, 0, pageW, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...NAVY);
  doc.text('DIGITAL PROOF OF DELIVERY (POD)', margin, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...GREEN);
  doc.text(`Status: ${proof.verification_status.toUpperCase()}  •  Challan: ${delivery.challan_number ?? delivery.order_number}`, margin, 20.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text(tenant.name, pageW - margin, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text(`Date: ${formatDateIN(delivery.delivery_date)}`, pageW - margin, 19, { align: 'right' });

  doc.setFillColor(...LIGHT_BG);
  doc.setDrawColor(...BORDER);
  doc.rect(margin, 25, pageW - margin * 2, 22, 'FD');
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.setFont('helvetica', 'bold');
  doc.text('Customer:', margin + 3, 30.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${customer.business_name} (${customer.city})`, margin + 22, 30.5);
  doc.setFont('helvetica', 'bold');
  doc.text('Receiver:', margin + 3, 36.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${proof.receiver_name}${proof.receiver_designation ? ` — ${proof.receiver_designation}` : ''}${proof.receiver_mobile ? ` (${proof.receiver_mobile})` : ''}`,
    margin + 22,
    36.5
  );
  doc.setFont('helvetica', 'bold');
  doc.text('Transport:', margin + 3, 42.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${proof.delivery_person ?? 'Staff'}${proof.vehicle_number ? `  •  Vehicle: ${proof.vehicle_number}` : ''}`,
    margin + 22,
    42.5
  );

  autoTable(doc, {
    startY: 52,
    head: [['#', 'Product', 'Unit', 'Dispatched', 'Accepted', 'Rejected', 'Short', 'Reason']],
    body: delivery.items.map((it, idx) => [
      idx + 1,
      it.product_name,
      it.unit_code,
      formatQty(it.dispatched_qty ?? it.delivered_qty),
      formatQty(it.accepted_qty ?? it.delivered_qty),
      formatQty(it.rejected_qty ?? 0),
      formatQty(it.short_qty ?? 0),
      it.rejection_reason ?? '',
    ]),
    theme: 'grid',
    styles: { fontSize: 8, textColor: NAVY, lineColor: BORDER },
    headStyles: { fillColor: NAVY, textColor: [255, 255, 255] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...NAVY);
  doc.text('Receiver Digital Signature', margin, finalY + 12);

  if (proof.signature_data_url?.startsWith('data:image/')) {
    try {
      doc.addImage(proof.signature_data_url, 'PNG', margin, finalY + 15, 58, 22);
    } catch {
      // Fallback text if invalid image data
    }
  }
  doc.setDrawColor(...MUTED);
  doc.line(margin, finalY + 39, margin + 62, finalY + 39);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(`Acknowledged at: ${new Date(proof.acknowledged_at).toLocaleString('en-IN')}`, margin, finalY + 44);
  if (proof.remarks) {
    doc.text(`Remarks: ${proof.remarks}`, margin, finalY + 50);
  }
  if (proof.evidence.length > 0) {
    doc.text(`Attached evidence files: ${proof.evidence.length}`, pageW - margin, finalY + 44, { align: 'right' });
  }

  addBrandFooter(doc, `POD • ${delivery.challan_number ?? delivery.order_number}`);
  doc.save(`POD-${delivery.challan_number ?? delivery.id}.pdf`);
}

/**
 * Exports Customer-wise Actual Profitability to PDF.
 */
export function generateProfitabilityPDF(params: {
  tenant: Tenant;
  rows: CustomerProfitRow[];
  periodLabel: string;
}) {
  const { tenant, rows, periodLabel } = params;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, pageW, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...NAVY);
  doc.text('CUSTOMER-WISE ACTUAL PROFITABILITY REPORT', 12, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(`${tenant.name}  •  Period: ${periodLabel}`, 12, 19.5);

  autoTable(doc, {
    startY: 25,
    head: [['Customer', 'Net Sales', 'COGS', 'Gross Profit', 'GM %', 'Direct Exp.', 'Contribution Profit', 'CM %', 'Cost Coverage']],
    body: rows.map((r) => [
      r.customer_name,
      formatINR(r.net_sales),
      formatINR(r.cogs),
      formatINR(r.gross_profit),
      `${r.gross_margin_pct.toFixed(1)}%`,
      formatINR(r.direct_expenses),
      formatINR(r.contribution_profit),
      `${r.contribution_margin_pct.toFixed(1)}%`,
      r.is_estimated ? `${r.cost_coverage_pct.toFixed(0)}% (Est.)` : '100%',
    ]),
    theme: 'grid',
    styles: { fontSize: 8, textColor: NAVY, lineColor: BORDER },
    headStyles: { fillColor: NAVY, textColor: [255, 255, 255] },
  });

  addBrandFooter(doc, `Profitability Report • ${periodLabel}`);
  doc.save(`Customer-Profitability-${periodLabel.replace(/\s+/g, '-')}.pdf`);
}

export async function exportProfitabilityExcel(rows: CustomerProfitRow[], periodLabel: string) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Customer Profitability');
  ws.addRow(['Customer', 'Invoices', 'Deliveries', 'Net Sales (Excl GST)', 'COGS', 'Gross Profit', 'Gross Margin %', 'Direct Expenses', 'Contribution Profit', 'Contribution Margin %', 'Missing Cost Lines']);
  rows.forEach((r) =>
    ws.addRow([
      sanitizeSpreadsheetCell(r.customer_name),
      r.invoice_count,
      r.delivery_count,
      r.net_sales,
      r.cogs,
      r.gross_profit,
      r.gross_margin_pct,
      r.direct_expenses,
      r.contribution_profit,
      r.contribution_margin_pct,
      r.missing_cost_lines,
    ])
  );
  const buf = await wb.xlsx.writeBuffer();
  triggerDownload(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Customer-Profitability-${periodLabel.replace(/\s+/g, '-')}.xlsx`);
}

/**
 * Multi-sheet CA Review Excel Workbook for GSTR-1.
 */
export async function exportGSTR1Excel(report: GSTR1Report, customers: SupplierCustomer[]) {
  const wb = new ExcelJS.Workbook();
  const custName = (id: string) => sanitizeSpreadsheetCell(customers.find((c) => c.id === id)?.business_name ?? 'Customer');
  const custGstin = (id: string) => customers.find((c) => c.id === id)?.gstin ?? '';

  const summary = wb.addWorksheet('Summary');
  summary.addRow(['Metric', 'Amount / Count']);
  Object.entries(report.totals).forEach(([k, v]) => summary.addRow([k, v]));

  const b2b = wb.addWorksheet('B2B');
  b2b.addRow(['Invoice No', 'Date', 'Customer', 'GSTIN', 'POS', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Invoice Total']);
  report.b2b.forEach((i) =>
    b2b.addRow([i.invoice_number, i.invoice_date, custName(i.customer_id), custGstin(i.customer_id), i.place_of_supply_code, i.taxable_amount, i.cgst_amount, i.sgst_amount, i.igst_amount, i.grand_total])
  );

  const b2cl = wb.addWorksheet('B2CL');
  b2cl.addRow(['Invoice No', 'Date', 'Customer', 'POS', 'Taxable Value', 'IGST', 'Invoice Total']);
  report.b2cl.forEach((i) =>
    b2cl.addRow([i.invoice_number, i.invoice_date, custName(i.customer_id), i.place_of_supply_code, i.taxable_amount, i.igst_amount, i.grand_total])
  );

  const b2cs = wb.addWorksheet('B2CS');
  b2cs.addRow(['Invoice No', 'Date', 'POS', 'Type', 'Taxable Value', 'CGST', 'SGST', 'IGST', 'Invoice Total']);
  report.b2cs.forEach((i) =>
    b2cs.addRow([i.invoice_number, i.invoice_date, i.place_of_supply_code, i.is_inter_state ? 'INTER' : 'INTRA', i.taxable_amount, i.cgst_amount, i.sgst_amount, i.igst_amount, i.grand_total])
  );

  const nilWs = wb.addWorksheet('Nil & Exempt');
  nilWs.addRow(['Invoice No', 'Date', 'Customer', 'Category', 'Taxable Value', 'Invoice Total']);
  report.nilExemptNonGst.forEach((i) =>
    nilWs.addRow([i.invoice_number, i.invoice_date, custName(i.customer_id), i.supply_category ?? 'nil_rated', i.taxable_amount, i.grand_total])
  );

  const hsnB2B = wb.addWorksheet('HSN B2B (12A)');
  hsnB2B.addRow(['HSN/SAC', 'Description', 'UQC', 'Qty', 'Total Value', 'Taxable Value', 'IGST', 'CGST', 'SGST', 'Rate %']);
  report.hsnB2B.forEach((h) => hsnB2B.addRow([h.hsn_sc, sanitizeSpreadsheetCell(h.desc), h.uqc, h.qty, h.val, h.txval, h.iamt, h.camt, h.samt, h.rt]));

  const hsnB2C = wb.addWorksheet('HSN B2C (12B)');
  hsnB2C.addRow(['HSN/SAC', 'Description', 'UQC', 'Qty', 'Total Value', 'Taxable Value', 'IGST', 'CGST', 'SGST', 'Rate %']);
  report.hsnB2C.forEach((h) => hsnB2C.addRow([h.hsn_sc, sanitizeSpreadsheetCell(h.desc), h.uqc, h.qty, h.val, h.txval, h.iamt, h.camt, h.samt, h.rt]));

  const docs = wb.addWorksheet('Documents Issued (13)');
  docs.addRow(['From Serial', 'To Serial', 'Total Issued', 'Cancelled', 'Net Issued']);
  docs.addRow([report.docsIssued.from, report.docsIssued.to, report.docsIssued.total, report.docsIssued.cancelled, report.docsIssued.total - report.docsIssued.cancelled]);

  const errs = wb.addWorksheet('Validation Errors');
  errs.addRow(['Severity', 'Invoice', 'Customer', 'Field', 'Current Value', 'Description', 'Suggestion']);
  report.validationErrors.forEach((e) =>
    errs.addRow([e.severity, e.invoice_number, sanitizeSpreadsheetCell(e.customer_name), e.field, e.current_value, e.description, e.suggestion])
  );

  const buf = await wb.xlsx.writeBuffer();
  triggerDownload(
    new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `GSTR1-CA-Review-${report.taxPeriod}.xlsx`
  );
}

