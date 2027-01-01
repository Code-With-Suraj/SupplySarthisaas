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
  PurchaseOrder,
  SupplierCustomer,
  Tenant,
  Vendor,
} from '@/types/database';
import {
  amountToWordsINR,
  formatDateIN,
  formatINR,
  formatQty,
  sanitizeSpreadsheetCell,
} from '@/utils/formatters';
import { resolveInvoiceType } from '@/services/businessRules';
import { useAppStore } from '@/services/engine';
import { resolveEffectiveDocumentBranding } from '@/utils/planFeatures';

function getEffectiveBranding(tenantId: string, settings?: BusinessSettings) {
  const { subscriptions, plans } = useAppStore.getState();
  const sub = subscriptions.find((s) => s.tenant_id === tenantId) ?? null;
  const plan = plans.find((p) => p.code === sub?.plan_code) ?? null;
  return resolveEffectiveDocumentBranding(settings, sub, plan);
}

// A4 dimensions & crisp Black & White print-safe accounting palette
const PAGE_W = 210;
const MARGIN_X = 9;
const CONTENT_W = PAGE_W - MARGIN_X * 2; // 192mm
const INK_BLACK: [number, number, number] = [0, 0, 0];
const INK_DARK: [number, number, number] = [28, 28, 28];
const INK_MUTED: [number, number, number] = [70, 70, 70];
const BORDER_DARK: [number, number, number] = [30, 30, 30];
const BORDER_LIGHT: [number, number, number] = [130, 130, 130];
const HEAD_BG: [number, number, number] = [235, 235, 235];
const FOOT_BG: [number, number, number] = [242, 242, 242];
const ALT_ROW_BG: [number, number, number] = [250, 250, 250];

function hexToRgb(hex?: string): [number, number, number] | null {
  if (!hex || !/^#?[0-9a-fA-F]{6}$/.test(hex)) return null;
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function getDataUrlFormat(dataUrl: string): 'PNG' | 'JPEG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'PNG';
}

function drawPageFooters(doc: jsPDF, centerNote: string, footerOverride?: string) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(...BORDER_LIGHT);
    doc.setLineWidth(0.2);
    doc.line(MARGIN_X, 287.5, PAGE_W - MARGIN_X, 287.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...INK_MUTED);
    doc.text(
      footerOverride?.trim() || 'Computer-Generated Document  |  SupplySarthi (supplysarthi.in)',
      MARGIN_X,
      291
    );
    doc.text(centerNote, PAGE_W / 2, 291, { align: 'center' });
    doc.text(`Page ${i} of ${pageCount}`, PAGE_W - MARGIN_X, 291, { align: 'right' });
  }
}

/**
 * Draws a standard B&W accounting-style top title + Supplier + Document Meta header box.
 * Returns the Y coordinate directly below the header box.
 */
function drawAccountingHeader(
  doc: jsPDF,
  params: {
    tenant: Tenant;
    settings?: BusinessSettings;
    title: string;
    copyLabel?: string;
    metaRows: Array<[string, string]>;
  }
): number {
  const { tenant, settings, title, copyLabel, metaRows } = params;
  const topY = 8;

  const branding = getEffectiveBranding(tenant.id, settings);
  const accentRgb = hexToRgb(branding?.accent_color);
  const hasLogo = Boolean(branding?.logo_url && branding.logo_url.startsWith('data:image/'));
  const logoUrl = hasLogo ? branding!.logo_url! : '';

  // Title strip (uses custom brand accent color when configured, else crisp B&W)
  doc.setFillColor(...(accentRgb ?? HEAD_BG));
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.35);
  doc.rect(MARGIN_X, topY, CONTENT_W, 6.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...(accentRgb ? ([255, 255, 255] as [number, number, number]) : INK_BLACK));
  doc.text(title, PAGE_W / 2, topY + 4.5, { align: 'center' });

  if (copyLabel) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...(accentRgb ? ([240, 240, 240] as [number, number, number]) : INK_DARK));
    doc.text(copyLabel, PAGE_W - MARGIN_X - 2, topY + 4.3, { align: 'right' });
  }

  // Supplier (Left) + Meta KV (Right) box
  const boxY = topY + 6.5;
  const leftW = 120;
  const rightW = CONTENT_W - leftW;

  // Measure supplier lines
  const supAddr = [tenant.address, tenant.city, tenant.state, tenant.pin_code]
    .filter(Boolean)
    .join(', ');
  const regs = settings?.registrations;
  const extraRegParts = [
    regs?.fssai_no ? `FSSAI: ${regs.fssai_no}` : '',
    regs?.udyam_no ? `Udyam: ${regs.udyam_no}` : '',
    regs?.cin_no ? `CIN: ${regs.cin_no}` : '',
    regs?.trade_license_no ? `Trade Lic: ${regs.trade_license_no}` : '',
    regs?.drug_license_no ? `Drug Lic: ${regs.drug_license_no}` : '',
    regs?.iec_code ? `IEC: ${regs.iec_code}` : '',
    regs?.website ? `Web: ${regs.website}` : '',
  ].filter(Boolean);
  const extraRegLine = extraRegParts.join('  |  ');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  const addrLines = supAddr ? (doc.splitTextToSize(supAddr, leftW - 5) as string[]).slice(0, 2) : [];
  const regLines = extraRegLine ? (doc.splitTextToSize(extraRegLine, leftW - 5) as string[]).slice(0, 2) : [];
  const leftContentH = 7.5 + addrLines.length * 3.1 + 6.8 + regLines.length * 3;
  const rightContentH = 3.2 + metaRows.length * 3.9 + 1.5;
  const boxH = Math.max(leftContentH, rightContentH, 18.5);

  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.28);
  doc.rect(MARGIN_X, boxY, CONTENT_W, boxH);
  doc.line(MARGIN_X + leftW, boxY, MARGIN_X + leftW, boxY + boxH);

  // Left: Supplier identity (+ optional Logo & Tagline)
  const logoOffset = hasLogo ? 15 : 0;
  if (hasLogo) {
    try {
      doc.addImage(logoUrl, getDataUrlFormat(logoUrl), MARGIN_X + 2.2, boxY + 2.2, 12, 12);
    } catch {
      // ignore invalid image
    }
  }
  const textX = MARGIN_X + 2.5 + logoOffset;
  const textMaxW = leftW - 5 - logoOffset;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...INK_BLACK);
  doc.text(tenant.name.toUpperCase(), textX, boxY + 5, { maxWidth: textMaxW });

  let ly = boxY + 8.6;
  if (branding?.tagline?.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...(accentRgb ?? INK_MUTED));
    doc.text(branding.tagline.trim(), textX, boxY + 7.9, { maxWidth: textMaxW });
    ly = boxY + 10.9;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...INK_DARK);
  if (addrLines.length) {
    doc.text(addrLines, textX, ly);
    ly += addrLines.length * 3.1;
  }
  const gstStatusText = tenant.gst_registered
    ? tenant.gstin
      ? `GSTIN: ${tenant.gstin}`
      : 'GST Registered (GSTIN Pending)'
    : 'GST: Unregistered';
  const supTaxLine = [
    gstStatusText,
    tenant.pan ? `PAN: ${tenant.pan}` : '',
    tenant.state ? `State: ${tenant.state} (${tenant.state_code})` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.text(supTaxLine, textX, Math.max(ly + 0.5, boxY + 12.6), { maxWidth: textMaxW });

  const supContact = [
    tenant.mobile ? `Ph: ${tenant.mobile}` : '',
    tenant.email ? `Email: ${tenant.email}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  let nextY = Math.max(ly + 3.6, boxY + 15.8);
  if (supContact) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.text(supContact, textX, nextY, { maxWidth: textMaxW });
    nextY += 3.1;
  }
  if (regLines.length) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...INK_MUTED);
    doc.text(regLines, textX, nextY, { maxWidth: textMaxW });
  }

  // Right: Key-Value document metadata
  const rx = MARGIN_X + leftW + 2.5;
  metaRows.forEach(([label, value], idx) => {
    const ry = boxY + 4.4 + idx * 3.9;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...INK_MUTED);
    doc.text(label, rx, ry);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(...INK_BLACK);
    doc.text(value, MARGIN_X + CONTENT_W - 2.5, ry, { align: 'right', maxWidth: rightW - 24 });
  });

  return boxY + boxH;
}

/**
 * Draws a crisp B&W 2-column or 3-column BILL TO / SHIP TO / DETAILS accounting box.
 */
function drawBillShipBox(
  doc: jsPDF,
  params: {
    startY: number;
    customer: SupplierCustomer;
    site?: CustomerSite;
    placeOfSupply?: string;
    detailsLines?: string[];
  }
): number {
  const { startY, customer, site, placeOfSupply, detailsLines = [] } = params;
  const hasDetails = detailsLines.length > 0;
  const colW1 = hasDetails ? 70 : CONTENT_W / 2;
  const colW2 = hasDetails ? 70 : CONTENT_W / 2;
  const colW3 = hasDetails ? CONTENT_W - colW1 - colW2 : 0;

  const billAddr = [customer.billing_address, customer.city, customer.state, customer.pin_code]
    .filter(Boolean)
    .join(', ');
  const shipAddr = site
    ? [site.address, site.city, site.state, site.pin_code].filter(Boolean).join(', ')
    : billAddr;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  const billAddrLines = billAddr ? (doc.splitTextToSize(billAddr, colW1 - 5) as string[]).slice(0, 2) : [];
  const shipAddrLines = shipAddr ? (doc.splitTextToSize(shipAddr, colW2 - 5) as string[]).slice(0, 2) : [];

  // Pre-wrap details lines so long reasons never overlap subsequent lines
  const wrappedDetailBlocks = hasDetails
    ? detailsLines.map((line) => doc.splitTextToSize(line, colW3 - 5) as string[])
    : [];
  const totalDetailLines = wrappedDetailBlocks.reduce((sum, blk) => sum + Math.max(blk.length, 1), 0);
  const detailsHeight = hasDetails ? 8 + totalDetailLines * 2.9 + Math.max(0, wrappedDetailBlocks.length - 1) * 1.1 : 0;

  const maxLines = Math.max(billAddrLines.length, shipAddrLines.length, 1);
  const bodyH = Math.max(15 + maxLines * 2.9, detailsHeight + 2.5, 21);

  // Header bar for BILL TO / SHIP TO / DETAILS
  doc.setFillColor(...FOOT_BG);
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.24);
  doc.rect(MARGIN_X, startY, CONTENT_W, 4.4, 'FD');
  doc.rect(MARGIN_X, startY + 4.4, CONTENT_W, bodyH);

  // Column dividers
  doc.line(MARGIN_X + colW1, startY, MARGIN_X + colW1, startY + 4.4 + bodyH);
  if (hasDetails) {
    doc.line(MARGIN_X + colW1 + colW2, startY, MARGIN_X + colW1 + colW2, startY + 4.4 + bodyH);
  }

  // Labels
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...INK_BLACK);
  doc.text('BILL TO (CUSTOMER)', MARGIN_X + 2.5, startY + 3.1);
  doc.text('SHIP TO (DELIVERY SITE)', MARGIN_X + colW1 + 2.5, startY + 3.1);
  if (hasDetails) {
    doc.text('DOCUMENT DETAILS', MARGIN_X + colW1 + colW2 + 2.5, startY + 3.1);
  }

  // Column 1: BILL TO
  let bY = startY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...INK_BLACK);
  doc.text(customer.business_name, MARGIN_X + 2.5, bY, { maxWidth: colW1 - 5 });
  bY += 3.3;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(...INK_DARK);
  if (billAddrLines.length) {
    doc.text(billAddrLines, MARGIN_X + 2.5, bY);
    bY += billAddrLines.length * 2.9;
  }
  const billGst = `GSTIN: ${customer.gstin || 'N/A'}${customer.mobile ? `  |  Ph: ${customer.mobile}` : ''}`;
  doc.text(billGst, MARGIN_X + 2.5, bY + 0.5, { maxWidth: colW1 - 5 });
  if (placeOfSupply) {
    doc.text(`Place of Supply: ${placeOfSupply}`, MARGIN_X + 2.5, bY + 3.5, { maxWidth: colW1 - 5 });
  }

  // Column 2: SHIP TO
  const sX = MARGIN_X + colW1 + 2.5;
  let sY = startY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...INK_BLACK);
  const shipHeading = site
    ? `${site.site_name}${site.site_code ? ` (${site.site_code})` : ''}`
    : `${customer.business_name} (Same as Bill To)`;
  doc.text(shipHeading, sX, sY, { maxWidth: colW2 - 5 });
  sY += 3.3;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(...INK_DARK);
  if (shipAddrLines.length) {
    doc.text(shipAddrLines, sX, sY);
    sY += shipAddrLines.length * 2.9;
  }
  const shipContact = [
    site?.contact_person ? `Attn: ${site.contact_person}` : '',
    site?.mobile || customer.mobile ? `Ph: ${site?.mobile || customer.mobile}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (shipContact) {
    doc.text(shipContact, sX, sY + 0.5, { maxWidth: colW2 - 5 });
  }
  const shipGst = site?.gstin || customer.gstin;
  if (shipGst) {
    doc.text(`GSTIN: ${shipGst}`, sX, sY + 3.5, { maxWidth: colW2 - 5 });
  }

  // Column 3: Document Details (dynamically wrapped with proper vertical spacing)
  if (hasDetails) {
    const dX = MARGIN_X + colW1 + colW2 + 2.5;
    let dY = startY + 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...INK_DARK);
    wrappedDetailBlocks.forEach((lines, idx) => {
      const safeLines = lines.length > 0 ? lines : [''];
      const isLast = idx === wrappedDetailBlocks.length - 1;
      if (isLast && detailsLines[idx]?.startsWith('Total:')) {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...INK_BLACK);
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...INK_DARK);
      }
      doc.text(safeLines, dX, dY);
      dY += safeLines.length * 2.9 + 1.1;
    });
  }

  return startY + 4.4 + bodyH;
}

