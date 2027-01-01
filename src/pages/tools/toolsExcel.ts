import ExcelJS from 'exceljs';

export type TemplateId =
  | 'daily-supply-register'
  | 'delivery-challan'
  | 'customer-outstanding-tracker'
  | 'monthly-billing-reconciliation'
  | 'customer-wise-rate-list';

export interface TemplateMeta {
  id: TemplateId;
  title: string;
  description: string;
  filename: string;
  downloadUrl?: string;
  sheetName: string;
  headers: string[];
  sampleRows: Array<Array<string | number>>;
  notes: string;
}

export const EXCEL_TEMPLATES: TemplateMeta[] = [
  {
    id: 'daily-supply-register',
    title: 'Daily Supply Register Excel Template',
    description: 'Log daily customer deliveries, quantities, units, applied rates, challan numbers, and billing status.',
    filename: 'SupplySarthi-Daily-Supply-Register-Template.xlsx',
    downloadUrl: 'https://docs.google.com/spreadsheets/d/1Z7s_Oe_sbmVBD9hWCFyQwff1J2Md9dhM0Hxwa4LVNzk/export?format=xlsx',
    sheetName: 'Daily Supply Register',
    headers: ['Date (DD-MM-YYYY)', 'Challan No.', 'Customer Name', 'Site / Branch', 'Item Name', 'Qty', 'Unit', 'Rate (INR)', 'Line Amount (INR)', 'Billed? (Yes/No)', 'Invoice No.'],
    sampleRows: [
      ['01-12-2026', 'DC-2026-001', 'Sample Hotel Pvt Ltd', 'Main Kitchen', 'Fresh Tomato', 25, 'KG', 32, 800, 'No', ''],
      ['01-12-2026', 'DC-2026-001', 'Sample Hotel Pvt Ltd', 'Main Kitchen', 'Potato', 50, 'KG', 24, 1200, 'No', ''],
      ['02-12-2026', 'DC-2026-002', 'Sample Hotel Pvt Ltd', 'Main Kitchen', 'Fresh Tomato', 20, 'KG', 35, 700, 'No', ''],
    ],
    notes: 'Illustrative template only. Mark every row Yes + Invoice No. after billing to avoid duplicate or missed invoices.',
  },
  {
    id: 'delivery-challan',
    title: 'Delivery Challan Excel Template',
    description: 'Simple B2B delivery challan format with supplier details, buyer site, items, quantities, and receiver sign-off.',
    filename: 'SupplySarthi-Delivery-Challan-Template.xlsx',
    downloadUrl: 'https://docs.google.com/spreadsheets/d/1OMjAjrz77zkMTAN7amugcHtHQJzIK6t_nskjMEOrhjA/export?format=xlsx',
    sheetName: 'Delivery Challan',
    headers: ['Sr. No.', 'Item Description', 'HSN Code', 'Ordered Qty', 'Delivered Qty', 'Unit', 'Rate (INR)', 'Amount (INR)', 'Remarks'],
    sampleRows: [
      [1, 'Fresh Onion', '0703', 40, 40, 'KG', 30, 1200, ''],
      [2, 'Green Capsicum', '0709', 15, 14, 'KG', 60, 840, '1 KG short supply'],
      [3, 'Coriander Bunch', '0709', 20, 20, 'NOS', 10, 200, ''],
    ],
    notes: 'Add supplier/buyer name, GSTIN (if applicable), challan number, and dispatch date before printing.',
  },
  {
    id: 'customer-outstanding-tracker',
    title: 'Customer Outstanding Tracker',
    description: 'Track customer invoices, received payments, overdue days, ageing buckets, and follow-up dates.',
    filename: 'SupplySarthi-Customer-Outstanding-Tracker.xlsx',
    downloadUrl: 'https://docs.google.com/spreadsheets/d/1PrAc4V7viutBEN6QTD8SLuwc1TAzaXwyLyA-yseQ_yk/export?format=xlsx',
    sheetName: 'Outstanding Tracker',
    headers: ['Customer Name', 'Invoice No.', 'Invoice Date', 'Due Date', 'Invoice Amount (INR)', 'Received (INR)', 'Balance Due (INR)', 'Overdue Days', 'Ageing Bucket', 'Next Follow-up'],
    sampleRows: [
      ['Sample Caterers', 'INV-2026-101', '01-11-2026', '15-11-2026', 45000, 20000, 25000, 40, '31-60 Days', '26-12-2026'],
      ['Sample Dairy Mart', 'INV-2026-108', '10-12-2026', '24-12-2026', 18500, 0, 18500, 1, '0-30 Days', '28-12-2026'],
    ],
    notes: 'Maintain FIFO allocation when applying partial receipts to the oldest pending invoices first.',
  },
  {
    id: 'monthly-billing-reconciliation',
    title: 'Monthly Billing Reconciliation Template',
    description: 'Cross-check total delivered challan value against invoiced amount before sending monthly consolidated bills.',
    filename: 'SupplySarthi-Monthly-Billing-Reconciliation.xlsx',
    downloadUrl: 'https://docs.google.com/spreadsheets/d/1wzj2OY_Nu6iTdiAZcnOmeTLERAZQ9YYcywimceJydLY/export?format=xlsx',
    sheetName: 'Monthly Reconciliation',
    headers: ['Customer Name', 'Site / Branch', 'Month', 'Total Challans', 'Delivered Value (INR)', 'Credit Notes / Returns (INR)', 'Net Billable (INR)', 'Invoiced Value (INR)', 'Variance (INR)', 'Status'],
    sampleRows: [
      ['Sample Hotel Pvt Ltd', 'Main Kitchen', 'Nov-2026', 28, 84500, 1500, 83000, 83000, 0, 'Reconciled'],
      ['Sample Canteen Co', 'Sector 62', 'Nov-2026', 30, 112400, 800, 111600, 108600, 3000, 'Check Missing Challan'],
    ],
    notes: 'Any non-zero variance signals an unbilled challan, unrecorded credit note, or rate mismatch to review.',
  },
  {
    id: 'customer-wise-rate-list',
    title: 'Customer-Wise Rate List Template',
    description: 'Organize default product prices, customer-specific negotiated rates, and site-wise overrides cleanly.',
    filename: 'SupplySarthi-Customer-Wise-Rate-List.xlsx',
    downloadUrl: 'https://docs.google.com/spreadsheets/d/1SKw32exYL3nHxoE2NZlCs6lqaWBfxSjtEaWfiNcbtps/export?format=xlsx',
    sheetName: 'Rate List',
    headers: ['Product Code', 'Product Name', 'Unit', 'HSN Code', 'GST %', 'Default Rate (INR)', 'Customer Name', 'Customer Rate (INR)', 'Site Override Rate (INR)', 'Effective From'],
    sampleRows: [
      ['PRD-001', 'Potato', 'KG', '0701', 0, 26, 'Sample Hotel Pvt Ltd', 24, 23.5, '01-12-2026'],
      ['PRD-002', 'Paneer Fresh', 'KG', '0406', 5, 340, 'Sample Hotel Pvt Ltd', 325, '', '01-12-2026'],
      ['PRD-003', 'Basmati Rice', 'KG', '1006', 5, 92, 'Sample Canteen Co', 88, 86, '01-12-2026'],
    ],
    notes: 'Priority order: Site Override Rate > Customer Rate > Default Rate. Always review GST rates with your CA.',
  },
];

