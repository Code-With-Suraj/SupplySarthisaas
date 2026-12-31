export type PreviewDocType = 'challan' | 'invoice' | 'note' | 'po' | 'ledger';
export type PreviewStyleKey = 'basic' | 'emerald' | 'navy' | 'tally' | 'minimal';

export interface PreviewBrandingProps {
  businessName: string;
  gstin?: string;
  city?: string;
  state?: string;
  phone?: string;
  logoUrl?: string;
  signatureUrl?: string;
  tagline?: string;
  footerNote?: string;
  accentOverride?: string;
}

const STYLE_CONFIG: Record<
  PreviewStyleKey,
  {
    primary: string;
    headerText: string;
    softBg: string;
    border: string;
    tableHeadBg: string;
    tableHeadText: string;
    badgeBg: string;
    badgeText: string;
    isSplit: boolean;
    isTally: boolean;
    isMinimal: boolean;
  }
> = {
  basic: {
    primary: '#1E293B',
    headerText: '#0F172A',
    softBg: '#F1F5F9',
    border: '#334155',
    tableHeadBg: '#E2E8F0',
    tableHeadText: '#0F172A',
    badgeBg: '#F1F5F9',
    badgeText: '#334155',
    isSplit: false,
    isTally: false,
    isMinimal: false,
  },
  emerald: {
    primary: '#047857',
    headerText: '#FFFFFF',
    softBg: '#ECFDF5',
    border: '#A7F3D0',
    tableHeadBg: '#047857',
    tableHeadText: '#FFFFFF',
    badgeBg: '#D1FAE5',
    badgeText: '#065F46',
    isSplit: true,
    isTally: false,
    isMinimal: false,
  },
  navy: {
    primary: '#1E3A8A',
    headerText: '#FFFFFF',
    softBg: '#EFF6FF',
    border: '#BFDBFE',
    tableHeadBg: '#1E3A8A',
    tableHeadText: '#FFFFFF',
    badgeBg: '#DBEAFE',
    badgeText: '#1E40AF',
    isSplit: true,
    isTally: false,
    isMinimal: false,
  },
  tally: {
    primary: '#334155',
    headerText: '#0F172A',
    softBg: '#F8FAFC',
    border: '#1E293B',
    tableHeadBg: '#E2E8F0',
    tableHeadText: '#0F172A',
    badgeBg: '#F1F5F9',
    badgeText: '#0F172A',
    isSplit: false,
    isTally: true,
    isMinimal: false,
  },
  minimal: {
    primary: '#0F172A',
    headerText: '#0F172A',
    softBg: '#F8FAFC',
    border: '#E2E8F0',
    tableHeadBg: '#FFFFFF',
    tableHeadText: '#64748B',
    badgeBg: '#F1F5F9',
    badgeText: '#0F172A',
    isSplit: false,
    isTally: false,
    isMinimal: true,
  },
};

const DOC_META: Record<
  PreviewDocType,
  {
    title: string;
    copy: string;
    number: string;
    partyLabel: string;
    partyName: string;
    partySub: string;
    columns: string[];
    rows: string[][];
    subtotal: string;
    taxLabel: string;
    taxAmt: string;
    totalLabel: string;
    total: string;
    words: string;
  }
