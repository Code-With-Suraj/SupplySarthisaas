import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { Tenant } from '@/types/database';
import { formatDateIN, formatINR, sanitizeSpreadsheetCell } from '@/utils/formatters';

export interface RecoveryReportExportPayload {
  title: string;
  subtitle?: string;
  periodLabel: string;
  filtersSummary?: string;
  tenant: Tenant;
  columns: string[];
  rows: Array<Array<string | number>>;
  totalsRow?: Array<string | number>;
  filename: string;
  customerFacing?: boolean; // When true, never include internal remarks or priority scores
}

export function exportRecoveryReportPDF(payload: RecoveryReportExportPayload) {
  const doc = new jsPDF({ orientation: payload.columns.length > 6 ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 10;

  // B&W print-safe header
  doc.setDrawColor(30, 30, 30);
  doc.setLineWidth(0.3);
  doc.rect(marginX, 8, pageW - marginX * 2, 18);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(payload.tenant.name, marginX + 4, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const supLine = [payload.tenant.city, payload.tenant.state, payload.tenant.gstin ? `GSTIN: ${payload.tenant.gstin}` : '']
    .filter(Boolean)
    .join(' | ');
  if (supLine) doc.text(supLine, marginX + 4, 19);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(payload.title.toUpperCase(), pageW - marginX - 4, 14, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Period: ${payload.periodLabel}`, pageW - marginX - 4, 19, { align: 'right' });
  if (payload.filtersSummary) {
    doc.text(`Filters: ${payload.filtersSummary}`, marginX + 4, 24);
  }
  doc.text(`Generated: ${formatDateIN(new Date().toISOString().slice(0, 10))}`, pageW - marginX - 4, 24, { align: 'right' });

  const bodyRows = payload.rows.map((r) => r.map((cell) => (typeof cell === 'number' ? formatINR(cell) : String(cell))));
  const footRows = payload.totalsRow
    ? [payload.totalsRow.map((cell) => (typeof cell === 'number' ? formatINR(cell) : String(cell)))]
    : undefined;

  autoTable(doc, {
    startY: 30,
    head: [payload.columns],
    body: bodyRows,
    foot: footRows,
    showHead: 'everyPage',
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.2,
      textColor: [20, 20, 20],
      lineColor: [180, 180, 180],
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [235, 235, 235],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [242, 242, 242],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
    },
    margin: { left: marginX, right: marginX, bottom: 14 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(180, 180, 180);
    doc.line(marginX, pageH - 10, pageW - marginX, pageH - 10);
    doc.setFontSize(7);
    doc.setTextColor(90, 90, 90);
    doc.text(
      payload.customerFacing
        ? 'Account Statement — Computer Generated | SupplySarthi'
        : 'Smart Payment Recovery Report — Internal Use | SupplySarthi',
      marginX,
      pageH - 6
    );
    doc.text(`Page ${i} of ${pageCount}`, pageW - marginX, pageH - 6, { align: 'right' });
  }

  doc.save(`${payload.filename}.pdf`);
}

export async function exportRecoveryReportExcel(payload: RecoveryReportExportPayload) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(payload.title.slice(0, 31));

  ws.addRow([sanitizeSpreadsheetCell(payload.tenant.name)]);
  ws.addRow([sanitizeSpreadsheetCell(payload.title)]);
  ws.addRow([sanitizeSpreadsheetCell(`Period: ${payload.periodLabel}`)]);
  if (payload.filtersSummary) {
    ws.addRow([sanitizeSpreadsheetCell(`Filters: ${payload.filtersSummary}`)]);
  }
  ws.addRow([]);

  const headerRow = ws.addRow(payload.columns.map((c) => sanitizeSpreadsheetCell(c)));
  headerRow.font = { bold: true };
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  });

  for (const r of payload.rows) {
    ws.addRow(r.map((cell) => (typeof cell === 'number' ? cell : sanitizeSpreadsheetCell(String(cell)))));
  }

  if (payload.totalsRow) {
    const foot = ws.addRow(
      payload.totalsRow.map((cell) => (typeof cell === 'number' ? cell : sanitizeSpreadsheetCell(String(cell))))
    );
    foot.font = { bold: true };
  }

  ws.columns.forEach((col) => {
    col.width = 18;
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${payload.filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
