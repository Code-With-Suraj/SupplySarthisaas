export type PreviewDocType = 'challan' | 'invoice' | 'note' | 'po' | 'ledger';

export interface PreviewBrandingProps {
  businessName: string;
  gstin?: string;
  pan?: string;
  address?: string;
  city?: string;
  state?: string;
  stateCode?: string;
  pinCode?: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
  signatureUrl?: string;
  tagline?: string;
  footerNote?: string;
  accentColor?: string;
}

const DOC_DATA: Record<
  PreviewDocType,
  {
    title: string;
    copy: string;
    meta: Array<[string, string]>;
    leftPartyTitle: string;
    leftPartyName: string;
    leftPartyLine1: string;
    leftPartyLine2: string;
    rightPartyTitle: string;
    rightPartyName: string;
    rightPartyLine1: string;
    rightPartyLine2: string;
    headers: string[];
    rows: string[][];
    words: string;
    summaryRows: Array<[string, string]>;
    grandLabel: string;
    grandValue: string;
  }
> = {
  invoice: {
    title: 'TAX INVOICE',
    copy: 'ORIGINAL FOR RECIPIENT',
    meta: [
      ['Invoice No', 'INV-2026-27-0148'],
      ['Invoice Date', '31-12-2026'],
      ['Due Date', '15-01-2027'],
      ['Payment Terms', 'Net 15 Days'],
      ['Tax Type', 'Intra-State (CGST/SGST)'],
    ],
    leftPartyTitle: 'BILL TO (BUYER):',
    leftPartyName: 'Royal Hospitality Pvt Ltd',
    leftPartyLine1: 'Plot 14, Sector 62, Noida, Uttar Pradesh - 201301',
    leftPartyLine2: 'GSTIN: 09AAACR4829K1Z4  |  State: 09',
    rightPartyTitle: 'SHIP TO (DELIVERY SITE):',
    rightPartyName: 'Noida Central Kitchen',
    rightPartyLine1: 'Gate 2 Service Entry, Sector 62, Noida',
    rightPartyLine2: 'Contact: Amit Kumar  |  9811223344',
    headers: ['#', 'Item Description', 'HSN', 'Qty', 'Rate (Rs.)', 'GST %', 'Total (Rs.)'],
    rows: [
      ['1', 'Fresh Cream (25% Fat)', '0401', '25 LTR', '195.00', '5%', '5,118.75'],
      ['2', 'Salted Butter 500g', '0405', '10 KG', '435.00', '12%', '4,872.00'],
      ['3', 'Processed Cheese Slice', '0406', '10 KG', '487.50', '12%', '5,460.00'],
    ],
    words: 'Rupees Fifteen Thousand Four Hundred Fifty & Paise Seventy Five Only',
    summaryRows: [
      ['Taxable Subtotal', 'Rs. 14,100.00'],
      ['CGST', 'Rs. 675.38'],
      ['SGST', 'Rs. 675.37'],
    ],
    grandLabel: 'GRAND TOTAL',
    grandValue: 'Rs. 15,450.75',
  },
  challan: {
    title: 'DELIVERY CHALLAN',
    copy: 'DUPLICATE FOR TRANSPORTER',
    meta: [
      ['Challan No', 'DC-2026-27-0412'],
      ['Challan Date', '31-12-2026'],
      ['Order Ref', 'ORD-2026-27-0390'],
      ['Vehicle', 'DL-01-AB-1234'],
      ['POD Status', 'VERIFIED'],
    ],
    leftPartyTitle: 'DELIVER TO SITE:',
    leftPartyName: 'ABC Catering — Noida Kitchen',
    leftPartyLine1: 'Plot 14, Sector 63, Noida, Uttar Pradesh - 201301',
    leftPartyLine2: 'Contact: Rajesh Verma  |  9811002233',
    rightPartyTitle: 'DISPATCH DETAILS:',
    rightPartyName: 'Main Cold Store Warehouse',
    rightPartyLine1: 'Gate 2 Morning Dispatch Batch',
    rightPartyLine2: 'Dispatched By: Dispatch Executive',
    headers: ['#', 'Item Description', 'HSN', 'Ordered', 'Delivered', 'Unit', 'Remarks'],
    rows: [
      ['1', 'Fresh Cream (25% Fat)', '0401', '25', '25', 'LTR', 'Sealed OK'],
      ['2', 'Salted Butter 500g', '0405', '10', '9', 'KG', '1 KG Return'],
      ['3', 'Paneer Fresh Malai', '0406', '15', '15', 'KG', 'Cold Chain'],
    ],
    words: 'Goods received in good condition subject to quality inspection.',
    summaryRows: [
      ['Total Ordered', '50 Units'],
      ['Total Delivered', '49 Units'],
    ],
    grandLabel: 'PENDING RETURN',
    grandValue: '1 Unit',
  },
  note: {
    title: 'CREDIT NOTE',
    copy: 'GST ADJUSTMENT NOTE',
    meta: [
      ['Note No', 'CN-2026-27-0031'],
      ['Note Date', '31-12-2026'],
      ['Ref Invoice', 'INV-2026-27-0148'],
      ['Reason', 'Short Supply / Rate Diff'],
      ['Tax Type', 'Intra-State (CGST/SGST)'],
    ],
    leftPartyTitle: 'ISSUED TO (BUYER):',
    leftPartyName: 'Royal Hospitality Pvt Ltd',
    leftPartyLine1: 'Sector 62, Noida, Uttar Pradesh - 201301',
    leftPartyLine2: 'GSTIN: 09AAACR4829K1Z4  |  State: 09',
    rightPartyTitle: 'REFERENCE DETAILS:',
    rightPartyName: 'Against INV-2026-27-0148',
    rightPartyLine1: 'Original Invoice Date: 28-12-2026',
    rightPartyLine2: 'Adjusted directly in Customer Ledger',
    headers: ['#', 'Item Description', 'Reason', 'Qty', 'Rate (Rs.)', 'GST %', 'Credit (Rs.)'],
    rows: [
      ['1', 'Salted Butter 500g', 'Short Supply', '2 KG', '435.00', '12%', '974.40'],
      ['2', 'Fresh Cream (25% Fat)', 'Rate Diff', '5 LTR', '15.00', '5%', '78.75'],
    ],
    words: 'Rupees One Thousand Fifty Three & Paise Fifteen Only',
    summaryRows: [
      ['Taxable Value', 'Rs. 945.00'],
      ['CGST + SGST', 'Rs. 108.15'],
    ],
    grandLabel: 'CREDIT TOTAL',
    grandValue: 'Rs. 1,053.15',
  },
  po: {
    title: 'PURCHASE ORDER',
    copy: 'VENDOR COPY',
    meta: [
      ['PO Number', 'PO-2026-27-0251'],
      ['PO Date', '31-12-2026'],
      ['Expected Delivery', '02-01-2027'],
      ['Status', 'ORDERED'],
      ['Payment Terms', 'Net 7 Days'],
    ],
    leftPartyTitle: 'VENDOR (TO):',
    leftPartyName: 'Sharma Dairy Supplies',
    leftPartyLine1: 'D118 Hosiery Complex, Noida, UP - 110033',
    leftPartyLine2: 'Contact: Rajeev Sharma  |  8851666208',
    rightPartyTitle: 'DELIVER / BILL TO:',
    rightPartyName: 'Main Warehouse',
    rightPartyLine1: 'Deliver before 7 AM at Service Gate',
    rightPartyLine2: 'GSTIN: Registered  |  Subject to GRN',
    headers: ['#', 'Item Description', 'HSN', 'Qty', 'Rate (Rs.)', 'GST %', 'Total (Rs.)'],
    rows: [
      ['1', 'Fresh Cream (25% Fat)', '0401', '25 LTR', '195.00', '5%', '5,118.75'],
      ['2', 'Salted Butter 500g', '0405', '10 KG', '435.00', '12%', '4,872.00'],
      ['3', 'Processed Cheese Slice', '0406', '10 KG', '487.50', '12%', '5,460.00'],
    ],
    words: 'Rupees Fifteen Thousand Four Hundred Fifty & Paise Seventy Five Only',
    summaryRows: [
      ['Taxable Subtotal', 'Rs. 14,100.00'],
      ['CGST + SGST', 'Rs. 1,350.75'],
    ],
    grandLabel: 'GRAND TOTAL',
    grandValue: 'Rs. 15,450.75',
  },
  ledger: {
    title: 'ACCOUNT STATEMENT (LEDGER)',
    copy: 'FY 2026-27',
    meta: [
      ['Statement Date', '31-12-2026'],
      ['From Date', '01-12-2026'],
      ['To Date', '31-12-2026'],
      ['Payment Terms', 'Net 15 Days'],
      ['Currency', 'INR (Rs.)'],
    ],
    leftPartyTitle: 'CUSTOMER ACCOUNT:',
    leftPartyName: 'Royal Hospitality Pvt Ltd',
    leftPartyLine1: 'Sector 62, Noida, Uttar Pradesh - 201301',
    leftPartyLine2: 'GSTIN: 09AAACR4829K1Z4  |  Credit Limit: Rs. 2,00,000',
    rightPartyTitle: 'ACCOUNT SUMMARY:',
    rightPartyName: 'Closing Balance: Rs. 25,500.00 Dr',
    rightPartyLine1: 'Total Debits: Rs. 60,500.00  |  Credits: Rs. 35,000.00',
    rightPartyLine2: 'Last Payment: 18-12-2026 (NEFT)',
    headers: ['Date', 'Doc No', 'Particulars', 'Debit (Rs.)', 'Credit (Rs.)', 'Balance', 'Type'],
    rows: [
      ['01-12-26', 'OPEN', 'Opening Balance', '18,500.00', '—', '18,500.00', 'Dr'],
      ['10-12-26', 'INV-142', 'Monthly Supply Bill', '42,000.00', '—', '60,500.00', 'Dr'],
      ['18-12-26', 'RCP-088', 'NEFT Payment Recd', '—', '35,000.00', '25,500.00', 'Dr'],
    ],
    words: 'Please reconcile and remit overdue amount within agreed credit period.',
    summaryRows: [
      ['Total Debit', 'Rs. 60,500.00'],
      ['Total Credit', 'Rs. 35,000.00'],
    ],
    grandLabel: 'CLOSING BALANCE',
    grandValue: 'Rs. 25,500.00 Dr',
  },
};

