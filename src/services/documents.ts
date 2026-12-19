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
import { computeLedgerWithRunningBalance } from '@/services/businessRules';

/**
 * Generate A4 GST Tax Invoice / Bill of Supply PDF
 */
export function downloadInvoicePDF(params: {
  invoice: Invoice;
  tenant: Tenant;
  customer: SupplierCustomer;
  settings?: BusinessSettings;
}) {
  const { invoice, tenant, customer, settings } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header
  doc.setFillColor(21, 128, 61);
  doc.rect(0, 0, 210, 6, 'F');

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(tenant.name, 14, 18);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(tenant.address, 14, 24);
  doc.text(`${tenant.city}, ${tenant.state} - ${tenant.pin_code} | GSTIN: ${tenant.gstin || 'Unregistered'}`, 14, 29);

  doc.setFontSize(13);
  doc.setTextColor(21, 128, 61);
  doc.text(invoice.invoice_type === 'tax_invoice' ? 'TAX INVOICE' : 'BILL OF SUPPLY', 196, 18, { align: 'right' });

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Invoice No: ${invoice.invoice_number}`, 196, 25, { align: 'right' });
  doc.text(`Date: ${formatDateIN(invoice.invoice_date)}`, 196, 30, { align: 'right' });
  doc.text(`Due Date: ${formatDateIN(invoice.due_date)}`, 196, 35, { align: 'right' });

  // Bill To
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 40, 196, 40);
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('BILL TO:', 14, 46);
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(customer.business_name, 14, 51);
  doc.setFontSize(9);
  doc.text(customer.billing_address, 14, 56);
  doc.text(`Place of Supply: ${invoice.place_of_supply_state} (${invoice.place_of_supply_code}) | GSTIN: ${customer.gstin || 'N/A'}`, 14, 61);

  // Line Items
  autoTable(doc, {
    startY: 67,
    head: [['#', 'Product', 'HSN', 'Qty', 'Unit', 'Rate', 'Disc', 'Taxable', 'GST%', 'Total']],
    body: invoice.items.map((it, idx) => [
      idx + 1,
      it.product_name,
      it.hsn_sac_code ?? '—',
      formatQty(it.quantity),
      it.unit_code,
      formatINR(it.rate, false),
      formatINR(it.discount_amount, false),
      formatINR(it.taxable_amount, false),
      `${it.gst_rate_pct}%`,
      formatINR(it.line_total, false),
    ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [21, 128, 61], textColor: 255 },
  });

  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  doc.setFontSize(9);
  doc.text(`Amount in Words: ${amountToWordsINR(invoice.grand_total)}`, 14, finalY);

  doc.text(`Subtotal: ${formatINR(invoice.subtotal_amount, false)}`, 196, finalY, { align: 'right' });
  doc.text(`Discount: ${formatINR(invoice.discount_amount, false)}`, 196, finalY + 5, { align: 'right' });
  doc.text(`Taxable: ${formatINR(invoice.taxable_amount, false)}`, 196, finalY + 10, { align: 'right' });
  if (invoice.is_inter_state) {
    doc.text(`IGST: ${formatINR(invoice.igst_amount, false)}`, 196, finalY + 15, { align: 'right' });
  } else {
    doc.text(`CGST: ${formatINR(invoice.cgst_amount, false)} | SGST: ${formatINR(invoice.sgst_amount, false)}`, 196, finalY + 15, { align: 'right' });
  }
  doc.setFontSize(11);
  doc.setTextColor(21, 128, 61);
  doc.text(`Grand Total: INR ${formatINR(invoice.grand_total, false)}`, 196, finalY + 22, { align: 'right' });

  if (settings?.bank_name) {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`Bank: ${settings.bank_name} | A/c: ${settings.bank_account_no} | IFSC: ${settings.bank_ifsc}`, 14, finalY + 18);
  }
  doc.text('Authorized Signatory', 196, finalY + 38, { align: 'right' });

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
  const pageW = 210;
  const marginX = 10;
  const contentW = pageW - marginX * 2; // 190mm

  // Top accent bar
  doc.setFillColor(21, 128, 61);
  doc.rect(0, 0, pageW, 4, 'F');

  // Compact Header (Left: Supplier, Right: Challan meta)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(tenant.name, marginX, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  const supAddress = [tenant.address, tenant.city, tenant.state, tenant.pin_code].filter(Boolean).join(', ');
  if (supAddress) {
    doc.text(supAddress, marginX, 16.5, { maxWidth: 112 });
  }
  const supMeta = [
    tenant.gstin ? `GSTIN: ${tenant.gstin}` : 'GST Unregistered',
    tenant.mobile ? `Ph: ${tenant.mobile}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  doc.text(supMeta, marginX, 23);

  // Right title & key-value block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(21, 128, 61);
  doc.text('DELIVERY CHALLAN', pageW - marginX, 11.5, { align: 'right' });

  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(delivery.challan_number ?? 'DC-DRAFT', pageW - marginX, 16, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Date: ${formatDateIN(delivery.delivery_date)}`, pageW - marginX, 19.8, { align: 'right' });
  doc.text(`Order Ref: ${delivery.order_number}`, pageW - marginX, 23.6, { align: 'right' });

  // Compact 2-card info strip (Deliver To + Dispatch Info)
  const cardY = 26.5;
  const cardH = 15.5;
  const gap = 3;
  const leftW = 114;
  const rightW = contentW - leftW - gap;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, cardY, leftW, cardH, 1.5, 1.5, 'FD');
  doc.roundedRect(marginX + leftW + gap, cardY, rightW, cardH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(21, 128, 61);
  doc.text('DELIVER TO', marginX + 3, cardY + 4);

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  const custTitle = site?.site_name ? `${customer.business_name} — ${site.site_name}` : customer.business_name;
  doc.text(custTitle, marginX + 3, cardY + 8, { maxWidth: leftW - 6 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  const delAddr = site?.address || customer.billing_address || '';
  if (delAddr) doc.text(delAddr, marginX + 3, cardY + 11.4, { maxWidth: leftW - 6 });
  const custContact = [
    site?.mobile || customer.mobile ? `Ph: ${site?.mobile || customer.mobile}` : '',
    customer.gstin ? `GSTIN: ${customer.gstin}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (custContact) doc.text(custContact, marginX + 3, cardY + 14.3, { maxWidth: leftW - 6 });

  // Dispatch Card
  const rx = marginX + leftW + gap + 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(21, 128, 61);
  doc.text('DISPATCH SUMMARY', rx, cardY + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);
  doc.text(`Order Date: ${order ? formatDateIN(order.order_date) : '—'}`, rx, cardY + 7.8);
  doc.text(`Items: ${delivery.items.length}`, rx, cardY + 11.1);
  doc.text(`Receiver: ${delivery.receiver_name || '—'}`, rx, cardY + 14.3, { maxWidth: rightW - 6 });

  // Map order item quantities for quick lookup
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
    startY: cardY + cardH + 3.5,
    margin: { left: marginX, right: marginX, bottom: 26 },
    head,
    body,
    foot,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: { top: 1.5, right: 2, bottom: 1.5, left: 2 },
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [21, 128, 61],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 7.5,
      cellPadding: { top: 1.8, right: 2, bottom: 1.8, left: 2 },
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: showRates
      ? {
          0: { halign: 'center', cellWidth: 9 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 16 },
          3: { halign: 'right', cellWidth: 20 },
          4: { halign: 'right', cellWidth: 20 },
          5: { halign: 'right', cellWidth: 24 },
          6: { halign: 'right', cellWidth: 26 },
        }
      : {
          0: { halign: 'center', cellWidth: 10 },
          1: { halign: 'left' },
          2: { halign: 'center', cellWidth: 20 },
          3: { halign: 'right', cellWidth: 28 },
          4: { halign: 'right', cellWidth: 28 },
        },
  });

  const lastY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  let footerY = lastY + (delivery.remarks ? 6 : 8);

  if (footerY > 274) {
    doc.addPage();
    footerY = 18;
  }

  if (delivery.remarks) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    doc.text(`Remarks: ${delivery.remarks}`, marginX, lastY + 4, { maxWidth: contentW });
    footerY += 4;
  }

  // Compact signature strip
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(marginX, footerY + 10, marginX + 58, footerY + 10);
  doc.line(pageW - marginX - 58, footerY + 10, pageW - marginX, footerY + 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Receiver Signature${delivery.receiver_name ? ` (${delivery.receiver_name})` : ''}`, marginX, footerY + 14);
  doc.text(`For ${tenant.name}`, pageW - marginX, footerY + 14, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Received goods in good condition', marginX, footerY + 17.5);
  doc.text('Authorized Signatory', pageW - marginX, footerY + 17.5, { align: 'right' });

  // Bottom brand note
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Generated via SupplySarthi  •  ${showRates ? 'With Rates' : 'Without Rates'}  •  Page ${i} of ${pageCount}`,
      pageW / 2,
      292,
      { align: 'center' }
    );
  }

  doc.save(`${delivery.challan_number ?? delivery.id}.pdf`);
}