> = {
  invoice: {
    title: 'TAX INVOICE',
    copy: 'ORIGINAL FOR RECIPIENT',
    number: 'INV-2026-27-0148',
    partyLabel: 'BILL TO',
    partyName: 'Royal Hospitality Pvt Ltd',
    partySub: 'Sector 62, Noida (09) • GSTIN: 09AAACR4829K1Z4',
    columns: ['Item', 'HSN', 'Qty', 'Rate', 'GST', 'Total'],
    rows: [
      ['Fresh Cream (25% Fat)', '0401', '25 LTR', '₹195.00', '5%', '₹5,118.75'],
      ['Salted Butter 500g', '0405', '10 KG', '₹435.00', '12%', '₹4,872.00'],
      ['Processed Cheese Slice', '0406', '10 KG', '₹487.50', '12%', '₹5,460.00'],
    ],
    subtotal: '₹14,100.00',
    taxLabel: 'CGST + SGST',
    taxAmt: '₹1,350.75',
    totalLabel: 'GRAND TOTAL',
    total: '₹15,450.75',
    words: 'Rupees Fifteen Thousand Four Hundred Fifty & Paise Seventy Five Only',
  },
  challan: {
    title: 'DELIVERY CHALLAN',
    copy: 'DUPLICATE FOR TRANSPORTER',
    number: 'DC-2026-27-0412',
    partyLabel: 'DELIVER TO SITE',
    partyName: 'ABC Catering — Noida Kitchen',
    partySub: 'Plot 14, Sector 63, Noida • Gate 2 Entry',
    columns: ['Item', 'HSN', 'Ordered', 'Delivered', 'Unit', 'Remarks'],
    rows: [
      ['Fresh Cream (25% Fat)', '0401', '25', '25', 'LTR', 'Sealed OK'],
      ['Salted Butter 500g', '0405', '10', '9', 'KG', '1 KG Return'],
      ['Paneer Fresh Malai', '0406', '15', '15', 'KG', 'Cold Chain'],
    ],
    subtotal: '50 Units',
    taxLabel: 'Delivered',
    taxAmt: '49 Units',
    totalLabel: 'STATUS',
    total: 'POD VERIFIED',
    words: 'Goods received in good condition subject to quality inspection.',
  },
  note: {
    title: 'CREDIT NOTE',
    copy: 'GST ADJUSTMENT NOTE',
    number: 'CN-2026-27-0031',
    partyLabel: 'ISSUED TO',
    partyName: 'Royal Hospitality Pvt Ltd',
    partySub: 'Ref Invoice: INV-2026-27-0148 • Dt: 28-12-2026',
    columns: ['Item', 'Reason', 'Qty', 'Rate', 'GST', 'Credit'],
    rows: [
      ['Salted Butter 500g', 'Short Supply', '2 KG', '₹435.00', '12%', '₹974.40'],
      ['Fresh Cream (25% Fat)', 'Rate Diff', '5 LTR', '₹15.00', '5%', '₹78.75'],
    ],
    subtotal: '₹945.00',
    taxLabel: 'GST Adj.',
    taxAmt: '₹108.15',
    totalLabel: 'CREDIT TOTAL',
    total: '₹1,053.15',
    words: 'Rupees One Thousand Fifty Three & Paise Fifteen Only',
  },
  po: {
    title: 'PURCHASE ORDER',
    copy: 'VENDOR COPY',
    number: 'PO-2026-27-0089',
    partyLabel: 'VENDOR (TO)',
    partyName: 'Sharma Dairy Supplies',
    partySub: 'Hosiery Complex, Noida (09) • Net 7 Days',
    columns: ['Item', 'HSN', 'Qty', 'Rate', 'GST', 'Amount'],
    rows: [
      ['Fresh Cream (25% Fat)', '0401', '50 LTR', '₹185.00', '5%', '₹9,712.50'],
      ['Salted Butter 500g', '0405', '20 KG', '₹420.00', '12%', '₹9,408.00'],
      ['Mozzarella Diced', '0406', '15 KG', '₹390.00', '12%', '₹6,552.00'],
    ],
    subtotal: '₹23,500.00',
    taxLabel: 'CGST + SGST',
    taxAmt: '₹2,172.50',
    totalLabel: 'PO TOTAL',
    total: '₹25,672.50',
    words: 'Rupees Twenty Five Thousand Six Hundred Seventy Two & Paise Fifty Only',
  },
  ledger: {
    title: 'ACCOUNT STATEMENT',
    copy: 'FY 2026-27',
    number: 'STMT-DEC-2026',
    partyLabel: 'CUSTOMER ACCOUNT',
    partyName: 'Royal Hospitality Pvt Ltd',
    partySub: 'Period: 01-12-2026 to 31-12-2026 • Terms: Net 15',
    columns: ['Date', 'Doc #', 'Particulars', 'Debit', 'Credit', 'Balance'],
    rows: [
      ['01-12-26', 'OPEN', 'Opening Balance', '₹18,500.00', '—', '₹18,500 Dr'],
      ['10-12-26', 'INV-142', 'Monthly Supply Bill', '₹42,000.00', '—', '₹60,500 Dr'],
      ['18-12-26', 'RCP-088', 'NEFT Payment Recd', '—', '₹35,000.00', '₹25,500 Dr'],
    ],
    subtotal: '₹60,500.00 Dr',
    taxLabel: 'Total Credit',
    taxAmt: '₹35,000.00 Cr',
    totalLabel: 'CLOSING BAL',
    total: '₹25,500.00 Dr',
    words: 'Please remit overdue balance within credit terms.',
  },
};

