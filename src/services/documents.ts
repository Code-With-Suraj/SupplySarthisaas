import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import {
  BusinessSettings,
  CreditNote,
  CustomerSite,
  DebitNote,
  Delivery,
  Invoice,
  LedgerEntry,
  Order,
  Payment,
  SupplierCustomer,
  Tenant,
} from '@/types/database';
import {
  amountToWordsINR,
  formatDateIN,
  formatINR,
  formatQty,
  sanitizeSpreadsheetCell,
} from '@/utils/formatters';
import {
  computeLedgerWithRunningBalance,
  resolveInvoiceType,
} from '@/services/businessRules';

const PAGE_W = 210;
const MARGIN_X = 10;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 190mm
const BRAND_GREEN: [number, number, number] = [21, 128, 61];
const BRAND_AMBER: [number, number, number] = [180, 83, 9];
const SLATE_900: [number, number, number] = [15, 23, 42];
const SLATE_700: [number, number, number] = [51, 65, 85];
const SLATE_600: [number, number, number] = [71, 85, 105];
const SLATE_400: [number, number, number] = [148, 163, 184];
const BORDER_COLOR: [number, number, number] = [226, 232, 240];
const CARD_BG: [number, number, number] = [248, 250, 252];
const ALT_ROW_BG: [number, number, number] = [249, 250, 251];
const FOOT_BG: [number, number, number] = [241, 245, 249];

function drawPageFooters(doc: jsPDF, rightNote: string) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...BORDER_COLOR);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, 287, PAGE_W - MARGIN_X, 287);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...SLATE_400);
    doc.text('Generated via SupplySarthi', MARGIN_X, 291);
    doc.text(rightNote, PAGE_W / 2, 291, { align: 'center' });
    doc.text(`Page ${i} of ${pageCount}`, PAGE_W - MARGIN_X, 291, { align: 'right' });
  }
}