function sanitizeExcelCell(val: string | number): string | number {
  if (typeof val !== 'string') return val;
  if (/^[=+\-@\t\r]/.test(val)) return `'${val}`;
  return val;
}

async function triggerBlobDownload(buffer: ExcelJS.Buffer, filename: string): Promise<void> {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadExcelTemplate(template: TemplateMeta): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SupplySarthi (Suraj Automation)';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(template.sheetName);
  sheet.addRow([template.title]);
  sheet.mergeCells(1, 1, 1, template.headers.length);
  sheet.getRow(1).font = { bold: true, size: 14, color: { argb: 'FF047857' } };
  sheet.getRow(1).height = 24;

  sheet.addRow([template.notes]);
  sheet.mergeCells(2, 1, 2, template.headers.length);
  sheet.getRow(2).font = { italic: true, size: 10, color: { argb: 'FF475569' } };
  sheet.addRow([]);

  const headerRow = sheet.addRow(template.headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF047857' },
  };
  headerRow.height = 22;

  for (const row of template.sampleRows) {
    sheet.addRow(row.map(sanitizeExcelCell));
  }

  template.headers.forEach((h, idx) => {
    sheet.getColumn(idx + 1).width = Math.max(15, h.length + 4);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  await triggerBlobDownload(buffer, template.filename);
}

export async function downloadRowsAsExcel(options: {
  filename: string;
  sheetName: string;
  title: string;
  subtitle?: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SupplySarthi (Suraj Automation)';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(options.sheetName);
  sheet.addRow([options.title]);
  sheet.mergeCells(1, 1, 1, options.headers.length);
  sheet.getRow(1).font = { bold: true, size: 14, color: { argb: 'FF047857' } };

  if (options.subtitle) {
    sheet.addRow([options.subtitle]);
    sheet.mergeCells(2, 1, 2, options.headers.length);
    sheet.getRow(2).font = { italic: true, size: 10, color: { argb: 'FF475569' } };
  }
  sheet.addRow([]);

  const headerRow = sheet.addRow(options.headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF047857' },
  };

  for (const r of options.rows) {
    sheet.addRow(r.map(sanitizeExcelCell));
  }

  options.headers.forEach((h, idx) => {
    sheet.getColumn(idx + 1).width = Math.max(14, h.length + 4);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  await triggerBlobDownload(buffer, options.filename);
}