export function DocumentTemplatePreview({
  docType,
  styleKey,
  branding,
  compact = false,
}: {
  docType: PreviewDocType;
  styleKey: PreviewStyleKey;
  branding: PreviewBrandingProps;
  compact?: boolean;
}) {
  const cfg = STYLE_CONFIG[styleKey];
  const meta = DOC_META[docType];
  const accent = branding.accentOverride && styleKey !== 'basic' && styleKey !== 'tally'
    ? branding.accentOverride
    : cfg.primary;

  const isSolidHeader = styleKey === 'emerald' || styleKey === 'navy';
  const showLogo = Boolean(branding.logoUrl);

  return (
    <div
      className={`bg-white text-[#0F172A] overflow-hidden select-none ${
        cfg.isTally ? 'border-2 border-[#1E293B]' : 'border border-[#CBD5E1] rounded-lg shadow-sm'
      } ${compact ? 'text-[7px] leading-[1.3]' : 'text-[11px] leading-normal rounded-xl shadow-md'}`}
    >
      {/* TOP HEADER */}
      {isSolidHeader ? (
        <div
          className={compact ? 'px-2.5 py-2 flex items-center justify-between gap-2' : 'px-6 py-4 flex items-center justify-between gap-4'}
          style={{ backgroundColor: accent, color: '#FFFFFF' }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {showLogo ? (
              <img
                src={branding.logoUrl}
                alt="Logo"
                className={compact ? 'h-5 w-5 rounded bg-white object-contain p-0.5 shrink-0' : 'h-11 w-11 rounded-lg bg-white object-contain p-1 shrink-0'}
              />
            ) : (
              <div
                className={`rounded bg-white/20 font-bold flex items-center justify-center shrink-0 ${
                  compact ? 'h-5 w-5 text-[8px]' : 'h-11 w-11 text-lg'
                }`}
              >
                {branding.businessName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className={`font-bold truncate ${compact ? 'text-[8px]' : 'text-base'}`}>
                {branding.businessName}
              </p>
              {branding.tagline && (
                <p className={`truncate opacity-90 ${compact ? 'text-[6px]' : 'text-[11px]'}`}>
                  {branding.tagline}
                </p>
              )}
              {!compact && (
                <p className="text-[10px] opacity-80 truncate mt-0.5">
                  GSTIN: {branding.gstin || 'Unregistered'} • {branding.city}, {branding.state} • {branding.phone || '+91 98XXXXXX'}
                </p>
              )}
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className={`font-extrabold tracking-wider ${compact ? 'text-[7.5px]' : 'text-sm'}`}>
              {meta.title}
            </p>
            <p className={`opacity-85 font-mono ${compact ? 'text-[5.5px]' : 'text-[10px]'}`}>
              {meta.number}
            </p>
          </div>
        </div>
      ) : (
        <div
          className={`${compact ? 'px-2.5 py-2' : 'px-6 py-4'} ${
            cfg.isMinimal ? 'border-b border-[#E2E8F0]' : cfg.isTally ? 'border-b-2 border-[#1E293B] bg-[#F8FAFC]' : 'border-b border-[#CBD5E1] bg-[#F1F5F9]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {showLogo && (
                <img
                  src={branding.logoUrl}
                  alt="Logo"
                  className={compact ? 'h-5 w-5 object-contain shrink-0' : 'h-10 w-10 object-contain shrink-0'}
                />
              )}
              <div className="min-w-0">
                <p className={`font-bold truncate ${compact ? 'text-[8px]' : 'text-base'}`} style={{ color: accent }}>
                  {branding.businessName}
                </p>
                {branding.tagline && !compact && (
                  <p className="text-[10px] text-[#475569]">{branding.tagline}</p>
                )}
                {!compact && (
                  <p className="text-[10px] text-[#64748B]">
                    GSTIN: {branding.gstin || 'Unregistered'} • {branding.city}, {branding.state}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className={`font-extrabold tracking-wide ${compact ? 'text-[7px]' : 'text-sm'}`}>{meta.title}</p>
              <p className={`text-[#64748B] font-mono ${compact ? 'text-[5.5px]' : 'text-[10px]'}`}>{meta.number}</p>
            </div>
          </div>
        </div>
      )}

      {/* BODY */}
      <div className={compact ? 'p-2 space-y-1.5' : 'p-6 space-y-4'}>
        {/* Party & Meta Row */}
        <div
          className={`flex items-start justify-between gap-2 ${
            cfg.isSplit ? 'rounded-md p-1.5 border' : cfg.isTally ? 'border border-[#334155] p-1.5' : ''
          }`}
          style={cfg.isSplit ? { backgroundColor: cfg.softBg, borderColor: cfg.border } : undefined}
        >
          <div className="min-w-0">
            <p className={`font-bold uppercase tracking-wider text-[#64748B] ${compact ? 'text-[5px]' : 'text-[9px]'}`}>
              {meta.partyLabel}
            </p>
            <p className={`font-bold text-[#0F172A] truncate ${compact ? 'text-[6.8px]' : 'text-xs'}`}>
              {meta.partyName}
            </p>
            {!compact && <p className="text-[10px] text-[#475569]">{meta.partySub}</p>}
          </div>
          <div className="text-right shrink-0">
            <span
              className={`inline-block font-bold rounded ${compact ? 'px-1 py-0.5 text-[5px]' : 'px-2 py-0.5 text-[9px]'}`}
              style={{ backgroundColor: cfg.badgeBg, color: cfg.badgeText }}
            >
              {meta.copy}
            </span>
            {!compact && <p className="text-[10px] text-[#64748B] mt-1">Date: 31-12-2026</p>}
          </div>
        </div>

        {/* Items Table */}
        <table className={`w-full border-collapse ${cfg.isTally ? 'border border-[#334155]' : ''}`}>
          <thead>
            <tr
              style={{ backgroundColor: cfg.tableHeadBg, color: cfg.tableHeadText }}
              className={cfg.isMinimal ? 'border-b border-[#CBD5E1]' : ''}
            >
              {meta.columns.map((col, idx) => (
                <th
                  key={col}
                  className={`${compact ? 'px-1 py-0.5 text-[5.5px]' : 'px-2.5 py-2 text-[10px]'} font-bold ${
                    idx === 0 ? 'text-left' : idx >= 3 ? 'text-right' : 'text-center'
                  } ${cfg.isTally ? 'border border-[#64748B]' : ''}`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {meta.rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className={
                  cfg.isMinimal
                    ? 'border-b border-[#F1F5F9]'
                    : cfg.isTally
                      ? ''
                      : rIdx % 2 === 1
                        ? 'bg-[#F8FAFC]'
                        : ''
                }
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={`${compact ? 'px-1 py-0.5 text-[5.8px]' : 'px-2.5 py-2 text-[10.5px]'} ${
                      cIdx === 0 ? 'text-left font-medium' : cIdx >= 3 ? 'text-right tabular-nums' : 'text-center text-[#64748B]'
                    } ${cIdx === row.length - 1 ? 'font-semibold text-[#0F172A]' : ''} ${
                      cfg.isTally ? 'border border-[#CBD5E1]' : ''
                    }`}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary Footer */}
        <div className={`flex items-end justify-between gap-2 pt-1 ${cfg.isMinimal ? 'border-t border-[#E2E8F0]' : ''}`}>
          <div className="min-w-0 flex-1">
            {!compact && (
              <>
                <p className="text-[9px] font-bold uppercase text-[#64748B]">Notes / Words</p>
                <p className="text-[10px] text-[#334155] leading-snug">{meta.words}</p>
                {branding.footerNote && (
                  <p className="text-[9px] text-[#64748B] italic mt-1">{branding.footerNote}</p>
                )}
              </>
            )}
            {compact && (
              <p className="text-[5px] text-[#94A3B8] truncate">{branding.footerNote || meta.words}</p>
            )}
          </div>
          <div
            className={`shrink-0 ${compact ? 'w-[48%] p-1 rounded' : 'w-56 p-3 rounded-lg'} ${
              cfg.isTally ? 'border border-[#334155] bg-[#F8FAFC]' : ''
            }`}
            style={
              cfg.isSplit
                ? { backgroundColor: cfg.softBg, border: `1px solid ${cfg.border}` }
                : !cfg.isTally
                  ? { backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }
                  : undefined
            }
          >
            {!compact && (
              <>
                <div className="flex justify-between text-[10px] text-[#475569]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{meta.subtotal}</span>
                </div>
                <div className="flex justify-between text-[10px] text-[#475569] mt-0.5">
                  <span>{meta.taxLabel}</span>
                  <span className="tabular-nums">{meta.taxAmt}</span>
                </div>
              </>
            )}
            <div
              className={`flex justify-between font-extrabold ${
                compact ? 'text-[6px]' : 'text-xs pt-1.5 mt-1.5 border-t border-[#CBD5E1]'
              }`}
              style={{ color: accent }}
            >
              <span>{meta.totalLabel}</span>
              <span className="tabular-nums">{meta.total}</span>
            </div>
          </div>
        </div>

        {/* Signatory */}
        {!compact && (
          <div className="pt-4 flex items-end justify-between border-t border-dashed border-[#CBD5E1] text-[10px] text-[#64748B]">
            <span>Computer-Generated Document • SupplySarthi</span>
            <div className="text-right">
              {branding.signatureUrl && (
                <img src={branding.signatureUrl} alt="Signature" className="h-9 ml-auto object-contain mb-1" />
              )}
              <p className="font-semibold text-[#0F172A]">For {branding.businessName}</p>
              <p className="text-[9px]">Authorized Signatory</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