/**
 * Exact A4 accounting preview matching SupplySarthi's jsPDF output (drawAccountingHeader + bordered tables + footer).
 */
export function DocumentTemplatePreview({
  docType,
  branding,
  compact = false,
}: {
  docType: PreviewDocType;
  branding: PreviewBrandingProps;
  compact?: boolean;
}) {
  const data = DOC_DATA[docType];
  const accent = branding.accentColor || '#047857';

  return (
    <div
      className={`bg-white text-black border border-[#1E293B] overflow-hidden select-none font-sans ${
        compact ? 'text-[6.4px] leading-[1.3]' : 'text-[10.5px] leading-[1.45] shadow-md'
      }`}
    >
      {/* 1. Title Strip (matches drawAccountingHeader title bar) */}
      <div
        className={`relative text-center font-bold tracking-wider border-b border-[#1E293B] text-white ${
          compact ? 'py-1 px-2 text-[7.5px]' : 'py-2 px-4 text-[13px]'
        }`}
        style={{ backgroundColor: accent }}
      >
        <span>{data.title}</span>
        <span
          className={`absolute right-2 top-1/2 -translate-y-1/2 font-normal opacity-90 ${
            compact ? 'text-[4.8px]' : 'text-[8.5px]'
          }`}
        >
          {data.copy}
        </span>
      </div>

      {/* 2. Supplier (Left) + Meta KV (Right) Box */}
      <div className="grid grid-cols-12 border-b border-[#1E293B]">
        <div className={`col-span-7 border-r border-[#1E293B] flex items-start gap-2 ${compact ? 'p-1.5' : 'p-3.5 gap-3'}`}>
          {branding.logoUrl && (
            <img
              src={branding.logoUrl}
              alt="Logo"
              className={`object-contain border border-[#E2E8F0] rounded bg-white p-0.5 shrink-0 ${
                compact ? 'h-6 w-6' : 'h-12 w-12'
              }`}
            />
          )}
          <div className="min-w-0">
            <p className={`font-extrabold uppercase tracking-tight truncate ${compact ? 'text-[7.5px]' : 'text-[13px]'}`}>
              {branding.businessName}
            </p>
            {branding.tagline && (
              <p className={`font-semibold truncate ${compact ? 'text-[5.5px]' : 'text-[9.5px]'}`} style={{ color: accent }}>
                {branding.tagline}
              </p>
            )}
            <p className="text-[#334155] truncate">
              {branding.address || 'Sector 101'}, {branding.city || 'Noida'}, {branding.state || 'Uttar Pradesh'}{' '}
              {branding.pinCode || '201301'}
            </p>
            <p className="text-[#0F172A] font-semibold truncate">
              GSTIN: {branding.gstin || 'Unregistered'}
              {branding.pan ? ` | PAN: ${branding.pan}` : ''}
              {branding.stateCode ? ` | State: ${branding.stateCode}` : ''}
            </p>
            {!compact && (
              <p className="text-[#475569] truncate">
                Ph: {branding.phone || '—'} | Email: {branding.email || '—'}
              </p>
            )}
          </div>
        </div>
        <div className={`col-span-5 space-y-0.5 ${compact ? 'p-1.5' : 'p-3'}`}>
          {data.meta.slice(0, compact ? 4 : 5).map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-2">
              <span className="text-[#475569] truncate">{k}</span>
              <span className="font-bold text-black tabular-nums shrink-0">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Side-by-Side Party Box */}
      <div className="grid grid-cols-2 border-b border-[#1E293B]">
        <div className={`border-r border-[#1E293B] min-w-0 ${compact ? 'p-1.5' : 'p-3'}`}>
          <p className={`font-bold text-[#475569] ${compact ? 'text-[5px]' : 'text-[8.5px]'}`}>{data.leftPartyTitle}</p>
          <p className={`font-bold text-black truncate ${compact ? 'text-[6.5px]' : 'text-[11px]'}`}>{data.leftPartyName}</p>
          <p className="text-[#334155] truncate">{data.leftPartyLine1}</p>
          <p className="text-[#334155] truncate">{data.leftPartyLine2}</p>
        </div>
        <div className={`min-w-0 ${compact ? 'p-1.5' : 'p-3'}`}>
          <p className={`font-bold text-[#475569] ${compact ? 'text-[5px]' : 'text-[8.5px]'}`}>{data.rightPartyTitle}</p>
          <p className={`font-bold text-black truncate ${compact ? 'text-[6.5px]' : 'text-[11px]'}`}>{data.rightPartyName}</p>
          <p className="text-[#334155] truncate">{data.rightPartyLine1}</p>
          <p className="text-[#334155] truncate">{data.rightPartyLine2}</p>
        </div>
      </div>

      {/* 4. Crisp Bordered Accounting Line Items Table */}
      <div className={compact ? 'p-1.5' : 'p-3'}>
        <table className="w-full border-collapse border border-[#1E293B]">
          <thead>
            <tr style={{ backgroundColor: '#EBEBEB' }}>
              {data.headers.map((h, i) => (
                <th
                  key={h}
                  className={`border border-[#1E293B] font-bold text-black ${
                    compact ? 'px-1 py-0.5 text-[5.2px]' : 'px-2 py-1.5 text-[9.5px]'
                  } ${i === 1 ? 'text-left' : i >= 3 ? 'text-right' : 'text-center'}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rIdx) => (
              <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-[#FAFAFA]' : 'bg-white'}>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`border border-[#828282] ${
                      compact ? 'px-1 py-0.5 text-[5.3px]' : 'px-2 py-1.5 text-[9.5px]'
                    } ${cIdx === 1 ? 'text-left font-medium' : cIdx >= 3 ? 'text-right tabular-nums' : 'text-center'} ${
                      cIdx === row.length - 1 ? 'font-bold text-black' : ''
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {/* 5. Amount in Words (Left) + Tax Summary / Grand Total (Right) */}
        <div className={`grid grid-cols-12 border border-[#1E293B] ${compact ? 'mt-1.5' : 'mt-3'}`}>
          <div className={`col-span-7 border-r border-[#1E293B] ${compact ? 'p-1.5' : 'p-2.5'}`}>
            <p className={`font-bold text-[#475569] ${compact ? 'text-[5px]' : 'text-[8.5px]'}`}>AMOUNT IN WORDS (INR):</p>
            <p className={`font-bold text-black ${compact ? 'text-[5.8px]' : 'text-[9.5px]'}`}>{data.words}</p>
          </div>
          <div className="col-span-5 flex flex-col justify-between">
            <div className={`space-y-0.5 ${compact ? 'p-1' : 'p-2'}`}>
              {data.summaryRows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-[#334155]">{k}</span>
                  <span className="tabular-nums font-medium">{v}</span>
                </div>
              ))}
            </div>
            <div
              className={`border-t border-[#1E293B] flex justify-between font-extrabold ${
                compact ? 'px-1 py-0.5 text-[5.8px]' : 'px-2 py-1.5 text-[10.5px]'
              }`}
              style={{ backgroundColor: '#F2F2F2', color: accent }}
            >
              <span>{data.grandLabel}</span>
              <span className="tabular-nums">{data.grandValue}</span>
            </div>
          </div>
        </div>

        {/* 6. Terms & Authorized Signatory Box */}
        <div className={`grid grid-cols-12 border border-[#828282] ${compact ? 'mt-1.5' : 'mt-3'}`}>
          <div className={`col-span-8 ${compact ? 'p-1' : 'p-2.5'}`}>
            <p className={`font-bold text-[#475569] ${compact ? 'text-[4.8px]' : 'text-[8.5px]'}`}>TERMS &amp; CONDITIONS:</p>
            <p className={`text-[#334155] ${compact ? 'text-[4.8px]' : 'text-[8.5px]'}`}>
              1. Goods supplied strictly as per agreed specifications. 2. Subject to local jurisdiction.
            </p>
          </div>
          <div className={`col-span-4 text-right flex flex-col justify-between ${compact ? 'p-1' : 'p-2.5'}`}>
            <p className={`font-bold text-black truncate ${compact ? 'text-[5.2px]' : 'text-[9.5px]'}`}>
              For {branding.businessName}
            </p>
            {branding.signatureUrl && (
              <img
                src={branding.signatureUrl}
                alt="Signature"
                className={`ml-auto object-contain my-0.5 ${compact ? 'h-3.5' : 'h-8'}`}
              />
            )}
            <p className={`text-[#475569] ${compact ? 'text-[4.8px]' : 'text-[8.5px]'}`}>Authorized Signatory</p>
          </div>
        </div>
      </div>

      {/* 7. Bottom Footer Bar */}
      <div
        className={`border-t border-[#828282] flex items-center justify-between text-[#475569] ${
          compact ? 'px-1.5 py-0.5 text-[4.5px]' : 'px-3 py-1.5 text-[8px]'
        }`}
      >
        <span className="truncate">{branding.footerNote || 'Computer-Generated Document | SupplySarthi'}</span>
        <span className="shrink-0 ml-2">Page 1 of 1</span>
      </div>
    </div>
  );
}