/**
 * Generate Payment Receipt PDF
 */
export function downloadPaymentReceiptPDF(params: {
  payment: Payment;
  tenant: Tenant;
  customer: SupplierCustomer;
}) {
  const { payment, tenant, customer } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(21, 128, 61);
  doc.rect(0, 0, 210, 6, 'F');
  doc.setFontSize(15);
  doc.text(tenant.name, 14, 18);
  doc.setFontSize(13);
  doc.setTextColor(21, 128, 61);
  doc.text('PAYMENT RECEIPT', 196, 18, { align: 'right' });

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Receipt No: ${payment.receipt_number}`, 14, 34);
  doc.text(`Date: ${formatDateIN(payment.payment_date)}`, 14, 40);
  doc.text(`Received From: ${customer.business_name}`, 14, 46);
  doc.text(`Payment Mode: ${payment.payment_mode.toUpperCase()}`, 14, 52);
  doc.text(`Reference: ${payment.reference_number ?? '—'}`, 14, 58);
  doc.text(`Amount Received: INR ${formatINR(payment.amount, false)}`, 14, 66);
  doc.text(`In Words: ${amountToWordsINR(payment.amount)}`, 14, 72);

  doc.save(`${payment.receipt_number}.pdf`);
}

/**
 * Generate Credit Note or Debit Note PDF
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
  const accent: [number, number, number] = isCredit ? [21, 128, 61] : [217, 119, 6];

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFillColor(accent[0], accent[1], accent[2]);
  doc.rect(0, 0, 210, 6, 'F');

  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(tenant.name, 14, 18);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  const sellerLine = [tenant.address, tenant.city, tenant.state].filter(Boolean).join(', ');
  if (sellerLine) doc.text(sellerLine, 14, 24);
  const taxIds = [
    tenant.gst_registered && tenant.gstin ? `GSTIN: ${tenant.gstin}` : 'Unregistered',
    tenant.pan ? `PAN: ${tenant.pan}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (taxIds) doc.text(taxIds, 14, 29);

  doc.setFontSize(14);
  doc.setTextColor(accent[0], accent[1], accent[2]);
  doc.text(title, 196, 18, { align: 'right' });

  doc.setDrawColor(226, 232, 240);
  doc.line(14, 34, 196, 34);

  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Note No: ${noteNumber}`, 14, 42);
  doc.text(`Date: ${formatDateIN(noteDate)}`, 14, 48);
  doc.text(`Customer: ${customer.business_name} (${customer.customer_code})`, 14, 54);
  if (customer.gstin) doc.text(`Customer GSTIN: ${customer.gstin}`, 14, 60);

  autoTable(doc, {
    startY: customer.gstin ? 68 : 62,
    head: [['Description', 'Reason', 'Subtotal (INR)', 'Tax (INR)', 'Total (INR)']],
    body: [
      [
        remarks?.trim() || `${isCredit ? 'Credit' : 'Debit'} adjustment`,
        reason.replace(/_/g, ' '),
        formatINR(subtotalAmount, false),
        formatINR(taxAmount, false),
        formatINR(totalAmount, false),
      ],
    ],
    headStyles: { fillColor: accent, textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [15, 23, 42] },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 100;
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Amount in Words: ${amountToWordsINR(totalAmount)}`, 14, finalY + 10);
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `This is a computer-generated ${title.toLowerCase()} issued by ${tenant.name}.`,
    14,
    finalY + 20
  );

  doc.save(`${noteNumber}.pdf`);
}

/**
 * Generate Customer Ledger Statement PDF
 */
export function downloadLedgerStatementPDF(params: {
  entries: LedgerEntry[];
  tenant: Tenant;
  customer: SupplierCustomer;
}) {
  const { entries, tenant, customer } = params;
  const withBalance = computeLedgerWithRunningBalance(entries);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.text(`${tenant.name} — Customer Ledger Statement`, 14, 18);
  doc.setFontSize(10);
  doc.text(`Customer: ${customer.business_name} (${customer.customer_code})`, 14, 25);

  autoTable(doc, {
    startY: 32,
    head: [['Date', 'Doc No', 'Particulars', 'Debit', 'Credit', 'Balance']],
    body: withBalance.map((e) => [
      formatDateIN(e.entry_date),
      e.doc_number,
      e.particulars,
      e.debit > 0 ? formatINR(e.debit, false) : '—',
      e.credit > 0 ? formatINR(e.credit, false) : '—',
      formatINR(e.running_balance, false),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [21, 128, 61], textColor: 255 },
  });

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