function drawCompactHeader(
  doc: jsPDF,
  params: {
    tenant: Tenant;
    title: string;
    accent: [number, number, number];
    docNumber: string;
    metaLines: string[];
  }
): number {
  const { tenant, title, accent, docNumber, metaLines } = params;

  // Slim top brand accent bar
  doc.setFillColor(...accent);
  doc.rect(0, 0, PAGE_W, 3.5, 'F');

  // Left: Supplier identity
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...SLATE_900);
  doc.text(tenant.name, MARGIN_X, 10.5, { maxWidth: 118 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...SLATE_600);
  const supAddress = [tenant.address, tenant.city, tenant.state, tenant.pin_code]
    .filter(Boolean)
    .join(', ');
  let leftY = 14.5;
  if (supAddress) {
    const lines = doc.splitTextToSize(supAddress, 118) as string[];
    doc.text(lines.slice(0, 2), MARGIN_X, leftY);
    leftY += lines.slice(0, 2).length * 3.2;
  }
  const supMeta = [
    tenant.gst_registered && tenant.gstin ? `GSTIN: ${tenant.gstin}` : 'GST Unregistered',
    tenant.pan ? `PAN: ${tenant.pan}` : '',
    tenant.mobile ? `Ph: ${tenant.mobile}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  doc.text(supMeta, MARGIN_X, Math.max(leftY, 17.8));

  // Right: Document title badge & compact metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...accent);
  doc.text(title, PAGE_W - MARGIN_X, 10.5, { align: 'right' });

  doc.setFontSize(8);
  doc.setTextColor(...SLATE_900);
  doc.text(docNumber, PAGE_W - MARGIN_X, 14.8, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...SLATE_600);
  metaLines.forEach((line, idx) => {
    doc.text(line, PAGE_W - MARGIN_X, 18.2 + idx * 3.2, { align: 'right' });
  });

  const bottomY = Math.max(leftY + 2.5, 18.2 + metaLines.length * 3.2 + 1);
  return Math.max(bottomY, 24.5);
}

/**
 * Generate modern, compact A4 GST Tax Invoice / Bill of Supply PDF.
 * Automatically titles as "TAX INVOICE" when supplier is GST-registered and
 * at least one delivered/billed item has GST > 0; otherwise "BILL OF SUPPLY".
 */
export function downloadInvoicePDF(params: {
  invoice: Invoice;
  tenant: Tenant;
  customer: SupplierCustomer;
  settings?: BusinessSettings;
}) {
  const { invoice, tenant, customer, settings } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const totalTax = invoice.cgst_amount + invoice.sgst_amount + invoice.igst_amount;
  const isTaxInvoice =
    resolveInvoiceType({
      gstRegistered: tenant.gst_registered,
      items: invoice.items,
      totalTaxAmount: totalTax,
    }) === 'tax_invoice';

  const docTitle = isTaxInvoice ? 'TAX INVOICE' : 'BILL OF SUPPLY';

  const headerBottom = drawCompactHeader(doc, {
    tenant,
    title: docTitle,
    accent: BRAND_GREEN,
    docNumber: invoice.invoice_number,
    metaLines: [
      `Date: ${formatDateIN(invoice.invoice_date)}  |  Due: ${formatDateIN(invoice.due_date)}`,
      `Mode: ${invoice.billing_mode === 'monthly_consolidated' ? 'Monthly Consolidated' : 'Daily'}`,
    ],
  });

  // Compact 2-card info strip (Bill To + Invoice Details)
  const cardY = headerBottom;
  const cardH = 16.5;
  const gap = 3;
  const leftW = 115;
  const rightW = CONTENT_W - leftW - gap;

  doc.setFillColor(...CARD_BG);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.22);
  doc.roundedRect(MARGIN_X, cardY, leftW, cardH, 1.4, 1.4, 'FD');
  doc.roundedRect(MARGIN_X + leftW + gap, cardY, rightW, cardH, 1.4, 1.4, 'FD');

  // Left Card: Bill To
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('BILL TO', MARGIN_X + 2.8, cardY + 3.6);

  doc.setFontSize(8.2);
  doc.setTextColor(...SLATE_900);
  doc.text(customer.business_name, MARGIN_X + 2.8, cardY + 7.2, { maxWidth: leftW - 5.6 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...SLATE_600);
  if (customer.billing_address) {
    doc.text(customer.billing_address, MARGIN_X + 2.8, cardY + 10.6, { maxWidth: leftW - 5.6 });
  }
  const billMeta = [
    `POS: ${invoice.place_of_supply_state} (${invoice.place_of_supply_code})`,
    customer.gstin ? `GSTIN: ${customer.gstin}` : 'GSTIN: N/A',
    customer.mobile ? `Ph: ${customer.mobile}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  doc.text(billMeta, MARGIN_X + 2.8, cardY + 14.3, { maxWidth: leftW - 5.6 });

  // Right Card: Summary Meta
  const rx = MARGIN_X + leftW + gap + 2.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('INVOICE DETAILS', rx, cardY + 3.6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...SLATE_700);
  const challanRefs = Array.from(
    new Set(invoice.items.map((it) => it.challan_ref).filter(Boolean))
  );
  const supplyLabel = isTaxInvoice
    ? invoice.is_inter_state
      ? 'Inter-State (IGST)'
      : 'Intra-State (CGST + SGST)'
    : 'Exempt / Non-GST Supply';
  doc.text(`Supply: ${supplyLabel}`, rx, cardY + 7.2, { maxWidth: rightW - 5.6 });
  doc.text(
    `Items: ${invoice.items.length}  |  Status: ${invoice.status.toUpperCase()}`,
    rx,
    cardY + 10.7,
    { maxWidth: rightW - 5.6 }
  );
  doc.text(
    `Challan: ${challanRefs.length ? challanRefs.slice(0, 2).join(', ') + (challanRefs.length > 2 ? ` +${challanRefs.length - 2}` : '') : '—'}`,
    rx,
    cardY + 14.3,
    { maxWidth: rightW - 5.6 }
  );

  // Compact Line Items Table
  const totalQty = invoice.items.reduce((s, it) => s + it.quantity, 0);
  const head = isTaxInvoice
    ? [['#', 'Product', 'HSN', 'Qty', 'Unit', 'Rate', 'Disc', 'Taxable', 'GST%', 'Total']]
    : [['#', 'Product', 'HSN', 'Qty', 'Unit', 'Rate', 'Disc', 'Total']];

  const body = invoice.items.map((it, idx) =>
    isTaxInvoice
      ? [
          idx + 1,
          it.product_name,
          it.hsn_sac_code ?? '—',
          formatQty(it.quantity),
          it.unit_code,
          formatINR(it.rate, false),
          it.discount_amount > 0 ? formatINR(it.discount_amount, false) : '—',
          formatINR(it.taxable_amount, false),
          `${it.gst_rate_pct}%`,
          formatINR(it.line_total, false),
        ]
      : [
          idx + 1,
          it.product_name,
          it.hsn_sac_code ?? '—',
          formatQty(it.quantity),
          it.unit_code,
          formatINR(it.rate, false),
          it.discount_amount > 0 ? formatINR(it.discount_amount, false) : '—',
          formatINR(it.line_total, false),
        ]
  );

  const foot = isTaxInvoice
    ? [
        [
          '',
          `TOTAL (${invoice.items.length} items)`,
          '',
          formatQty(totalQty),
          '',
          '',
          invoice.discount_amount > 0 ? formatINR(invoice.discount_amount, false) : '—',
          formatINR(invoice.taxable_amount, false),
          '',
          formatINR(invoice.grand_total, false),
        ],
      ]
    : [
        [
          '',
          `TOTAL (${invoice.items.length} items)`,
          '',
          formatQty(totalQty),
          '',
          '',
          invoice.discount_amount > 0 ? formatINR(invoice.discount_amount, false) : '—',
          formatINR(invoice.grand_total, false),
        ],
      ];

  autoTable(doc, {
    startY: cardY + cardH + 3,
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 16 },
    head,
    body,
    foot,
    theme: 'grid',
    styles: {
      fontSize: 7.1,
      cellPadding: { top: 1.3, right: 1.6, bottom: 1.3, left: 1.6 },
      textColor: SLATE_900,
      lineColor: BORDER_COLOR,
      lineWidth: 0.18,
      valign: 'middle',
    },
    headStyles: {
      fillColor: BRAND_GREEN,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 7,
      cellPadding: { top: 1.6, right: 1.6, bottom: 1.6, left: 1.6 },
    },
    footStyles: {
      fillColor: FOOT_BG,
      textColor: SLATE_900,
      fontStyle: 'bold',
      fontSize: 7.1,
    },
    alternateRowStyles: { fillColor: ALT_ROW_BG },
    columnStyles: isTaxInvoice
      ? {
          0: { halign: 'center', cellWidth: 7 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 16 },
          3: { halign: 'right', cellWidth: 14 },
          4: { halign: 'center', cellWidth: 11 },
          5: { halign: 'right', cellWidth: 18 },
          6: { halign: 'right', cellWidth: 15 },
          7: { halign: 'right', cellWidth: 20 },
          8: { halign: 'center', cellWidth: 12 },
          9: { halign: 'right', cellWidth: 21, fontStyle: 'bold' },
        }
      : {
          0: { halign: 'center', cellWidth: 8 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 18 },
          3: { halign: 'right', cellWidth: 18 },
          4: { halign: 'center', cellWidth: 14 },
          5: { halign: 'right', cellWidth: 22 },
          6: { halign: 'right', cellWidth: 19 },
          7: { halign: 'right', cellWidth: 25, fontStyle: 'bold' },
        },
  });

  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3.5;

  // Compact tax slab breakdown + summary block (side by side)
  const summaryW = 68;
  const leftBlockW = CONTENT_W - summaryW - 4;
  const summaryX = PAGE_W - MARGIN_X - summaryW;

  const neededHeight = isTaxInvoice ? 38 : 30;
  if (y + neededHeight > 282) {
    doc.addPage();
    y = 14;
  }

  // Left: Amount in words + Tax Slab table (if Tax Invoice) + Bank details
  let ly = y;
  doc.setFillColor(...CARD_BG);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('AMOUNT IN WORDS', MARGIN_X, ly + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...SLATE_900);
  const wordsLines = doc.splitTextToSize(amountToWordsINR(invoice.grand_total), leftBlockW) as string[];
  doc.text(wordsLines, MARGIN_X, ly + 6.5);
  ly += 6.5 + wordsLines.length * 3.1 + 1.5;

  if (isTaxInvoice) {
    const slabMap = new Map<number, { taxable: number; cgst: number; sgst: number; igst: number }>();
    for (const it of invoice.items) {
      if (it.gst_rate_pct <= 0) continue;
      const cur = slabMap.get(it.gst_rate_pct) ?? { taxable: 0, cgst: 0, sgst: 0, igst: 0 };
      cur.taxable += it.taxable_amount;
      cur.cgst += it.cgst_amount;
      cur.sgst += it.sgst_amount;
      cur.igst += it.igst_amount;
      slabMap.set(it.gst_rate_pct, cur);
    }
    if (slabMap.size > 0) {
      const slabHead = invoice.is_inter_state
        ? [['GST%', 'Taxable', 'IGST', 'Total Tax']]
        : [['GST%', 'Taxable', 'CGST', 'SGST']];
      const slabBody = Array.from(slabMap.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([rate, vals]) =>
          invoice.is_inter_state
            ? [`${rate}%`, formatINR(vals.taxable, false), formatINR(vals.igst, false), formatINR(vals.igst, false)]
            : [`${rate}%`, formatINR(vals.taxable, false), formatINR(vals.cgst, false), formatINR(vals.sgst, false)]
        );
      autoTable(doc, {
        startY: ly,
        margin: { left: MARGIN_X, right: PAGE_W - (MARGIN_X + leftBlockW) },
        tableWidth: leftBlockW,
        head: slabHead,
        body: slabBody,
        theme: 'grid',
        styles: {
          fontSize: 6.4,
          cellPadding: { top: 1, right: 1.5, bottom: 1, left: 1.5 },
          textColor: SLATE_700,
          lineColor: BORDER_COLOR,
          lineWidth: 0.16,
        },
        headStyles: { fillColor: FOOT_BG, textColor: SLATE_900, fontStyle: 'bold', fontSize: 6.4 },
        columnStyles: {
          0: { halign: 'center', cellWidth: 14 },
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
        },
      });
      ly = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 2.5;
    }
  }

  if (settings?.bank_name) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...BRAND_GREEN);
    doc.text('BANK DETAILS', MARGIN_X, ly + 2.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...SLATE_600);
    doc.text(
      `${settings.bank_name}  |  A/c: ${settings.bank_account_no}  |  IFSC: ${settings.bank_ifsc}`,
      MARGIN_X,
      ly + 5.8,
      { maxWidth: leftBlockW }
    );
    ly += 8.5;
  }

  if (invoice.remarks) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.6);
    doc.setTextColor(...SLATE_600);
    doc.text(`Remarks: ${invoice.remarks}`, MARGIN_X, ly + 2.5, { maxWidth: leftBlockW });
    ly += 5;
  }

  // Right: Compact Totals Box
  const rows: Array<[string, string, boolean?]> = [
    ['Subtotal', formatINR(invoice.subtotal_amount, false)],
  ];
  if (invoice.discount_amount > 0) {
    rows.push(['Discount', `-${formatINR(invoice.discount_amount, false)}`]);
  }
  if (isTaxInvoice) {
    rows.push(['Taxable Amount', formatINR(invoice.taxable_amount, false)]);
    if (invoice.is_inter_state) {
      rows.push(['IGST', formatINR(invoice.igst_amount, false)]);
    } else {
      rows.push(['CGST', formatINR(invoice.cgst_amount, false)]);
      rows.push(['SGST', formatINR(invoice.sgst_amount, false)]);
    }
  }
  if (invoice.round_off !== 0) {
    rows.push(['Round Off', formatINR(invoice.round_off, false)]);
  }
  rows.push(['GRAND TOTAL (INR)', formatINR(invoice.grand_total, false), true]);
  if (invoice.paid_amount > 0) {
    rows.push(['Paid', formatINR(invoice.paid_amount, false)]);
    rows.push(['Balance Due', formatINR(invoice.outstanding_amount, false)]);
  }

  const rowH = 4.2;
  const boxH = rows.length * rowH + 2;
  doc.setFillColor(...CARD_BG);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.22);
  doc.roundedRect(summaryX, y, summaryW, boxH, 1.2, 1.2, 'FD');

  rows.forEach(([label, val, isTotal], idx) => {
    const ry = y + 3.8 + idx * rowH;
    if (isTotal) {
      doc.setFillColor(...BRAND_GREEN);
      doc.rect(summaryX, ry - 3, summaryW, rowH + 0.6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(255, 255, 255);
    } else {
      doc.setFont('helvetica', idx === rows.length - 1 ? 'bold' : 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...SLATE_700);
    }
    doc.text(label, summaryX + 2.5, ry);
    doc.text(val, summaryX + summaryW - 2.5, ry, { align: 'right' });
  });

  // Compact Signatory strip
  const sigY = Math.max(ly, y + boxH) + 8;
  if (sigY + 12 > 284) {
    doc.addPage();
  }
  const finalSigY = sigY + 12 > 284 ? 22 : sigY;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.22);
  doc.line(PAGE_W - MARGIN_X - 56, finalSigY + 6, PAGE_W - MARGIN_X, finalSigY + 6);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...SLATE_900);
  doc.text(`For ${tenant.name}`, PAGE_W - MARGIN_X, finalSigY + 9.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.3);
  doc.setTextColor(...SLATE_600);
  doc.text('Authorized Signatory', PAGE_W - MARGIN_X, finalSigY + 12.5, { align: 'right' });

  drawPageFooters(doc, `${docTitle}  •  ${invoice.invoice_number}`);
  doc.save(`${invoice.invoice_number}.pdf`);
}

