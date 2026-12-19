import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Plus, RotateCcw, Wallet } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatINR, round2, sanitizeSpreadsheetCell } from '@/utils/formatters';
import { VendorPayment } from '@/types/database';
import { toast } from 'sonner';

const CREDIT_REASONS = [
  'Damaged / Spoiled Goods',
  'Purchase Return',
  'Short Quantity Received',
  'Rate Difference (Claim)',
  'Quality Deduction',
  'Other Credit Adjustment',
];

const DEBIT_REASONS = [
  'Freight / Transport Charges',
  'Loading / Unloading Charges',
  'Packaging / Crate Charges',
  'Rate Revision (Additional)',
  'Mandi Cess / Extra Fee',
  'Other Debit Adjustment',
];

export function computeVendorBalance(
  entries: { vendor_id: string; debit: number; credit: number }[],
  vendorId: string
): number {
  return round2(
    entries
      .filter((e) => e.vendor_id === vendorId)
      .reduce((acc, e) => acc + e.credit - e.debit, 0)
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Vendor Payments Panel                                                   */
/* -------------------------------------------------------------------------- */
export function VendorPaymentsPanel({ tenantId, search }: { tenantId: string; search: string }) {
  const { vendors, purchaseOrders, vendorPayments, vendorLedgerEntries, recordVendorPayment, reverseVendorPayment } =
    useAppStore();

  const tVendors = useMemo(() => vendors.filter((v) => v.tenant_id === tenantId), [vendors, tenantId]);
  const tPOs = useMemo(() => purchaseOrders.filter((p) => p.tenant_id === tenantId), [purchaseOrders, tenantId]);
  const tLedger = useMemo(() => vendorLedgerEntries.filter((l) => l.tenant_id === tenantId), [vendorLedgerEntries, tenantId]);
  const tPayments = useMemo(
    () =>
      vendorPayments
        .filter((p) => p.tenant_id === tenantId)
        .filter((p) => {
          const vName = tVendors.find((v) => v.id === p.vendor_id)?.business_name ?? '';
          return `${p.voucher_number} ${vName} ${p.reference_number ?? ''} ${p.payment_mode}`
            .toLowerCase()
            .includes(search.toLowerCase());
        }),
    [vendorPayments, tenantId, tVendors, search]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [vendorId, setVendorId] = useState(tVendors[0]?.id ?? '');
  const [poId, setPoId] = useState('');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [mode, setMode] = useState<VendorPayment['payment_mode']>('neft');
  const [amount, setAmount] = useState('');
  const [refNo, setRefNo] = useState('');
  const [bankName, setBankName] = useState('');
  const [remarks, setRemarks] = useState('');

  const [reverseTarget, setReverseTarget] = useState<VendorPayment | null>(null);
  const [reverseReason, setReverseReason] = useState('');

  const selectedVendorPOs = tPOs.filter((p) => p.vendor_id === vendorId && p.status !== 'cancelled');
  const selectedBalance = vendorId ? computeVendorBalance(tLedger, vendorId) : 0;

  const openModal = () => {
    setVendorId(tVendors[0]?.id ?? '');
    setPoId('');
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setMode('neft');
    setAmount('');
    setRefNo('');
    setBankName('');
    setRemarks('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordVendorPayment({
      tenantId,
      vendorId,
      poId: poId || undefined,
      amount: Number(amount) || 0,
      paymentMode: mode,
      paymentDate,
      referenceNumber: refNo,
      bankName,
      remarks,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Payment ${res.payment?.voucher_number} recorded & posted to vendor ledger`);
    setModalOpen(false);
  };

  const handleReverse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTarget) return;
    const res = reverseVendorPayment(tenantId, reverseTarget.id, reverseReason);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Reversed ${reverseTarget.voucher_number}`);
    setReverseTarget(null);
    setReverseReason('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[#64748B]">Track payouts to mandis & vendors — auto-updates Vendor Ledger</p>
        <Button size="sm" onClick={openModal} disabled={tVendors.length === 0}>
          <Wallet className="w-3.5 h-3.5" /> Record Vendor Payment
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Voucher #</th>
                <th className="px-4 py-3 font-semibold">Vendor</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Mode</th>
                <th className="px-4 py-3 font-semibold">Reference / Bank</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tPayments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No vendor payments recorded yet.
                  </td>
                </tr>
              ) : (
                tPayments.map((p) => {
                  const vendor = tVendors.find((v) => v.id === p.vendor_id);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">{p.voucher_number}</td>
                      <td className="px-4 py-3 font-medium">{vendor?.business_name ?? 'Vendor'}</td>
                      <td className="px-4 py-3">{formatDateIN(p.payment_date)}</td>
                      <td className="px-4 py-3 uppercase text-[11px] font-medium">{p.payment_mode.replace('_', ' ')}</td>
                      <td className="px-4 py-3 text-[#475569]">
                        <span className="font-mono">{p.reference_number || '—'}</span>
                        {p.bank_name && <span className="block text-[11px] text-[#64748B]">{p.bank_name}</span>}
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-[#15803D]">{formatINR(p.amount)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={p.status === 'posted' ? 'success' : 'danger'}>{p.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status === 'posted' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setReverseTarget(p);
                              setReverseReason('');
                            }}
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Reverse
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Record Vendor Payment Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Vendor Payment" maxWidth="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label>Vendor *</Label>
            <Select required value={vendorId} onChange={(e) => { setVendorId(e.target.value); setPoId(''); }}>
              {tVendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.business_name} ({v.vendor_code})
                </option>
              ))}
            </Select>
            <p className="text-[11px] mt-1 text-[#64748B]">
              Current Balance:{' '}
              <strong className={selectedBalance > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}>
                {formatINR(Math.abs(selectedBalance))} {selectedBalance >= 0 ? 'Cr (Payable)' : 'Dr (Advance)'}
              </strong>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Payment Date *</Label>
              <Input type="date" required value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
            </div>
            <div>
              <Label>Payment Mode *</Label>
              <Select value={mode} onChange={(e) => setMode(e.target.value as VendorPayment['payment_mode'])}>
                <option value="neft">NEFT</option>
                <option value="rtgs">RTGS</option>
                <option value="imps">IMPS</option>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
                <option value="other">Other</option>
              </Select>
            </div>
            <div>
              <Label>Amount (₹) *</Label>
              <Input type="number" min={0.01} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <Label>Link PO (Optional)</Label>
              <Select value={poId} onChange={(e) => setPoId(e.target.value)}>
                <option value="">On Account / General</option>
                {selectedVendorPOs.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.po_number} ({formatINR(po.grand_total)})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>UTR / Reference #</Label>
              <Input value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="NEFT / UPI ref" />
            </div>
            <div>
              <Label>Bank Name</Label>
              <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="HDFC Bank" />
            </div>
          </div>
          <div>
            <Label>Remarks</Label>
            <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Part payment / settlement note" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Post Payment</Button>
          </div>
        </form>
      </Modal>

      {/* Reverse Payment Modal */}
      <Modal open={Boolean(reverseTarget)} onClose={() => setReverseTarget(null)} title={`Reverse ${reverseTarget?.voucher_number ?? ''}`} maxWidth="max-w-md">
        <form onSubmit={handleReverse} className="space-y-3">
          <p className="text-xs text-[#64748B]">
            This will mark the payment as reversed and post a compensating Credit (Cr) entry in the Vendor Ledger for{' '}
            <strong>{formatINR(reverseTarget?.amount ?? 0)}</strong>.
          </p>
          <div>
            <Label>Reversal Reason *</Label>
            <Input required value={reverseReason} onChange={(e) => setReverseReason(e.target.value)} placeholder="e.g. Cheque bounced / Wrong vendor" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setReverseTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger">Confirm Reversal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Vendor Ledger Panel                                                     */
/* -------------------------------------------------------------------------- */
export function VendorLedgerPanel({ tenantId }: { tenantId: string }) {
  const { vendors, vendorLedgerEntries } = useAppStore();
  const tVendors = useMemo(() => vendors.filter((v) => v.tenant_id === tenantId), [vendors, tenantId]);
  const [selectedVendorId, setSelectedVendorId] = useState(tVendors[0]?.id ?? '');

  const rowsWithBalance = useMemo(() => {
    const filtered = vendorLedgerEntries
      .filter((e) => e.tenant_id === tenantId && (selectedVendorId ? e.vendor_id === selectedVendorId : true))
      .sort((a, b) => a.entry_date.localeCompare(b.entry_date) || a.created_at.localeCompare(b.created_at));

    let running = 0;
    return filtered.map((e) => {
      running = round2(running + e.credit - e.debit);
      return { ...e, runningBalance: running };
    });
  }, [vendorLedgerEntries, tenantId, selectedVendorId]);

  const totalCredit = round2(rowsWithBalance.reduce((s, r) => s + r.credit, 0));
  const totalDebit = round2(rowsWithBalance.reduce((s, r) => s + r.debit, 0));
  const closingBalance = round2(totalCredit - totalDebit);

  const exportCSV = () => {
    const header = ['Date', 'Voucher #', 'Type', 'Particulars', 'Debit (Dr)', 'Credit (Cr)', 'Balance', 'Dr/Cr'];
    const lines = [
      header.join(','),
      ...rowsWithBalance.map((r) =>
        [
          formatDateIN(r.entry_date),
          r.doc_number,
          r.doc_type.replace('_', ' '),
          r.particulars,
          r.debit.toFixed(2),
          r.credit.toFixed(2),
          Math.abs(r.runningBalance).toFixed(2),
          r.runningBalance >= 0 ? 'Cr' : 'Dr',
        ]
          .map((v) => `"${String(sanitizeSpreadsheetCell(v)).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vendor-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Vendor ledger exported to CSV');
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:w-72">
          <Label>Select Vendor</Label>
          <Select value={selectedVendorId} onChange={(e) => setSelectedVendorId(e.target.value)}>
            <option value="">All Vendors (Combined Payable)</option>
            {tVendors.map((v) => (
              <option key={v.id} value={v.id}>
                {v.business_name} ({v.vendor_code})
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <p className="text-[#64748B]">Total Purchases / Debit Notes (Cr)</p>
            <p className="font-bold tabular-nums text-[#0F172A]">{formatINR(totalCredit)}</p>
          </div>
          <div>
            <p className="text-[#64748B]">Total Paid / Credit Notes (Dr)</p>
            <p className="font-bold tabular-nums text-[#15803D]">{formatINR(totalDebit)}</p>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
            <p className="text-[#64748B] text-[10px]">Net Balance</p>
            <p className={`font-bold tabular-nums ${closingBalance > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>
              {formatINR(Math.abs(closingBalance))} {closingBalance >= 0 ? 'Cr (Payable)' : 'Dr (Advance)'}
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={exportCSV}>
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Voucher #</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Particulars</th>
                <th className="px-4 py-3 font-semibold text-right">Debit (Dr)</th>
                <th className="px-4 py-3 font-semibold text-right">Credit (Cr)</th>
                <th className="px-4 py-3 font-semibold text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {rowsWithBalance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#64748B]">
                    No ledger entries yet for this vendor.
                  </td>
                </tr>
              ) : (
                rowsWithBalance.map((r) => (
                  <tr key={r.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 whitespace-nowrap">{formatDateIN(r.entry_date)}</td>
                    <td className="px-4 py-3 font-mono font-medium">{r.doc_number}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          r.doc_type === 'payment' || r.doc_type === 'credit_note'
                            ? 'success'
                            : r.doc_type === 'reversal'
                              ? 'danger'
                              : 'info'
                        }
                      >
                        {r.doc_type.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[#334155]">{r.particulars}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#15803D] font-medium">
                      {r.debit > 0 ? formatINR(r.debit) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#0F172A] font-medium">
                      {r.credit > 0 ? formatINR(r.credit) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-bold">
                      {formatINR(Math.abs(r.runningBalance))}{' '}
                      <span className={r.runningBalance >= 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}>
                        {r.runningBalance >= 0 ? 'Cr' : 'Dr'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Vendor Credit & Debit Notes Panel                                       */
/* -------------------------------------------------------------------------- */
export function VendorNotesPanel({ tenantId, search }: { tenantId: string; search: string }) {
  const { vendors, purchaseOrders, vendorCreditNotes, vendorDebitNotes, createVendorCreditNote, createVendorDebitNote } =
    useAppStore();

  const tVendors = useMemo(() => vendors.filter((v) => v.tenant_id === tenantId), [vendors, tenantId]);
  const tPOs = useMemo(() => purchaseOrders.filter((p) => p.tenant_id === tenantId), [purchaseOrders, tenantId]);

  const combinedNotes = useMemo(() => {
    const cn = vendorCreditNotes
      .filter((n) => n.tenant_id === tenantId)
      .map((n) => ({ ...n, kind: 'credit' as const }));
    const dn = vendorDebitNotes
      .filter((n) => n.tenant_id === tenantId)
      .map((n) => ({ ...n, kind: 'debit' as const }));
    return [...cn, ...dn]
      .sort((a, b) => b.note_date.localeCompare(a.note_date))
      .filter((n) => {
        const vName = tVendors.find((v) => v.id === n.vendor_id)?.business_name ?? '';
        return `${n.note_number} ${vName} ${n.reason} ${n.remarks ?? ''}`.toLowerCase().includes(search.toLowerCase());
      });
  }, [vendorCreditNotes, vendorDebitNotes, tenantId, tVendors, search]);

  const [modalKind, setModalKind] = useState<'credit' | 'debit' | null>(null);
  const [vendorId, setVendorId] = useState(tVendors[0]?.id ?? '');
  const [poId, setPoId] = useState('');
  const [noteDate, setNoteDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState(CREDIT_REASONS[0]);
  const [subtotal, setSubtotal] = useState('');
  const [tax, setTax] = useState('0');
  const [remarks, setRemarks] = useState('');

  const openNoteModal = (kind: 'credit' | 'debit') => {
    setModalKind(kind);
    setVendorId(tVendors[0]?.id ?? '');
    setPoId('');
    setNoteDate(new Date().toISOString().slice(0, 10));
    setReason(kind === 'credit' ? CREDIT_REASONS[0] : DEBIT_REASONS[0]);
    setSubtotal('');
    setTax('0');
    setRemarks('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalKind) return;
    const payload = {
      tenantId,
      vendorId,
      poId: poId || undefined,
      noteDate,
      reason,
      subtotalAmount: Number(subtotal) || 0,
      taxAmount: Number(tax) || 0,
      remarks,
    };
    const res = modalKind === 'credit' ? createVendorCreditNote(payload) : createVendorDebitNote(payload);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(
      `Vendor ${modalKind === 'credit' ? 'Credit Note' : 'Debit Note'} ${res.note?.note_number} posted to ledger`
    );
    setModalKind(null);
  };

  const vendorPOs = tPOs.filter((p) => p.vendor_id === vendorId && p.status !== 'cancelled');
  const previewTotal = round2((Number(subtotal) || 0) + (Number(tax) || 0));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#64748B]">
          <strong>Credit Note (Dr):</strong> reduces vendor payable • <strong>Debit Note (Cr):</strong> increases vendor payable
        </p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => openNoteModal('debit')} disabled={tVendors.length === 0}>
            <Plus className="w-3.5 h-3.5" /> Vendor Debit Note
          </Button>
          <Button size="sm" onClick={() => openNoteModal('credit')} disabled={tVendors.length === 0}>
            <FileSpreadsheet className="w-3.5 h-3.5" /> Vendor Credit Note
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Note #</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Vendor</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Reason & Remarks</th>
                <th className="px-4 py-3 font-semibold text-right">Taxable</th>
                <th className="px-4 py-3 font-semibold text-right">GST</th>
                <th className="px-4 py-3 font-semibold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {combinedNotes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#64748B]">
                    No vendor credit or debit notes recorded yet.
                  </td>
                </tr>
              ) : (
                combinedNotes.map((n) => {
                  const vendor = tVendors.find((v) => v.id === n.vendor_id);
                  return (
                    <tr key={n.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">{n.note_number}</td>
                      <td className="px-4 py-3">
                        <Badge variant={n.kind === 'credit' ? 'success' : 'warning'}>
                          {n.kind === 'credit' ? 'Credit Note (Dr)' : 'Debit Note (Cr)'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-medium">{vendor?.business_name ?? 'Vendor'}</td>
                      <td className="px-4 py-3">{formatDateIN(n.note_date)}</td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[#0F172A]">{n.reason}</span>
                        {n.remarks && <span className="block text-[11px] text-[#64748B]">{n.remarks}</span>}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatINR(n.subtotal_amount)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#64748B]">{formatINR(n.tax_amount)}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">{formatINR(n.total_amount)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create Credit / Debit Note Modal */}
      <Modal
        open={Boolean(modalKind)}
        onClose={() => setModalKind(null)}
        title={modalKind === 'credit' ? 'Create Vendor Credit Note (Reduces Payable)' : 'Create Vendor Debit Note (Increases Payable)'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label>Vendor *</Label>
            <Select required value={vendorId} onChange={(e) => { setVendorId(e.target.value); setPoId(''); }}>
              {tVendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.business_name} ({v.vendor_code})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Note Date *</Label>
              <Input type="date" required value={noteDate} onChange={(e) => setNoteDate(e.target.value)} />
            </div>
            <div>
              <Label>Link PO (Optional)</Label>
              <Select value={poId} onChange={(e) => setPoId(e.target.value)}>
                <option value="">General Adjustment</option>
                {vendorPOs.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.po_number}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>Reason *</Label>
            <Select value={reason} onChange={(e) => setReason(e.target.value)}>
              {(modalKind === 'credit' ? CREDIT_REASONS : DEBIT_REASONS).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Taxable Amount (₹) *</Label>
              <Input type="number" min={0.01} step="0.01" required value={subtotal} onChange={(e) => setSubtotal(e.target.value)} />
            </div>
            <div>
              <Label>GST Amount (₹)</Label>
              <Input type="number" min={0} step="0.01" value={tax} onChange={(e) => setTax(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Remarks</Label>
            <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Details of return / claim / charge" />
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between items-center text-xs">
            <span className="text-[#64748B]">
              Total {modalKind === 'credit' ? 'Credit Note (Dr)' : 'Debit Note (Cr)'}
            </span>
            <span className="text-sm font-bold text-[#0F172A] tabular-nums">{formatINR(previewTotal)}</span>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setModalKind(null)}>Cancel</Button>
            <Button type="submit">Post {modalKind === 'credit' ? 'Credit Note' : 'Debit Note'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

