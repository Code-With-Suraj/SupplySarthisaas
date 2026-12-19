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
 * Generate A4 Delivery Challan PDF (with or without rates)
 */
export function downloadChallanPDF(params: {
  delivery: Delivery;
  tenant: Tenant;
  customer: SupplierCustomer;
  site?: CustomerSite;
  showRates: boolean;
}) {
  const { delivery, tenant, customer, site, showRates } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(21, 128, 61);
  doc.rect(0, 0, 210, 6, 'F');
  doc.setFontSize(15);
  doc.text(tenant.name, 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`${tenant.address} | GSTIN: ${tenant.gstin}`, 14, 24);

  doc.setFontSize(13);
  doc.setTextColor(21, 128, 61);
  doc.text('DELIVERY CHALLAN', 196, 18, { align: 'right' });
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Challan No: ${delivery.challan_number ?? 'DC-DRAFT'}`, 196, 25, { align: 'right' });
  doc.text(`Date: ${formatDateIN(delivery.delivery_date)}`, 196, 30, { align: 'right' });
  doc.text(`Order Ref: ${delivery.order_number}`, 196, 35, { align: 'right' });

  doc.text(`Deliver To: ${customer.business_name} (${site?.site_name ?? ''})`, 14, 46);
  doc.text(`Address: ${site?.address ?? customer.billing_address}`, 14, 51);

  const head = showRates
    ? [['#', 'Product', 'Unit', 'Delivered Qty', 'Rate', 'Amount']]
    : [['#', 'Product', 'Unit', 'Delivered Qty']];

  const body = delivery.items.map((it, idx) =>
    showRates
      ? [idx + 1, it.product_name, it.unit_code, formatQty(it.delivered_qty), formatINR(it.billing_rate, false), formatINR(it.delivered_qty * it.billing_rate, false)]
      : [idx + 1, it.product_name, it.unit_code, formatQty(it.delivered_qty)]
  );

  autoTable(doc, {
    startY: 58,
    head,
    body,
    styles: { fontSize: 9 },
    headStyles: { fillColor: [21, 128, 61], textColor: 255 },
  });

  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  doc.text(`Receiver Signature (${delivery.receiver_name ?? '____________'})`, 14, finalY);
  doc.text('Authorized Signatory', 196, finalY, { align: 'right' });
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