/**
 * Draws a crisp B&W digital Authorized Signatory stamp box in the supplier's name.
 */
function drawDigitalSignatoryBox(
  doc: jsPDF,
  params: {
    x: number;
    y: number;
    w: number;
    tenant: Tenant;
    settings?: BusinessSettings;
    docDate: string;
  }
) {
  const { x, y, w, tenant, settings, docDate } = params;
  const h = 21;

  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.24);
  doc.rect(x, y, w, h);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...INK_BLACK);
  doc.text(`For ${tenant.name}`, x + w / 2, y + 3.6, { align: 'center', maxWidth: w - 4 });

  // Render uploaded signature image (from active plan document_branding or tenant) if valid data URL
  const branding = getEffectiveBranding(tenant.id, settings);
  const sigUrl = branding?.signature_url || (branding ? tenant.signature_url : undefined);
  let imageDrawn = false;
  if (sigUrl && sigUrl.startsWith('data:image/')) {
    try {
      doc.addImage(sigUrl, getDataUrlFormat(sigUrl), x + w / 2 - 15, y + 4.8, 30, 8.2);
      imageDrawn = true;
    } catch {
      imageDrawn = false;
    }
  }

  if (!imageDrawn) {
    const signer = (tenant.owner_name || tenant.name).trim();
    doc.setFont('times', 'bolditalic');
    doc.setFontSize(10.5);
    doc.setTextColor(...INK_BLACK);
    doc.text(signer, x + w / 2, y + 10.6, { align: 'center', maxWidth: w - 6 });
  }

  // Hairline signature rule
  doc.setDrawColor(...BORDER_LIGHT);
  doc.setLineWidth(0.2);
  doc.line(x + 4, y + 13.5, x + w - 4, y + 13.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  doc.setTextColor(...INK_MUTED);
  doc.text(`Digitally signed by ${tenant.name}`, x + w / 2, y + 16.1, {
    align: 'center',
    maxWidth: w - 4,
  });
  doc.text(`Date: ${formatDateIN(docDate)}`, x + w / 2, y + 18.2, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(...INK_BLACK);
  doc.text('Authorized Signatory', x + w / 2, y + 20.3, { align: 'center' });
}

/**
 * Generate accounting-standard, B&W print-friendly A4 GST Tax Invoice / Bill of Supply PDF.
 * Automatically titles as "TAX INVOICE" when supplier is GST-registered and
 * at least one delivered/billed item has GST > 0; otherwise "BILL OF SUPPLY".
 */
export function downloadInvoicePDF(params: {
  invoice: Invoice;
  tenant: Tenant;
  customer: SupplierCustomer;
  site?: CustomerSite;
  settings?: BusinessSettings;
}) {
  const { invoice, tenant, customer, site, settings } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const totalTax = invoice.cgst_amount + invoice.sgst_amount + invoice.igst_amount;
  const isTaxInvoice =
    resolveInvoiceType({
      gstRegistered: tenant.gst_registered,
      items: invoice.items,
      totalTaxAmount: totalTax,
    }) === 'tax_invoice';

  const docTitle = isTaxInvoice ? 'TAX INVOICE' : 'BILL OF SUPPLY';

  const headerBottom = drawAccountingHeader(doc, {
    tenant,
    settings,
    title: docTitle,
    copyLabel: 'ORIGINAL FOR RECIPIENT',
    metaRows: [
      ['Invoice No.:', invoice.invoice_number],
      ['Invoice Date:', formatDateIN(invoice.invoice_date)],
      ['Due Date:', formatDateIN(invoice.due_date)],
      ['Billing Mode:', invoice.billing_mode === 'monthly_consolidated' ? 'Monthly Consol.' : 'Daily'],
    ],
  });

  const challanRefs = Array.from(
    new Set(invoice.items.map((it) => it.challan_ref).filter(Boolean))
  );
  const supplyLabel = isTaxInvoice
    ? invoice.is_inter_state
      ? 'Inter-State (IGST)'
      : 'Intra-State (CGST+SGST)'
    : 'Exempt / Non-GST';

  const boxBottom = drawBillShipBox(doc, {
    startY: headerBottom,
    customer,
    site,
    placeOfSupply: `${invoice.place_of_supply_state} (${invoice.place_of_supply_code})`,
    detailsLines: [
      `Supply: ${supplyLabel}`,
      `Status: ${invoice.status.toUpperCase()}`,
      `Line Items: ${invoice.items.length}`,
      `Challan: ${
        challanRefs.length
          ? challanRefs.slice(0, 2).join(', ') + (challanRefs.length > 2 ? ` +${challanRefs.length - 2}` : '')
          : '—'
      }`,
    ],
  });

  const totalQty = invoice.items.reduce((s, it) => s + it.quantity, 0);
  const head = isTaxInvoice
    ? [['#', 'Description of Goods', 'HSN', 'Qty', 'Unit', 'Rate', 'Disc', 'Taxable', 'GST%', 'Amount']]
    : [['#', 'Description of Goods', 'HSN', 'Qty', 'Unit', 'Rate', 'Disc', 'Amount']];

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
    startY: boxBottom + 2,
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 14 },
    head,
    body,
    foot,
    theme: 'grid',
    styles: {
      fontSize: 7,
      cellPadding: { top: 1.2, right: 1.5, bottom: 1.2, left: 1.5 },
      textColor: INK_DARK,
      lineColor: BORDER_LIGHT,
      lineWidth: 0.18,
      valign: 'middle',
    },
    headStyles: {
      fillColor: HEAD_BG,
      textColor: INK_BLACK,
      fontStyle: 'bold',
      fontSize: 6.9,
      lineColor: BORDER_DARK,
      lineWidth: 0.24,
      cellPadding: { top: 1.5, right: 1.5, bottom: 1.5, left: 1.5 },
    },
    footStyles: {
      fillColor: FOOT_BG,
      textColor: INK_BLACK,
      fontStyle: 'bold',
      fontSize: 7,
      lineColor: BORDER_DARK,
      lineWidth: 0.24,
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

  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3;
  const summaryW = 68;
  const leftW = CONTENT_W - summaryW - 3;
  const summaryX = PAGE_W - MARGIN_X - summaryW;

  if (y + 42 > 285) {
    doc.addPage();
    y = 12;
  }

  // Left block: Amount in words + Bank Details + Remarks
  let ly = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.3);
  doc.setTextColor(...INK_MUTED);
  doc.text('AMOUNT IN WORDS (INR)', MARGIN_X, ly + 2.8);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  doc.setTextColor(...INK_BLACK);
  const wordsLines = doc.splitTextToSize(amountToWordsINR(invoice.grand_total), leftW) as string[];
  doc.text(wordsLines, MARGIN_X, ly + 6.1);
  ly += 6.1 + wordsLines.length * 3 + 1.5;

  if (settings?.bank_name) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.3);
    doc.setTextColor(...INK_BLACK);
    doc.text('BANK DETAILS:', MARGIN_X, ly + 2.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...INK_DARK);
    doc.text(
      `${settings.bank_name}  |  A/c: ${settings.bank_account_no}  |  IFSC: ${settings.bank_ifsc}`,
      MARGIN_X,
      ly + 5.6,
      { maxWidth: leftW }
    );
    ly += 8;
  }

  if (invoice.remarks) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.4);
    doc.setTextColor(...INK_MUTED);
    doc.text(`Remarks: ${invoice.remarks}`, MARGIN_X, ly + 2.2, { maxWidth: leftW });
    ly += 4.5;
  }

  // Right block: B&W accounting totals box
  const rows: Array<[string, string, boolean?]> = [
    ['Subtotal', formatINR(invoice.subtotal_amount, false)],
  ];
  if (invoice.discount_amount > 0) {
    rows.push(['Discount', `-${formatINR(invoice.discount_amount, false)}`]);
  }
  if (isTaxInvoice) {
    rows.push(['Taxable Value', formatINR(invoice.taxable_amount, false)]);
    if (invoice.is_inter_state) {
      rows.push(['IGST', formatINR(invoice.igst_amount, false)]);
    } else {
      rows.push(['CGST', formatINR(invoice.cgst_amount, false)]);
      rows.push(['SGST', formatINR(invoice.sgst_amount, false)]);
    }
    rows.push(['Total GST Tax', formatINR(totalTax, false)]);
  }
  if (invoice.round_off !== 0) {
    rows.push(['Round Off', formatINR(invoice.round_off, false)]);
  }
  rows.push(['GRAND TOTAL (INR)', formatINR(invoice.grand_total, false), true]);
  if (invoice.paid_amount > 0) {
    rows.push(['Paid Amount', formatINR(invoice.paid_amount, false)]);
    rows.push(['Balance Due', formatINR(invoice.outstanding_amount, false)]);
  }

  const rowH = 4;
  const boxH = rows.length * rowH + 1.8;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.24);
  doc.rect(summaryX, y, summaryW, boxH);

  rows.forEach(([label, val, isTotal], idx) => {
    const ry = y + 3.6 + idx * rowH;
    if (isTotal) {
      doc.setFillColor(...HEAD_BG);
      doc.rect(summaryX, ry - 2.9, summaryW, rowH + 0.5, 'F');
      doc.setDrawColor(...BORDER_DARK);
      doc.line(summaryX, ry - 2.9, summaryX + summaryW, ry - 2.9);
      doc.line(summaryX, ry + 1.6, summaryX + summaryW, ry + 1.6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.4);
      doc.setTextColor(...INK_BLACK);
    } else {
      doc.setFont('helvetica', idx === rows.length - 1 ? 'bold' : 'normal');
      doc.setFontSize(6.9);
      doc.setTextColor(...INK_DARK);
    }
    doc.text(label, summaryX + 2.2, ry);
    doc.text(val, summaryX + summaryW - 2.2, ry, { align: 'right' });
  });

  // Full-width Accounting-Standard HSN/SAC Tax Summary Table (Tax Invoice only)
  let afterTotalsY = Math.max(ly, y + boxH) + 3;
  if (isTaxInvoice) {
    const hsnMap = new Map<
      string,
      { hsn: string; rate: number; taxable: number; cgst: number; sgst: number; igst: number }
    >();
    for (const it of invoice.items) {
      const hsn = (it.hsn_sac_code ?? '').trim() || '—';
      const rate = Number(it.gst_rate_pct) || 0;
      const key = `${hsn}__${rate}`;
      const cur = hsnMap.get(key) ?? { hsn, rate, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
      cur.taxable += it.taxable_amount;
      cur.cgst += it.cgst_amount;
      cur.sgst += it.sgst_amount;
      cur.igst += it.igst_amount;
      hsnMap.set(key, cur);
    }

    const hsnRows = Array.from(hsnMap.values()).sort((a, b) =>
      a.hsn === b.hsn ? a.rate - b.rate : a.hsn.localeCompare(b.hsn)
    );

    if (hsnRows.length > 0) {
      if (afterTotalsY + 22 > 282) {
        doc.addPage();
        afterTotalsY = 12;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(...INK_BLACK);
      doc.text('TAX SUMMARY (HSN/SAC WISE)', MARGIN_X, afterTotalsY + 2.6);

      const totTaxable = hsnRows.reduce((s, r) => s + r.taxable, 0);
      const totCgst = hsnRows.reduce((s, r) => s + r.cgst, 0);
      const totSgst = hsnRows.reduce((s, r) => s + r.sgst, 0);
      const totIgst = hsnRows.reduce((s, r) => s + r.igst, 0);
      const totTax = totCgst + totSgst + totIgst;

      const taxHead = invoice.is_inter_state
        ? [['HSN / SAC', 'Taxable Value', 'IGST Rate', 'IGST Amount', 'Total Tax Amount']]
        : [['HSN / SAC', 'Taxable Value', 'CGST Rate', 'CGST Amount', 'SGST Rate', 'SGST Amount', 'Total Tax Amount']];

      const taxBody = hsnRows.map((r) => {
        const lineTax = r.cgst + r.sgst + r.igst;
        if (invoice.is_inter_state) {
          return [
            r.hsn,
            formatINR(r.taxable, false),
            `${r.rate}%`,
            formatINR(r.igst, false),
            formatINR(lineTax, false),
          ];
        }
        const halfRate = r.rate / 2;
        return [
          r.hsn,
          formatINR(r.taxable, false),
          `${halfRate}%`,
          formatINR(r.cgst, false),
          `${halfRate}%`,
          formatINR(r.sgst, false),
          formatINR(lineTax, false),
        ];
      });

      const taxFoot = invoice.is_inter_state
        ? [['TOTAL', formatINR(totTaxable, false), '', formatINR(totIgst, false), formatINR(totTax, false)]]
        : [['TOTAL', formatINR(totTaxable, false), '', formatINR(totCgst, false), '', formatINR(totSgst, false), formatINR(totTax, false)]];

      autoTable(doc, {
        startY: afterTotalsY + 3.8,
        margin: { left: MARGIN_X, right: MARGIN_X, bottom: 14 },
        head: taxHead,
        body: taxBody,
        foot: taxFoot,
        theme: 'grid',
        styles: {
          fontSize: 6.5,
          cellPadding: { top: 1, right: 1.5, bottom: 1, left: 1.5 },
          textColor: INK_DARK,
          lineColor: BORDER_LIGHT,
          lineWidth: 0.16,
          valign: 'middle',
        },
        headStyles: {
          fillColor: HEAD_BG,
          textColor: INK_BLACK,
          fontStyle: 'bold',
          fontSize: 6.4,
          lineColor: BORDER_DARK,
          lineWidth: 0.22,
        },
        footStyles: {
          fillColor: FOOT_BG,
          textColor: INK_BLACK,
          fontStyle: 'bold',
          fontSize: 6.5,
          lineColor: BORDER_DARK,
          lineWidth: 0.22,
        },
        columnStyles: invoice.is_inter_state
          ? {
              0: { halign: 'center', cellWidth: 32 },
              1: { halign: 'right' },
              2: { halign: 'center', cellWidth: 26 },
              3: { halign: 'right', cellWidth: 36 },
              4: { halign: 'right', cellWidth: 36, fontStyle: 'bold' },
            }
          : {
              0: { halign: 'center', cellWidth: 24 },
              1: { halign: 'right' },
              2: { halign: 'center', cellWidth: 18 },
              3: { halign: 'right', cellWidth: 26 },
              4: { halign: 'center', cellWidth: 18 },
              5: { halign: 'right', cellWidth: 26 },
              6: { halign: 'right', cellWidth: 28, fontStyle: 'bold' },
            },
      });

      afterTotalsY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 2.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.setTextColor(...INK_DARK);
      doc.text(`Tax Amount (in words): ${amountToWordsINR(totTax)}`, MARGIN_X, afterTotalsY + 2, {
        maxWidth: CONTENT_W,
      });
      afterTotalsY += 5.5;
    }
  }

  // Declaration + Digital Authorized Signatory
  let sigY = afterTotalsY + 2;
  if (sigY + 23 > 286) {
    doc.addPage();
    sigY = 14;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(...INK_MUTED);
  doc.text(
    'Declaration: We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct. E. & O.E.',
    MARGIN_X,
    sigY + 14,
    { maxWidth: leftW }
  );

  drawDigitalSignatoryBox(doc, {
    x: PAGE_W - MARGIN_X - 60,
    y: sigY,
    w: 60,
    tenant,
    settings,
    docDate: invoice.invoice_date,
  });

  drawPageFooters(
    doc,
    `${docTitle}  •  ${invoice.invoice_number}`,
    getEffectiveBranding(tenant.id, settings)?.footer_note
  );
  doc.save(`${invoice.invoice_number}.pdf`);
}

/**
 * Generate accounting-standard, B&W print-friendly A4 Delivery Challan PDF
 * with BILL TO (Customer), SHIP TO (Customer Site), and Digital Authorized Signatory.
 */
export function downloadPurchaseOrderPDF(params: {
  po: PurchaseOrder;
  tenant: Tenant;
  vendor?: Vendor;
  settings?: BusinessSettings;
}) {
  const { po, tenant, vendor, settings } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  let y = drawAccountingHeader(doc, {
    tenant,
    settings,
    title: 'PURCHASE ORDER',
    copyLabel: 'VENDOR COPY',
    metaRows: [
      ['PO Number', po.po_number],
      ['PO Date', formatDateIN(po.po_date)],
      ['Expected Delivery', formatDateIN(po.expected_date)],
      ['Status', po.status.replace('_', ' ').toUpperCase()],
      ['Payment Terms', vendor?.payment_terms ?? 'As agreed'],
      ['Tax Type', po.is_inter_state ? 'Inter-State (IGST)' : 'Intra-State (CGST/SGST)'],
    ],
  });

  // Vendor (To) + Ship To (Warehouse) side-by-side box
  const halfW = CONTENT_W / 2;
  const boxH = 26;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN_X, y, CONTENT_W, boxH);
  doc.line(MARGIN_X + halfW, y, MARGIN_X + halfW, y + boxH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...INK_MUTED);
  doc.text('VENDOR (TO):', MARGIN_X + 2.5, y + 4.5);
  doc.text('DELIVER / BILL TO:', MARGIN_X + halfW + 2.5, y + 4.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...INK_BLACK);
  doc.text(vendor?.business_name ?? 'Vendor', MARGIN_X + 2.5, y + 9);
  doc.text(tenant.name, MARGIN_X + halfW + 2.5, y + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...INK_DARK);
  const vendorAddr = [
    vendor?.address,
    [vendor?.city, vendor?.state, vendor?.pin_code].filter(Boolean).join(', '),
  ].filter(Boolean).join(' | ');
  doc.text(doc.splitTextToSize(vendorAddr || '—', halfW - 5), MARGIN_X + 2.5, y + 13);
  doc.text(`Contact: ${vendor?.contact_person || '—'}  |  ${vendor?.mobile || '—'}`, MARGIN_X + 2.5, y + 20);
  doc.text(`GSTIN: ${vendor?.gstin || 'Unregistered'}  |  State: ${vendor?.state_code || '—'}`, MARGIN_X + 2.5, y + 24);

  const shipAddr = [
    tenant.address,
    [tenant.city, tenant.state, tenant.pin_code].filter(Boolean).join(', '),
  ].filter(Boolean).join(' | ');
  doc.text(doc.splitTextToSize(shipAddr || '—', halfW - 5), MARGIN_X + halfW + 2.5, y + 13);
  doc.text(`Phone: ${tenant.mobile || '—'}  |  Email: ${tenant.email || '—'}`, MARGIN_X + halfW + 2.5, y + 20);
  doc.text(`GSTIN: ${tenant.gstin || 'Unregistered'}  |  State: ${tenant.state_code || '—'}`, MARGIN_X + halfW + 2.5, y + 24);

  y += boxH + 4;

  // ASCII-safe currency formatter (jsPDF helvetica does not support Unicode ₹ glyph)
  const fmtMoney = (n: number) =>
    `Rs. ${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtNum = (n: number) =>
    Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Items Table
  const body = po.items.map((it, idx) => {
    const gstAmt = it.cgst_amount + it.sgst_amount + it.igst_amount;
    return [
      String(idx + 1),
      it.product_name,
      it.hsn_sac_code || '—',
      formatQty(it.ordered_qty),
      it.unit_code,
      fmtNum(it.unit_rate),
      fmtNum(it.taxable_amount),
      `${it.gst_rate_pct}%`,
      fmtNum(gstAmt),
      fmtNum(it.line_total),
    ];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN_X, right: MARGIN_X },
    head: [['#', 'Item Description', 'HSN', 'Qty', 'Unit', 'Rate (Rs.)', 'Taxable', 'GST %', 'GST Amt', 'Total (Rs.)']],
    body,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.2,
      textColor: INK_BLACK,
      lineColor: BORDER_LIGHT,
      lineWidth: 0.2,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: HEAD_BG,
      textColor: INK_BLACK,
      fontStyle: 'bold',
      lineColor: BORDER_DARK,
      lineWidth: 0.25,
    },
    alternateRowStyles: { fillColor: ALT_ROW_BG },
    columnStyles: {
      0: { halign: 'center', cellWidth: 7 },
      1: { cellWidth: 52 },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'right', cellWidth: 15 },
      4: { halign: 'center', cellWidth: 12 },
      5: { halign: 'right', cellWidth: 18 },
      6: { halign: 'right', cellWidth: 19 },
      7: { halign: 'right', cellWidth: 13 },
      8: { halign: 'right', cellWidth: 18 },
      9: { halign: 'right', fontStyle: 'bold', cellWidth: 22 },
    },
  });

  const finalY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30) + 4;

  // Tax Summary & Grand Total (Right) + Amount in Words (Left)
  const summaryW = 74;
  const wordsW = CONTENT_W - summaryW;
  const sumH = po.is_inter_state ? 24 : 28;

  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.25);
  doc.rect(MARGIN_X, finalY, CONTENT_W, sumH);
  doc.line(MARGIN_X + wordsW, finalY, MARGIN_X + wordsW, finalY + sumH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...INK_MUTED);
  doc.text('AMOUNT IN WORDS (INR):', MARGIN_X + 2.5, finalY + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...INK_BLACK);
  doc.text(doc.splitTextToSize(amountToWordsINR(po.grand_total), wordsW - 5), MARGIN_X + 2.5, finalY + 9.5);

  if (po.remarks) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...INK_MUTED);
    doc.text('REMARKS / INSTRUCTIONS:', MARGIN_X + 2.5, finalY + 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...INK_DARK);
    doc.text(doc.splitTextToSize(po.remarks, wordsW - 5), MARGIN_X + 2.5, finalY + 21.5);
  } else if (!vendor?.gstin && po.tax_amount === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.6);
    doc.setTextColor(...INK_MUTED);
    doc.text('Note: Vendor is unregistered under GST; tax is not charged on this PO.', MARGIN_X + 2.5, finalY + 23);
  }

  let sy = finalY + 5.5;
  const sxLabel = MARGIN_X + wordsW + 2.5;
  const sxVal = PAGE_W - MARGIN_X - 2.5;
  const drawSumRow = (lbl: string, val: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 8.5 : 7.3);
    doc.setTextColor(...(bold ? INK_BLACK : INK_DARK));
    doc.text(lbl, sxLabel, sy);
    doc.text(val, sxVal, sy, { align: 'right' });
    sy += bold ? 5 : 4.6;
  };
  drawSumRow('Taxable Subtotal', fmtMoney(po.subtotal_amount));
  if (po.is_inter_state) {
    drawSumRow('IGST', fmtMoney(po.igst_amount));
  } else {
    drawSumRow('CGST', fmtMoney(po.cgst_amount));
    drawSumRow('SGST', fmtMoney(po.sgst_amount));
  }
  doc.setFillColor(...FOOT_BG);
  doc.rect(MARGIN_X + wordsW, finalY + sumH - 7.5, summaryW, 7.5, 'F');
  doc.setDrawColor(...BORDER_DARK);
  doc.line(MARGIN_X + wordsW, finalY + sumH - 7.5, PAGE_W - MARGIN_X, finalY + sumH - 7.5);
  sy = finalY + sumH - 2.5;
  drawSumRow('GRAND TOTAL', fmtMoney(po.grand_total), true);

  // Authorized Signatory Box
  const sigY = finalY + sumH + 5;
  doc.setDrawColor(...BORDER_LIGHT);
  doc.rect(MARGIN_X, sigY, CONTENT_W, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...INK_MUTED);
  doc.text('TERMS & CONDITIONS:', MARGIN_X + 2.5, sigY + 4.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(...INK_DARK);
  doc.text('1. Supply strictly as per ordered quantity, quality, and specifications.', MARGIN_X + 2.5, sigY + 8.5);
  doc.text('2. Mention this PO Number on your delivery challan and GST tax invoice.', MARGIN_X + 2.5, sigY + 12);
  doc.text('3. Goods are subject to quality inspection upon receipt (GRN).', MARGIN_X + 2.5, sigY + 15.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...INK_BLACK);
  doc.text(`For ${tenant.name}`, PAGE_W - MARGIN_X - 3, sigY + 5, { align: 'right' });
  const poBranding = getEffectiveBranding(tenant.id, settings);
  const poSigUrl = poBranding?.signature_url || (poBranding ? tenant.signature_url : undefined);
  if (poSigUrl && poSigUrl.startsWith('data:image/')) {
    try {
      doc.addImage(poSigUrl, getDataUrlFormat(poSigUrl), PAGE_W - MARGIN_X - 33, sigY + 6.5, 30, 8);
    } catch {
      // ignore invalid image
    }
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...INK_MUTED);
  doc.text('Authorized Signatory', PAGE_W - MARGIN_X - 3, sigY + 17.5, { align: 'right' });

  drawPageFooters(
    doc,
    `Purchase Order ${po.po_number}  |  Please acknowledge receipt`,
    getEffectiveBranding(tenant.id, settings)?.footer_note
  );
  doc.save(`${po.po_number.replace(/[^a-zA-Z0-9-_]/g, '_')}.pdf`);
}

export function downloadChallanPDF(params: {
  delivery: Delivery;
  tenant: Tenant;
  customer: SupplierCustomer;
  site?: CustomerSite;
  order?: Order;
  settings?: BusinessSettings;
  showRates: boolean;
}) {
  const { delivery, tenant, customer, site, order, settings, showRates } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const headerBottom = drawAccountingHeader(doc, {
    tenant,
    settings,
    title: 'DELIVERY CHALLAN',
    copyLabel: 'ORIGINAL FOR RECIPIENT',
    metaRows: [
      ['Challan No.:', delivery.challan_number ?? 'DC-DRAFT'],
      ['Challan Date:', formatDateIN(delivery.delivery_date)],
      ['Order Ref.:', delivery.order_number],
      ['Order Date:', order ? formatDateIN(order.order_date) : '—'],
    ],
  });

  const boxBottom = drawBillShipBox(doc, {
    startY: headerBottom,
    customer,
    site,
    detailsLines: [
      `Items Count: ${delivery.items.length}`,
      `Receiver: ${delivery.receiver_name || '—'}`,
      `Rates Shown: ${showRates ? 'Yes' : 'No'}`,
      `Status: ${delivery.billing_status.toUpperCase()}`,
    ],
  });

  const orderQtyByItemId = new Map<string, number>();
  const orderQtyByProductId = new Map<string, number>();
  if (order) {
    for (const oi of order.items) {
      orderQtyByItemId.set(oi.id, oi.ordered_qty);
      orderQtyByProductId.set(
        oi.product_id,
        (orderQtyByProductId.get(oi.product_id) ?? 0) + oi.ordered_qty
      );
    }
  }

  let totalOrderQty = 0;
  let totalDeliveredQty = 0;
  let totalAmount = 0;

  const body = delivery.items.map((it, idx) => {
    const ordQty =
      orderQtyByItemId.get(it.order_item_id) ??
      orderQtyByProductId.get(it.product_id) ??
      it.delivered_qty;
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
    ? [['#', 'Description of Goods', 'Unit', 'Ord. Qty', 'Del. Qty', 'Rate (INR)', 'Amount (INR)']]
    : [['#', 'Description of Goods', 'Unit', 'Ord. Qty', 'Del. Qty']];

  const foot = showRates
    ? [['', `TOTAL (${delivery.items.length} items)`, '', formatQty(totalOrderQty), formatQty(totalDeliveredQty), '', formatINR(totalAmount, false)]]
    : [['', `TOTAL (${delivery.items.length} items)`, '', formatQty(totalOrderQty), formatQty(totalDeliveredQty)]];

  autoTable(doc, {
    startY: boxBottom + 2,
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 16 },
    head,
    body,
    foot,
    theme: 'grid',
    styles: {
      fontSize: 7.1,
      cellPadding: { top: 1.25, right: 1.7, bottom: 1.25, left: 1.7 },
      textColor: INK_DARK,
      lineColor: BORDER_LIGHT,
      lineWidth: 0.18,
      valign: 'middle',
    },
    headStyles: {
      fillColor: HEAD_BG,
      textColor: INK_BLACK,
      fontStyle: 'bold',
      fontSize: 7,
      lineColor: BORDER_DARK,
      lineWidth: 0.24,
      cellPadding: { top: 1.5, right: 1.7, bottom: 1.5, left: 1.7 },
    },
    footStyles: {
      fillColor: FOOT_BG,
      textColor: INK_BLACK,
      fontStyle: 'bold',
      fontSize: 7.1,
      lineColor: BORDER_DARK,
      lineWidth: 0.24,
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
  let sigY = lastY + (delivery.remarks ? 6 : 5);
  if (sigY + 23 > 286) {
    doc.addPage();
    sigY = 14;
  }

  if (delivery.remarks) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.6);
    doc.setTextColor(...INK_MUTED);
    doc.text(`Remarks: ${delivery.remarks}`, MARGIN_X, lastY + 3.5, { maxWidth: CONTENT_W });
  }

  // Left: Receiver's Signature Box
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.24);
  doc.rect(MARGIN_X, sigY, 60, 21);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...INK_BLACK);
  doc.text('Receiver Acknowledgement', MARGIN_X + 30, sigY + 3.6, { align: 'center' });
  doc.setDrawColor(...BORDER_LIGHT);
  doc.setLineWidth(0.2);
  doc.line(MARGIN_X + 4, sigY + 13.5, MARGIN_X + 56, sigY + 13.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.7);
  doc.setTextColor(...INK_MUTED);
  doc.text(
    delivery.receiver_name ? `Received by: ${delivery.receiver_name}` : 'Received goods in good condition',
    MARGIN_X + 30,
    sigY + 16.5,
    { align: 'center', maxWidth: 54 }
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(...INK_BLACK);
  doc.text('Receiver Signature', MARGIN_X + 30, sigY + 20.1, { align: 'center' });

  // Right: Digital Authorized Signatory (Supplier)
  drawDigitalSignatoryBox(doc, {
    x: PAGE_W - MARGIN_X - 60,
    y: sigY,
    w: 60,
    tenant,
    settings,
    docDate: delivery.delivery_date,
  });

  drawPageFooters(
    doc,
    `Delivery Challan  •  ${delivery.challan_number ?? delivery.id}  •  ${showRates ? 'With Rates' : 'Without Rates'}`,
    getEffectiveBranding(tenant.id, settings)?.footer_note
  );
  doc.save(`${delivery.challan_number ?? delivery.id}.pdf`);
}

/**
 * Generate accounting-standard, B&W print-friendly Payment Receipt PDF
 */
export function downloadPaymentReceiptPDF(params: {
  payment: Payment;
  tenant: Tenant;
  customer: SupplierCustomer;
  settings?: BusinessSettings;
}) {
  const { payment, tenant, customer, settings } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const headerBottom = drawAccountingHeader(doc, {
    tenant,
    settings,
    title: 'PAYMENT RECEIPT',
    metaRows: [
      ['Receipt No.:', payment.receipt_number],
      ['Receipt Date:', formatDateIN(payment.payment_date)],
      ['Payment Mode:', payment.payment_mode.toUpperCase()],
      ['Reference:', payment.reference_number ?? '—'],
    ],
  });

  const boxY = headerBottom + 2;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.24);
  doc.rect(MARGIN_X, boxY, CONTENT_W, 24);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.4);
  doc.setTextColor(...INK_MUTED);
  doc.text('RECEIVED WITH THANKS FROM', MARGIN_X + 3, boxY + 4.5);
  doc.setFontSize(9.5);
  doc.setTextColor(...INK_BLACK);
  doc.text(`${customer.business_name} (${customer.customer_code})`, MARGIN_X + 3, boxY + 9.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...INK_DARK);
  doc.text(`Amount in Words: ${amountToWordsINR(payment.amount)}`, MARGIN_X + 3, boxY + 15.2, {
    maxWidth: CONTENT_W - 60,
  });
  if (payment.remarks) {
    doc.text(`Remarks: ${payment.remarks}`, MARGIN_X + 3, boxY + 20, {
      maxWidth: CONTENT_W - 60,
    });
  }

  doc.setFillColor(...HEAD_BG);
  doc.setDrawColor(...BORDER_DARK);
  doc.rect(PAGE_W - MARGIN_X - 54, boxY + 4.5, 50, 14.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.3);
  doc.setTextColor(...INK_MUTED);
  doc.text('AMOUNT RECEIVED (INR)', PAGE_W - MARGIN_X - 29, boxY + 9.4, { align: 'center' });
  doc.setFontSize(11);
  doc.setTextColor(...INK_BLACK);
  doc.text(formatINR(payment.amount, false), PAGE_W - MARGIN_X - 29, boxY + 15.4, {
    align: 'center',
  });

  drawDigitalSignatoryBox(doc, {
    x: PAGE_W - MARGIN_X - 60,
    y: boxY + 30,
    w: 60,
    tenant,
    settings,
    docDate: payment.payment_date,
  });

  drawPageFooters(
    doc,
    `Payment Receipt  •  ${payment.receipt_number}`,
    getEffectiveBranding(tenant.id, settings)?.footer_note
  );
  doc.save(`${payment.receipt_number}.pdf`);
}

export interface CreditDebitNoteLineItem {
  description: string;
  hsnSacCode?: string;
  unitCode?: string;
  quantity: number;
  rate: number;
  gstRatePct: number;
  taxableAmount?: number;
  taxAmount?: number;
  lineTotal?: number;
}

const ACCOUNTING_REASON_LABELS: Record<string, string> = {
  '01_sales_return': 'Sales Return / Returned Goods (Sec 34 - 01)',
  '02_post_sale_discount': 'Post-Sale Discount / Scheme Adjustment (Sec 34 - 02)',
  '03_deficiency_in_services': 'Deficiency in Services (Sec 34 - 03)',
  '04_invoice_correction': 'Invoice Correction / Rate Difference (Sec 34 - 04)',
  '05_change_in_pos': 'Change in Place of Supply / Tax Error (Sec 34 - 05)',
  '06_quality_defect': 'Quality Defect / Damaged Goods (Sec 34 - 06)',
  '07_short_quantity': 'Short Quantity / Non-Delivery (Sec 34 - 07)',
  damaged_goods: 'Damaged Goods',
  damaged_product: 'Damaged Product',
  missing_quantity: 'Short / Missing Quantity',
  missing_product: 'Missing Product',
  wrong_product: 'Wrong Product Supplied',
  short_quantity: 'Short Quantity / Non-Delivery',
  poor_quality: 'Poor Quality / Defect',
  product_return: 'Sales Return / Returned Goods',
  price_difference: 'Price / Rate Difference',
  pricing_issue: 'Pricing / Billing Discrepancy',
  discount_adjustment: 'Post-Sale Discount Adjustment',
  complaint_resolution: 'Complaint Resolution Adjustment',
  additional_charges: 'Additional Charges',
  rate_difference: 'Rate Difference',
  short_billing: 'Short Billing Adjustment',
  freight_adjustment: 'Freight / Transport Adjustment',
  other: 'Other Accounting Adjustment',
};

function formatNoteReasonLabel(reason?: string, accountingReasonCode?: string): string {
  if (accountingReasonCode && ACCOUNTING_REASON_LABELS[accountingReasonCode]) {
    return ACCOUNTING_REASON_LABELS[accountingReasonCode];
  }
  if (reason && ACCOUNTING_REASON_LABELS[reason]) {
    return ACCOUNTING_REASON_LABELS[reason];
  }
  const raw = (accountingReasonCode || reason || 'adjustment').replace(/_/g, ' ').trim();
  return raw.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Generate accounting-standard, B&W print-friendly A4 Credit Note or Debit Note PDF
 */
export function downloadCreditDebitNotePDF(params: {
  type: 'credit_note' | 'debit_note';
  noteNumber: string;
  noteDate: string;
  reason: string;
  remarks?: string;
  issueNumber?: string;
  orderNumber?: string;
  originalInvoiceNumber?: string;
  originalInvoiceDate?: string;
  accountingReasonCode?: string;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  isInterState?: boolean;
  items?: CreditDebitNoteLineItem[];
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  tenant: Tenant;
  customer: SupplierCustomer;
  settings?: BusinessSettings;
}) {
  const {
    type,
    noteNumber,
    noteDate,
    reason,
    remarks,
    issueNumber,
    orderNumber,
    originalInvoiceNumber,
    originalInvoiceDate,
    accountingReasonCode,
    cgstAmount,
    sgstAmount,
    igstAmount,
    isInterState,
    items,
    subtotalAmount,
    taxAmount,
    totalAmount,
    tenant,
    customer,
    settings,
  } = params;
  const isCredit = type === 'credit_note';
  const title = isCredit ? 'CREDIT NOTE' : 'DEBIT NOTE';
  const displayReason = formatNoteReasonLabel(reason, accountingReasonCode);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const metaRows: [string, string][] = [
    ['Note No.:', noteNumber],
    ['Note Date:', formatDateIN(noteDate)],
    ['Voucher Type:', `${title} (Sec 34)`],
    ['Effect:', isCredit ? 'Credit to Party A/c' : 'Debit to Party A/c'],
  ];
  if (originalInvoiceNumber) {
    metaRows.push(['Orig. Invoice:', `${originalInvoiceNumber}${originalInvoiceDate ? ` (${formatDateIN(originalInvoiceDate)})` : ''}`]);
  }
  if (issueNumber) {
    metaRows.push(['Complaint Ref:', issueNumber]);
  }
  if (orderNumber) {
    metaRows.push(['Order Ref:', orderNumber]);
  }

  const headerBottom = drawAccountingHeader(doc, {
    tenant,
    settings,
    title,
    copyLabel: 'ORIGINAL FOR RECIPIENT',
    metaRows,
  });

  const resolvedCgst = isInterState ? 0 : (cgstAmount ?? Math.round((taxAmount / 2) * 100) / 100);
  const resolvedSgst = isInterState ? 0 : (sgstAmount ?? Math.round((taxAmount - resolvedCgst) * 100) / 100);
  const resolvedIgst = isInterState ? (igstAmount ?? taxAmount) : 0;

  const detailsLines = [
    `Reason: ${displayReason}`,
    taxAmount > 0
      ? isInterState
        ? `IGST: INR ${formatINR(resolvedIgst, false)}`
        : `CGST: INR ${formatINR(resolvedCgst, false)} | SGST: INR ${formatINR(resolvedSgst, false)}`
      : 'Tax Applied: Nil (Exempt / 0%)',
    `Total: INR ${formatINR(totalAmount, false)}`,
  ];

  const boxBottom = drawBillShipBox(doc, {
    startY: headerBottom,
    customer,
    detailsLines,
  });

  const hasItems = Boolean(items && items.length > 0);

  if (hasItems && items) {
    autoTable(doc, {
      startY: boxBottom + 2,
      margin: { left: MARGIN_X, right: MARGIN_X, bottom: 20 },
      head: [['#', 'Particulars / Description', 'HSN/SAC', 'Qty', 'Rate (INR)', 'Taxable (INR)', 'GST %', 'Tax (INR)', 'Total (INR)']],
      body: items.map((it, idx) => {
        const taxable = it.taxableAmount ?? Math.round(it.quantity * it.rate * 100) / 100;
        const tax = it.taxAmount ?? Math.round(taxable * (it.gstRatePct / 100) * 100) / 100;
        const total = it.lineTotal ?? Math.round((taxable + tax) * 100) / 100;
        return [
          idx + 1,
          it.description.trim() || `${displayReason} adjustment`,
          it.hsnSacCode || '—',
          `${formatQty(it.quantity)}${it.unitCode ? ` ${it.unitCode}` : ''}`,
          formatINR(it.rate, false),
          formatINR(taxable, false),
          `${it.gstRatePct}%`,
          formatINR(tax, false),
          formatINR(total, false),
        ];
      }),
      foot: [
        [
          '',
          'TOTAL',
          '',
          '',
          '',
          formatINR(subtotalAmount, false),
          '',
          formatINR(taxAmount, false),
          formatINR(totalAmount, false),
        ],
      ],
      theme: 'grid',
      styles: {
        fontSize: 7,
        cellPadding: { top: 1.8, right: 1.5, bottom: 1.8, left: 1.5 },
        textColor: INK_DARK,
        lineColor: BORDER_LIGHT,
        lineWidth: 0.18,
      },
      headStyles: {
        fillColor: HEAD_BG,
        textColor: INK_BLACK,
        fontSize: 6.7,
        fontStyle: 'bold',
        lineColor: BORDER_DARK,
        lineWidth: 0.24,
      },
      footStyles: {
        fillColor: FOOT_BG,
        textColor: INK_BLACK,
        fontStyle: 'bold',
        fontSize: 7,
        lineColor: BORDER_DARK,
        lineWidth: 0.24,
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 7 },
        1: { halign: 'left' },
        2: { halign: 'center', cellWidth: 16 },
        3: { halign: 'right', cellWidth: 18 },
        4: { halign: 'right', cellWidth: 19 },
        5: { halign: 'right', cellWidth: 21 },
        6: { halign: 'center', cellWidth: 12 },
        7: { halign: 'right', cellWidth: 18 },
        8: { halign: 'right', cellWidth: 22, fontStyle: 'bold' },
      },
    });
  } else {
    const refParts: string[] = [];
    if (issueNumber) refParts.push(`Complaint: ${issueNumber}`);
    if (orderNumber) refParts.push(`Order: ${orderNumber}`);
    if (originalInvoiceNumber) {
      refParts.push(`Inv: ${originalInvoiceNumber}${originalInvoiceDate ? ` (${formatDateIN(originalInvoiceDate)})` : ''}`);
    }
    const cleanRemark = remarks?.trim();
    const particularsLines = [
      cleanRemark && cleanRemark.toLowerCase() !== 'approved for credit adjustment'
        ? cleanRemark
        : `${isCredit ? 'Credit Note adjustment' : 'Debit Note adjustment'} — ${displayReason}`,
    ];
    if (refParts.length > 0) {
      particularsLines.push(`Ref: ${refParts.join(' | ')}`);
    }

    autoTable(doc, {
      startY: boxBottom + 2,
      margin: { left: MARGIN_X, right: MARGIN_X, bottom: 20 },
      head: [['#', 'Particulars / Description', 'Reason', 'Taxable (INR)', 'Tax (INR)', 'Total (INR)']],
      body: [
        [
          1,
          particularsLines.join('\n'),
          displayReason,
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
        fontSize: 7.2,
        cellPadding: { top: 2, right: 1.8, bottom: 2, left: 1.8 },
        textColor: INK_DARK,
        lineColor: BORDER_LIGHT,
        lineWidth: 0.18,
      },
      headStyles: {
        fillColor: HEAD_BG,
        textColor: INK_BLACK,
        fontSize: 7,
        fontStyle: 'bold',
        lineColor: BORDER_DARK,
        lineWidth: 0.24,
      },
      footStyles: {
        fillColor: FOOT_BG,
        textColor: INK_BLACK,
        fontStyle: 'bold',
        fontSize: 7.2,
        lineColor: BORDER_DARK,
        lineWidth: 0.24,
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 8 },
        1: { halign: 'left' },
        2: { halign: 'left', cellWidth: 44 },
        3: { halign: 'right', cellWidth: 24 },
        4: { halign: 'right', cellWidth: 21 },
        5: { halign: 'right', cellWidth: 24, fontStyle: 'bold' },
      },
    });
  }

  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 3.5;
  const summaryW = 66;
  const leftW = CONTENT_W - summaryW - 3;
  const summaryX = PAGE_W - MARGIN_X - summaryW;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.3);
  doc.setTextColor(...INK_MUTED);
  doc.text('AMOUNT IN WORDS (INR)', MARGIN_X, y + 3);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...INK_BLACK);
  const wordsText = amountToWordsINR(totalAmount);
  doc.text(wordsText, MARGIN_X, y + 6.5, { maxWidth: leftW });

  const wordsHeight = Math.max(8, doc.splitTextToSize(wordsText, leftW).length * 3.5 + 4);
  if (hasItems && (remarks?.trim() || issueNumber || orderNumber)) {
    const noteLines: string[] = [];
    if (remarks?.trim()) noteLines.push(`Remarks: ${remarks.trim()}`);
    if (issueNumber || orderNumber) {
      noteLines.push(
        `Reference: ${[issueNumber ? `Complaint ${issueNumber}` : '', orderNumber ? `Order ${orderNumber}` : ''].filter(Boolean).join(' • ')}`
      );
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...INK_MUTED);
    doc.text('REMARKS & REFERENCE', MARGIN_X, y + wordsHeight + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...INK_DARK);
    doc.text(noteLines.join('\n'), MARGIN_X, y + wordsHeight + 8, { maxWidth: leftW });
  }

  const rows: Array<[string, string, boolean?]> = [
    ['Taxable Value', formatINR(subtotalAmount, false)],
  ];
  if (taxAmount > 0) {
    if (isInterState) {
      rows.push(['IGST', formatINR(resolvedIgst, false)]);
    } else {
      rows.push(['CGST', formatINR(resolvedCgst, false)]);
      rows.push(['SGST', formatINR(resolvedSgst, false)]);
    }
  } else {
    rows.push(['GST / Tax', '0.00']);
  }
  rows.push(['TOTAL (INR)', formatINR(totalAmount, false), true]);

  const rowH = 4.4;
  const boxH = rows.length * rowH + 1.8;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.24);
  doc.rect(summaryX, y, summaryW, boxH);

  rows.forEach(([label, val, isTotal], idx) => {
    const ry = y + 3.8 + idx * rowH;
    if (isTotal) {
      doc.setFillColor(...HEAD_BG);
      doc.rect(summaryX, ry - 3, summaryW, rowH + 0.5, 'F');
      doc.setDrawColor(...BORDER_DARK);
      doc.line(summaryX, ry - 3, summaryX + summaryW, ry - 3);
      doc.line(summaryX, ry + 1.5, summaryX + summaryW, ry + 1.5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...INK_BLACK);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...INK_DARK);
    }
    doc.text(label, summaryX + 2.4, ry);
    doc.text(val, summaryX + summaryW - 2.4, ry, { align: 'right' });
  });

  drawDigitalSignatoryBox(doc, {
    x: PAGE_W - MARGIN_X - 60,
    y: y + Math.max(boxH, wordsHeight + 12) + 6,
    w: 60,
    tenant,
    settings,
    docDate: noteDate,
  });

  drawPageFooters(
    doc,
    `${title}  •  ${noteNumber}`,
    getEffectiveBranding(tenant.id, settings)?.footer_note
  );
  doc.save(`${noteNumber}.pdf`);
}

/**
 * Generate accounting-standard, B&W print-friendly A4 Customer Ledger Statement PDF
 */
export function downloadLedgerStatementPDF(params: {
  entries: LedgerEntry[];
  tenant: Tenant;
  customer: SupplierCustomer;
  settings?: BusinessSettings;
  siteNameByEntryId?: Record<string, string>;
  periodLabel?: string;
  openingBalance?: number;
}) {
  const { entries, tenant, customer, settings, siteNameByEntryId, periodLabel: customPeriod, openingBalance = 0 } = params;
  let running = openingBalance;
  const withBalance = entries.map((e) => {
    running = Math.round((running + e.debit - e.credit) * 100) / 100;
    return { ...e, running_balance: running };
  });
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const dates = withBalance.map((e) => e.entry_date).sort();
  const periodLabel =
    customPeriod ||
    (dates.length
      ? `${formatDateIN(dates[0])} to ${formatDateIN(dates[dates.length - 1])}`
      : 'No entries');
  const totalDebit = withBalance.reduce((s, e) => s + e.debit, 0);
  const totalCredit = withBalance.reduce((s, e) => s + e.credit, 0);
  const closingBalance = running;

  const headerBottom = drawAccountingHeader(doc, {
    tenant,
    settings,
    title: 'CUSTOMER LEDGER STATEMENT',
    metaRows: [
      ['Account Code:', customer.customer_code],
      ['Period:', periodLabel],
      ['Entries:', String(withBalance.length)],
      ['Closing Bal.:', `${formatINR(Math.abs(closingBalance), false)} ${closingBalance >= 0 ? 'Dr' : 'Cr'}`],
    ],
  });

  // Account Holder & Totals Strip (B&W bordered)
  const stripY = headerBottom;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.24);
  doc.rect(MARGIN_X, stripY, CONTENT_W, 12);
  doc.line(MARGIN_X + 104, stripY, MARGIN_X + 104, stripY + 12);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...INK_MUTED);
  doc.text('ACCOUNT HOLDER', MARGIN_X + 2.5, stripY + 3.4);
  doc.setFontSize(8);
  doc.setTextColor(...INK_BLACK);
  doc.text(customer.business_name, MARGIN_X + 2.5, stripY + 7, { maxWidth: 98 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...INK_DARK);
  const custMeta = [
    customer.gstin ? `GSTIN: ${customer.gstin}` : '',
    customer.mobile ? `Ph: ${customer.mobile}` : '',
    customer.city || '',
  ]
    .filter(Boolean)
    .join('  |  ');
  if (custMeta) doc.text(custMeta, MARGIN_X + 2.5, stripY + 10.4, { maxWidth: 98 });

  // Right side: Total Debit | Total Credit | Closing Bal
  const kpiX = MARGIN_X + 104;
  const kpiW = (CONTENT_W - 104) / 3;
  const kpis: Array<[string, string]> = [
    ['TOTAL DEBIT', formatINR(totalDebit, false)],
    ['TOTAL CREDIT', formatINR(totalCredit, false)],
    ['CLOSING BAL.', `${formatINR(Math.abs(closingBalance), false)} ${closingBalance >= 0 ? 'Dr' : 'Cr'}`],
  ];
  kpis.forEach(([label, val], idx) => {
    const cx = kpiX + idx * kpiW;
    if (idx > 0) doc.line(cx, stripY, cx, stripY + 12);
    if (idx === 2) {
      doc.setFillColor(...HEAD_BG);
      doc.rect(cx + 0.1, stripY + 0.1, kpiW - 0.2, 11.8, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.7);
    doc.setTextColor(...INK_MUTED);
    doc.text(label, cx + 2, stripY + 4);
    doc.setFontSize(7.6);
    doc.setTextColor(...INK_BLACK);
    doc.text(val, cx + 2, stripY + 9);
  });

  // High-density accounting Ledger Table
  const openingRow =
    openingBalance !== 0 || Boolean(customPeriod)
      ? [
          [
            '',
            '—',
            'opening',
            'Opening Balance b/f (Brought Forward)',
            '—',
            openingBalance > 0 ? formatINR(openingBalance, false) : '',
            openingBalance < 0 ? formatINR(Math.abs(openingBalance), false) : '',
            `${formatINR(Math.abs(openingBalance), false)} ${openingBalance >= 0 ? 'Dr' : 'Cr'}`,
          ],
        ]
      : [];

  autoTable(doc, {
    startY: stripY + 14,
    margin: { left: MARGIN_X, right: MARGIN_X, bottom: 13 },
    head: [['Date', 'Doc No.', 'Type', 'Particulars', 'Buyer Site', 'Debit (INR)', 'Credit (INR)', 'Balance (INR)']],
    body: [
      ...openingRow,
      ...withBalance.map((e) => [
        formatDateIN(e.entry_date),
        e.doc_number,
        e.doc_type.replace(/_/g, ' '),
        e.particulars,
        siteNameByEntryId?.[e.id] || '—',
        e.debit > 0 ? formatINR(e.debit, false) : '',
        e.credit > 0 ? formatINR(e.credit, false) : '',
        `${formatINR(Math.abs(e.running_balance), false)} ${e.running_balance >= 0 ? 'Dr' : 'Cr'}`,
      ]),
    ],
    foot: [
      [
        '',
        '',
        '',
        `TOTAL (${withBalance.length} entries)`,
        '',
        formatINR(totalDebit, false),
        formatINR(totalCredit, false),
        `${formatINR(Math.abs(closingBalance), false)} ${closingBalance >= 0 ? 'Dr' : 'Cr'}`,
      ],
    ],
    theme: 'grid',
    styles: {
      fontSize: 6.8,
      cellPadding: { top: 1, right: 1.4, bottom: 1, left: 1.4 },
      textColor: INK_DARK,
      lineColor: BORDER_LIGHT,
      lineWidth: 0.16,
      valign: 'middle',
    },
    headStyles: {
      fillColor: HEAD_BG,
      textColor: INK_BLACK,
      fontStyle: 'bold',
      fontSize: 6.7,
      lineColor: BORDER_DARK,
      lineWidth: 0.24,
      cellPadding: { top: 1.4, right: 1.4, bottom: 1.4, left: 1.4 },
    },
    footStyles: {
      fillColor: FOOT_BG,
      textColor: INK_BLACK,
      fontStyle: 'bold',
      fontSize: 6.8,
      lineColor: BORDER_DARK,
      lineWidth: 0.24,
    },
    alternateRowStyles: { fillColor: ALT_ROW_BG },
    columnStyles: {
      0: { cellWidth: 16, halign: 'center' },
      1: { cellWidth: 23, halign: 'left' },
      2: { cellWidth: 18, halign: 'center' },
      3: { halign: 'left' },
      4: { cellWidth: 26, halign: 'left' },
      5: { cellWidth: 19, halign: 'right' },
      6: { cellWidth: 19, halign: 'right' },
      7: { cellWidth: 23, halign: 'right', fontStyle: 'bold' },
    },
  });

  drawPageFooters(
    doc,
    `Customer Ledger  •  ${customer.customer_code}  •  ${periodLabel}`,
    getEffectiveBranding(tenant.id, settings)?.footer_note
  );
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