/**
 * Generate modern, compact A4 Delivery Challan PDF (with Order Qty, Delivered Qty & optional rates)
 */
export function downloadChallanPDF(params: {
  delivery: Delivery;
  tenant: Tenant;
  customer: SupplierCustomer;
  site?: CustomerSite;
  order?: Order;
  showRates: boolean;
}) {
  const { delivery, tenant, customer, site, order, showRates } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const headerBottom = drawCompactHeader(doc, {
    tenant,
    title: 'DELIVERY CHALLAN',
    accent: BRAND_GREEN,
    docNumber: delivery.challan_number ?? 'DC-DRAFT',
    metaLines: [
      `Date: ${formatDateIN(delivery.delivery_date)}`,
      `Order Ref: ${delivery.order_number}`,
    ],
  });

  // Compact 2-card info strip (Deliver To + Dispatch Summary)
  const cardY = headerBottom;
  const cardH = 15.5;
  const gap = 3;
  const leftW = 114;
  const rightW = CONTENT_W - leftW - gap;

  doc.setFillColor(...CARD_BG);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.22);
  doc.roundedRect(MARGIN_X, cardY, leftW, cardH, 1.4, 1.4, 'FD');
  doc.roundedRect(MARGIN_X + leftW + gap, cardY, rightW, cardH, 1.4, 1.4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('DELIVER TO', MARGIN_X + 2.8, cardY + 3.6);

  doc.setFontSize(8.2);
  doc.setTextColor(...SLATE_900);
  const custTitle = site?.site_name ? `${customer.business_name} — ${site.site_name}` : customer.business_name;
  doc.text(custTitle, MARGIN_X + 2.8, cardY + 7.2, { maxWidth: leftW - 5.6 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...SLATE_600);
  const delAddr = site?.address || customer.billing_address || '';
  if (delAddr) doc.text(delAddr, MARGIN_X + 2.8, cardY + 10.6, { maxWidth: leftW - 5.6 });
  const custContact = [
    site?.mobile || customer.mobile ? `Ph: ${site?.mobile || customer.mobile}` : '',
    customer.gstin ? `GSTIN: ${customer.gstin}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (custContact) doc.text(custContact, MARGIN_X + 2.8, cardY + 13.8, { maxWidth: leftW - 5.6 });

  const rx = MARGIN_X + leftW + gap + 2.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('DISPATCH SUMMARY', rx, cardY + 3.6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...SLATE_700);
  doc.text(`Order Date: ${order ? formatDateIN(order.order_date) : '—'}`, rx, cardY + 7.2);
  doc.text(`Items: ${delivery.items.length}`, rx, cardY + 10.5);
  doc.text(`Receiver: ${delivery.receiver_name || '—'}`, rx, cardY + 13.8, { maxWidth: rightW - 5.6 });

  const orderQtyByItemId = new Map<string, number>();
  const orderQtyByProductId = new Map<string, number>();
  if (order) {
    for (const oi of order.items) {
      orderQtyByItemId.set(oi.id, oi.ordered_qty);
      orderQtyByProductId.set(oi.product_id, (orderQtyByProductId.get(oi.product_id) ?? 0) + oi.ordered_qty);
    }
  }

  let totalOrderQty = 0;
  let totalDeliveredQty = 0;
  let totalAmount = 0;

  const body = delivery.items.map((it, idx) => {
    const ordQty = orderQtyByItemId.get(it.order_item_id) ?? orderQtyByProductId.get(it.product_id) ?? it.delivered_qty;
    const delQty = it.delivered_qty;
    const amount = delQty * it.billing_rate;
    totalOrderQty += ordQty;
    totalDeliveredQty += delQty;
    totalAmount += amount;

    if (showRates) {
      return [
        idx + 1,
        it.product_name,
        it.unit_code,
        formatQty(ordQty),
        formatQty(delQty),
        formatINR(it.billing_rate, false),
        formatINR(amount, false),
      ];
    }
    return [idx + 1, it.product_name, it.unit_code, formatQty(ordQty), formatQty(delQty)];
  });

  const head = showRates
    ? [['#', 'Product', 'Unit', 'Ord. Qty', 'Del. Qty', 'Rate (INR)', 'Amount (INR)']]
    : [['#', 'Product', 'Unit', 'Ord. Qty', 'Del. Qty']];

  const foot = showRates
    ? [['', 'TOTAL', `${delivery.items.length} items`, formatQty(totalOrderQty), formatQty(totalDeliveredQty), '', formatINR(totalAmount, false)]]
    : [['', 'TOTAL', `${delivery.items.length} items`, formatQty(totalOrderQty), formatQty(totalDeliveredQty)]];

  autoTable(doc, {
    startY: cardY + cardH + 3,
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 18 },
    head,
    body,
    foot,
    theme: 'grid',
    styles: {
      fontSize: 7.2,
      cellPadding: { top: 1.3, right: 1.8, bottom: 1.3, left: 1.8 },
      textColor: SLATE_900,
      lineColor: BORDER_COLOR,
      lineWidth: 0.18,
      valign: 'middle',
    },
    headStyles: {
      fillColor: BRAND_GREEN,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 7.1,
      cellPadding: { top: 1.6, right: 1.8, bottom: 1.6, left: 1.8 },
    },
    footStyles: {
      fillColor: FOOT_BG,
      textColor: SLATE_900,
      fontStyle: 'bold',
      fontSize: 7.2,
    },
    alternateRowStyles: { fillColor: ALT_ROW_BG },
    columnStyles: showRates
      ? {
          0: { halign: 'center', cellWidth: 8 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 16 },
          3: { halign: 'right', cellWidth: 19 },
          4: { halign: 'right', cellWidth: 19 },
          5: { halign: 'right', cellWidth: 24 },
          6: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
        }
      : {
          0: { halign: 'center', cellWidth: 10 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 20 },
          3: { halign: 'right', cellWidth: 26 },
          4: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
        },
  });

  const lastY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  let footerY = lastY + (delivery.remarks ? 5.5 : 6.5);
  if (footerY > 268) {
    doc.addPage();
    footerY = 16;
  }

  if (delivery.remarks) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.8);
    doc.setTextColor(...SLATE_600);
    doc.text(`Remarks: ${delivery.remarks}`, MARGIN_X, lastY + 3.8, { maxWidth: CONTENT_W });
    footerY += 3;
  }

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.22);
  doc.line(MARGIN_X, footerY + 9, MARGIN_X + 56, footerY + 9);
  doc.line(PAGE_W - MARGIN_X - 56, footerY + 9, PAGE_W - MARGIN_X, footerY + 9);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...SLATE_900);
  doc.text(`Receiver Signature${delivery.receiver_name ? ` (${delivery.receiver_name})` : ''}`, MARGIN_X, footerY + 12.6);
  doc.text(`For ${tenant.name}`, PAGE_W - MARGIN_X, footerY + 12.6, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.3);
  doc.setTextColor(...SLATE_600);
  doc.text('Received goods in good condition', MARGIN_X, footerY + 15.8);
  doc.text('Authorized Signatory', PAGE_W - MARGIN_X, footerY + 15.8, { align: 'right' });

  drawPageFooters(doc, `Delivery Challan  •  ${showRates ? 'With Rates' : 'Without Rates'}`);
  doc.save(`${delivery.challan_number ?? delivery.id}.pdf`);
}

/**
 * Generate Payment Receipt PDF (modern compact layout)
 */
export function downloadPaymentReceiptPDF(params: {
  payment: Payment;
  tenant: Tenant;
  customer: SupplierCustomer;
}) {
  const { payment, tenant, customer } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const headerBottom = drawCompactHeader(doc, {
    tenant,
    title: 'PAYMENT RECEIPT',
    accent: BRAND_GREEN,
    docNumber: payment.receipt_number,
    metaLines: [
      `Date: ${formatDateIN(payment.payment_date)}`,
      `Mode: ${payment.payment_mode.toUpperCase()}`,
    ],
  });

  const cardY = headerBottom;
  doc.setFillColor(...CARD_BG);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.22);
  doc.roundedRect(MARGIN_X, cardY, CONTENT_W, 24, 1.4, 1.4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  doc.setTextColor(...BRAND_GREEN);
  doc.text('RECEIVED WITH THANKS FROM', MARGIN_X + 3, cardY + 4.5);
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE_900);
  doc.text(`${customer.business_name} (${customer.customer_code})`, MARGIN_X + 3, cardY + 9.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...SLATE_700);
  doc.text(`Reference: ${payment.reference_number ?? '—'}`, MARGIN_X + 3, cardY + 14.2);
  doc.text(`Amount in Words: ${amountToWordsINR(payment.amount)}`, MARGIN_X + 3, cardY + 19, {
    maxWidth: CONTENT_W - 60,
  });

  doc.setFillColor(...BRAND_GREEN);
  doc.roundedRect(PAGE_W - MARGIN_X - 54, cardY + 5, 50, 14, 1.2, 1.2, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(255, 255, 255);
  doc.text('AMOUNT RECEIVED (INR)', PAGE_W - MARGIN_X - 29, cardY + 10, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(formatINR(payment.amount, false), PAGE_W - MARGIN_X - 29, cardY + 15.8, {
    align: 'center',
  });

  drawPageFooters(doc, `Payment Receipt  •  ${payment.receipt_number}`);
  doc.save(`${payment.receipt_number}.pdf`);
}

/**
 * Generate modern, compact A4 Credit Note or Debit Note PDF
 */
export function downloadCreditDebitNotePDF(params: {
  type: 'credit_note' | 'debit_note';
  noteNumber: string;
  noteDate: string;
  reason: string;
  remarks?: string;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  tenant: Tenant;
  customer: SupplierCustomer;
}) {
  const {
    type,
    noteNumber,
    noteDate,
    reason,
    remarks,
    subtotalAmount,
    taxAmount,
    totalAmount,
    tenant,
    customer,
  } = params;
  const isCredit = type === 'credit_note';
  const title = isCredit ? 'CREDIT NOTE' : 'DEBIT NOTE';
  const accent: [number, number, number] = isCredit ? BRAND_GREEN : BRAND_AMBER;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const headerBottom = drawCompactHeader(doc, {
    tenant,
    title,
    accent,
    docNumber: noteNumber,
    metaLines: [
      `Date: ${formatDateIN(noteDate)}`,
      `Adjustment: ${isCredit ? 'Credit to Account' : 'Debit to Account'}`,
    ],
  });

  // Compact 2-card strip
  const cardY = headerBottom;
  const cardH = 15.5;
  const gap = 3;
  const leftW = 115;
  const rightW = CONTENT_W - leftW - gap;

  doc.setFillColor(...CARD_BG);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.22);
  doc.roundedRect(MARGIN_X, cardY, leftW, cardH, 1.4, 1.4, 'FD');
  doc.roundedRect(MARGIN_X + leftW + gap, cardY, rightW, cardH, 1.4, 1.4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...accent);
  doc.text('ISSUED TO', MARGIN_X + 2.8, cardY + 3.6);
  doc.setFontSize(8.2);
  doc.setTextColor(...SLATE_900);
  doc.text(`${customer.business_name} (${customer.customer_code})`, MARGIN_X + 2.8, cardY + 7.2, {
    maxWidth: leftW - 5.6,
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...SLATE_600);
  if (customer.billing_address) {
    doc.text(customer.billing_address, MARGIN_X + 2.8, cardY + 10.6, { maxWidth: leftW - 5.6 });
  }
  const custMeta = [
    customer.gstin ? `GSTIN: ${customer.gstin}` : 'GSTIN: N/A',
    customer.mobile ? `Ph: ${customer.mobile}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  doc.text(custMeta, MARGIN_X + 2.8, cardY + 13.8, { maxWidth: leftW - 5.6 });

  const rx = MARGIN_X + leftW + gap + 2.8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...accent);
  doc.text('NOTE SUMMARY', rx, cardY + 3.6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...SLATE_700);
  doc.text(`Reason: ${reason.replace(/_/g, ' ')}`, rx, cardY + 7.2, { maxWidth: rightW - 5.6 });
  doc.text(`Tax Applied: ${taxAmount > 0 ? `INR ${formatINR(taxAmount, false)}` : 'None'}`, rx, cardY + 10.6);
  doc.text(`Total: INR ${formatINR(totalAmount, false)}`, rx, cardY + 13.8);

  // Compact table
  autoTable(doc, {
    startY: cardY + cardH + 3.5,
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 20 },
    head: [['#', 'Particulars / Description', 'Reason', 'Subtotal (INR)', 'Tax (INR)', 'Total (INR)']],
    body: [
      [
        1,
        remarks?.trim() || `${isCredit ? 'Credit' : 'Debit'} adjustment`,
        reason.replace(/_/g, ' '),
        formatINR(subtotalAmount, false),
        formatINR(taxAmount, false),
        formatINR(totalAmount, false),
      ],
    ],
    foot: [
      [
        '',
        'TOTAL',
        '',
        formatINR(subtotalAmount, false),
        formatINR(taxAmount, false),
        formatINR(totalAmount, false),
      ],
    ],
    theme: 'grid',
    styles: {
      fontSize: 7.4,
      cellPadding: { top: 2, right: 2, bottom: 2, left: 2 },
      textColor: SLATE_900,
      lineColor: BORDER_COLOR,
      lineWidth: 0.2,
    },
    headStyles: { fillColor: accent, textColor: [255, 255, 255], fontSize: 7.2, fontStyle: 'bold' },
    footStyles: { fillColor: FOOT_BG, textColor: SLATE_900, fontStyle: 'bold', fontSize: 7.4 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { halign: 'left' },
      2: { halign: 'left', cellWidth: 34 },
      3: { halign: 'right', cellWidth: 26 },
      4: { halign: 'right', cellWidth: 22 },
      5: { halign: 'right', cellWidth: 26, fontStyle: 'bold' },
    },
  });

  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  const summaryW = 64;
  const leftW2 = CONTENT_W - summaryW - 4;
  const summaryX = PAGE_W - MARGIN_X - summaryW;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  doc.setTextColor(...accent);
  doc.text('AMOUNT IN WORDS', MARGIN_X, y + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(...SLATE_900);
  doc.text(amountToWordsINR(totalAmount), MARGIN_X, y + 6.8, { maxWidth: leftW2 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(...SLATE_600);
  doc.text(
    `This is a computer-generated ${title.toLowerCase()} issued by ${tenant.name}.`,
    MARGIN_X,
    y + 14.5,
    { maxWidth: leftW2 }
  );

  // Totals box
  const rows: Array<[string, string, boolean?]> = [
    ['Subtotal', formatINR(subtotalAmount, false)],
    ['GST / Tax', formatINR(taxAmount, false)],
    ['TOTAL (INR)', formatINR(totalAmount, false), true],
  ];
  const rowH = 4.6;
  const boxH = rows.length * rowH + 2;
  doc.setFillColor(...CARD_BG);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.22);
  doc.roundedRect(summaryX, y, summaryW, boxH, 1.2, 1.2, 'FD');

  rows.forEach(([label, val, isTotal], idx) => {
    const ry = y + 4 + idx * rowH;
    if (isTotal) {
      doc.setFillColor(...accent);
      doc.rect(summaryX, ry - 3.2, summaryW, rowH + 0.6, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(255, 255, 255);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...SLATE_700);
    }
    doc.text(label, summaryX + 2.5, ry);
    doc.text(val, summaryX + summaryW - 2.5, ry, { align: 'right' });
  });

  // Signatory line
  const sigY = y + boxH + 10;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.22);
  doc.line(PAGE_W - MARGIN_X - 56, sigY + 6, PAGE_W - MARGIN_X, sigY + 6);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...SLATE_900);
  doc.text(`For ${tenant.name}`, PAGE_W - MARGIN_X, sigY + 9.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.3);
  doc.setTextColor(...SLATE_600);
  doc.text('Authorized Signatory', PAGE_W - MARGIN_X, sigY + 12.5, { align: 'right' });

  drawPageFooters(doc, `${title}  •  ${noteNumber}`);
  doc.save(`${noteNumber}.pdf`);
}

/**
 * Generate modern, compact A4 Customer Ledger Statement PDF
 */
export function downloadLedgerStatementPDF(params: {
  entries: LedgerEntry[];
  tenant: Tenant;
  customer: SupplierCustomer;
}) {
  const { entries, tenant, customer } = params;
  const withBalance = computeLedgerWithRunningBalance(entries);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const dates = withBalance.map((e) => e.entry_date).sort();
  const periodLabel = dates.length
    ? `${formatDateIN(dates[0])} to ${formatDateIN(dates[dates.length - 1])}`
    : 'No entries';
  const totalDebit = withBalance.reduce((s, e) => s + e.debit, 0);
  const totalCredit = withBalance.reduce((s, e) => s + e.credit, 0);
  const closingBalance = withBalance.length
    ? withBalance[withBalance.length - 1].running_balance
    : 0;

  const headerBottom = drawCompactHeader(doc, {
    tenant,
    title: 'LEDGER STATEMENT',
    accent: BRAND_GREEN,
    docNumber: customer.customer_code,
    metaLines: [
      `Period: ${periodLabel}`,
      `Entries: ${withBalance.length}`,
    ],
  });

  // Compact Account Header Card
  const cardY = headerBottom;
  const cardH = 12;
  doc.setFillColor(...CARD_BG);
  doc.setDrawColor(...BORDER_COLOR);
  doc.setLineWidth(0.22);
  doc.roundedRect(MARGIN_X, cardY, CONTENT_W, cardH, 1.4, 1.4, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...SLATE_900);
  doc.text(customer.business_name, MARGIN_X + 2.8, cardY + 5, { maxWidth: 115 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...SLATE_600);
  const custMeta = [
    customer.gstin ? `GSTIN: ${customer.gstin}` : '',
    customer.mobile ? `Ph: ${customer.mobile}` : '',
    customer.city ? customer.city : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (custMeta) doc.text(custMeta, MARGIN_X + 2.8, cardY + 9.2);

  // Compact KPI Summary Strip (Total Debit | Total Credit | Closing Balance)
  const kpiY = cardY + cardH + 2.5;
  const kpiH = 10.5;
  const kpiGap = 2.5;
  const kpiW = (CONTENT_W - kpiGap * 2) / 3;
  const kpis: Array<[string, string, boolean?]> = [
    ['TOTAL DEBIT (INR)', formatINR(totalDebit, false)],
    ['TOTAL CREDIT (INR)', formatINR(totalCredit, false)],
    [
      'CLOSING BALANCE (INR)',
      `${formatINR(Math.abs(closingBalance), false)} ${closingBalance >= 0 ? 'Dr' : 'Cr'}`,
      true,
    ],
  ];

  kpis.forEach(([label, val, highlight], i) => {
    const x = MARGIN_X + i * (kpiW + kpiGap);
    if (highlight) {
      doc.setFillColor(...BRAND_GREEN);
      doc.roundedRect(x, kpiY, kpiW, kpiH, 1.2, 1.2, 'F');
      doc.setTextColor(255, 255, 255);
    } else {
      doc.setFillColor(...CARD_BG);
      doc.setDrawColor(...BORDER_COLOR);
      doc.roundedRect(x, kpiY, kpiW, kpiH, 1.2, 1.2, 'FD');
      doc.setTextColor(...SLATE_600);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.8);
    doc.text(label, x + 2.8, kpiY + 3.8);
    doc.setFontSize(8.5);
    if (!highlight) doc.setTextColor(...SLATE_900);
    doc.text(val, x + 2.8, kpiY + 8.3);
  });

  // High-density readable Ledger Table
  autoTable(doc, {
    startY: kpiY + kpiH + 2.8,
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 14 },
    head: [['Date', 'Doc No', 'Type', 'Particulars', 'Debit', 'Credit', 'Balance']],
    body: withBalance.map((e) => [
      formatDateIN(e.entry_date),
      e.doc_number,
      e.doc_type.replace(/_/g, ' '),
      e.particulars,
      e.debit > 0 ? formatINR(e.debit, false) : '—',
      e.credit > 0 ? formatINR(e.credit, false) : '—',
      `${formatINR(Math.abs(e.running_balance), false)} ${e.running_balance >= 0 ? 'Dr' : 'Cr'}`,
    ]),
    foot: [
      [
        '',
        '',
        '',
        `TOTAL (${withBalance.length} entries)`,
        formatINR(totalDebit, false),
        formatINR(totalCredit, false),
        `${formatINR(Math.abs(closingBalance), false)} ${closingBalance >= 0 ? 'Dr' : 'Cr'}`,
      ],
    ],
    theme: 'grid',
    styles: {
      fontSize: 6.9,
      cellPadding: { top: 1.1, right: 1.5, bottom: 1.1, left: 1.5 },
      textColor: SLATE_900,
      lineColor: BORDER_COLOR,
      lineWidth: 0.16,
      valign: 'middle',
    },
    headStyles: {
      fillColor: BRAND_GREEN,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 6.8,
      cellPadding: { top: 1.4, right: 1.5, bottom: 1.4, left: 1.5 },
    },
    footStyles: {
      fillColor: FOOT_BG,
      textColor: SLATE_900,
      fontStyle: 'bold',
      fontSize: 6.9,
    },
    alternateRowStyles: { fillColor: ALT_ROW_BG },
    columnStyles: {
      0: { cellWidth: 19, halign: 'center' },
      1: { cellWidth: 26, halign: 'left' },
      2: { cellWidth: 21, halign: 'center' },
      3: { halign: 'left' },
      4: { cellWidth: 21, halign: 'right' },
      5: { cellWidth: 21, halign: 'right' },
      6: { cellWidth: 25, halign: 'right', fontStyle: 'bold' },
    },
  });

  drawPageFooters(doc, `Customer Ledger  •  ${customer.customer_code}`);
  doc.save(`Ledger-${customer.customer_code}.pdf`);
}

/**
 * Export rows to Excel (.xlsx) with Formula Injection Protection
 */
export async function exportToExcel(params: {
  filename: string;
  sheetName: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
}) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(params.sheetName);
  ws.addRow(params.headers);
  ws.getRow(1).font = { bold: true };

  for (const row of params.rows) {
    ws.addRow(row.map((cell) => sanitizeSpreadsheetCell(cell)));
  }

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = params.filename.endsWith('.xlsx') ? params.filename : `${params.filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Tally XML Export (Sales, Receipt, Credit Note, Debit Note Vouchers)
 */
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateTallyVouchersXML(params: {
  tenant: Tenant;
  settings: BusinessSettings;
  invoices: Invoice[];
  payments: Payment[];
  creditNotes?: CreditNote[];
  debitNotes?: DebitNote[];
  customers: SupplierCustomer[];
}): string {
  const { settings, invoices, payments, creditNotes = [], debitNotes = [], customers } = params;
  const tallyDate = (d: string) => d.replace(/-/g, '');

  const salesVouchers = invoices.map((inv) => {
    const cust = customers.find((c) => c.id === inv.customer_id);
    const partyName = escapeXml(cust?.business_name ?? 'Sundry Debtor');
    return `
      <TALLYMESSAGE xmlns:UDF="TallyUDF">
        <VOUCHER VCHTYPE="Sales" ACTION="Create">
          <DATE>${tallyDate(inv.invoice_date)}</DATE>
          <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
          <VOUCHERNUMBER>${escapeXml(inv.invoice_number)}</VOUCHERNUMBER>
          <PARTYLEDGERNAME>${partyName}</PARTYLEDGERNAME>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${partyName}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${inv.grand_total.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${escapeXml(settings.tally_config.salesLedger)}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${inv.taxable_amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          ${inv.cgst_amount > 0 ? `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${escapeXml(settings.tally_config.cgstLedger)}</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${inv.cgst_amount.toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>` : ''}
          ${inv.sgst_amount > 0 ? `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${escapeXml(settings.tally_config.sgstLedger)}</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${inv.sgst_amount.toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>` : ''}
          ${inv.igst_amount > 0 ? `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${escapeXml(settings.tally_config.igstLedger)}</LEDGERNAME><ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE><AMOUNT>${inv.igst_amount.toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>` : ''}
        </VOUCHER>
      </TALLYMESSAGE>`;
  });

  const receiptVouchers = payments
    .filter((p) => p.status === 'posted')
    .map((pay) => {
      const cust = customers.find((c) => c.id === pay.customer_id);
      const partyName = escapeXml(cust?.business_name ?? 'Sundry Debtor');
      const bankOrCash = pay.payment_mode === 'cash' ? settings.tally_config.cashLedger : settings.tally_config.bankLedger;
      return `
      <TALLYMESSAGE xmlns:UDF="TallyUDF">
        <VOUCHER VCHTYPE="Receipt" ACTION="Create">
          <DATE>${tallyDate(pay.payment_date)}</DATE>
          <VOUCHERTYPENAME>Receipt</VOUCHERTYPENAME>
          <VOUCHERNUMBER>${escapeXml(pay.receipt_number)}</VOUCHERNUMBER>
          <PARTYLEDGERNAME>${partyName}</PARTYLEDGERNAME>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${partyName}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${pay.amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${escapeXml(bankOrCash)}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${pay.amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
        </VOUCHER>
      </TALLYMESSAGE>`;
    });

  const creditNoteVouchers = creditNotes
    .filter((cn) => cn.status === 'posted')
    .map((cn) => {
      const cust = customers.find((c) => c.id === cn.customer_id);
      const partyName = escapeXml(cust?.business_name ?? 'Sundry Debtor');
      return `
      <TALLYMESSAGE xmlns:UDF="TallyUDF">
        <VOUCHER VCHTYPE="Credit Note" ACTION="Create">
          <DATE>${tallyDate(cn.note_date)}</DATE>
          <VOUCHERTYPENAME>Credit Note</VOUCHERTYPENAME>
          <VOUCHERNUMBER>${escapeXml(cn.credit_note_number)}</VOUCHERNUMBER>
          <PARTYLEDGERNAME>${partyName}</PARTYLEDGERNAME>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${partyName}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${cn.total_amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${escapeXml(settings.tally_config.salesLedger)}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${cn.total_amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
        </VOUCHER>
      </TALLYMESSAGE>`;
    });

  const debitNoteVouchers = debitNotes
    .filter((dn) => dn.status === 'posted')
    .map((dn) => {
      const cust = customers.find((c) => c.id === dn.customer_id);
      const partyName = escapeXml(cust?.business_name ?? 'Sundry Debtor');
      return `
      <TALLYMESSAGE xmlns:UDF="TallyUDF">
        <VOUCHER VCHTYPE="Debit Note" ACTION="Create">
          <DATE>${tallyDate(dn.note_date)}</DATE>
          <VOUCHERTYPENAME>Debit Note</VOUCHERTYPENAME>
          <VOUCHERNUMBER>${escapeXml(dn.debit_note_number)}</VOUCHERNUMBER>
          <PARTYLEDGERNAME>${partyName}</PARTYLEDGERNAME>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${partyName}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
            <AMOUNT>-${dn.total_amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
          <ALLLEDGERENTRIES.LIST>
            <LEDGERNAME>${escapeXml(settings.tally_config.salesLedger)}</LEDGERNAME>
            <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
            <AMOUNT>${dn.total_amount.toFixed(2)}</AMOUNT>
          </ALLLEDGERENTRIES.LIST>
        </VOUCHER>
      </TALLYMESSAGE>`;
    });

  return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
      </REQUESTDESC>
      <REQUESTDATA>
        ${salesVouchers.join('\n')}
        ${receiptVouchers.join('\n')}
        ${creditNoteVouchers.join('\n')}
        ${debitNoteVouchers.join('\n')}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
}
