import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck, FileDown, Plus, RotateCcw } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { DEFAULT_PAGE_SIZE, Pagination, paginateSlice } from '@/components/ui/Pagination';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { Payment } from '@/types/database';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { downloadPaymentReceiptPDF } from '@/services/documents';
import { toast } from 'sonner';

export function PaymentsPage() {
  const { session, payments, customers, tenants, recordPayment, reversePayment } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';
  const tenant = tenants.find((t) => t.id === tenantId)!;

  const [open, setOpen] = useState(false);
  const tCustomers = customers.filter((c) => c.tenant_id === tenantId);
  const [custId, setCustId] = useState(tCustomers[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<Payment['payment_mode']>('upi');
  const [refNo, setRefNo] = useState('');
  const [bankName, setBankName] = useState('');
  const [chequeDate, setChequeDate] = useState(new Date().toISOString().slice(0, 10));
  const [chequeBranch, setChequeBranch] = useState('');
  const [chequeStatus, setChequeStatus] = useState<NonNullable<Payment['cheque_status']>>('in_hand');
  const [remarks, setRemarks] = useState('');

  const tPayments = useMemo(() => payments.filter((p) => p.tenant_id === tenantId), [payments, tenantId]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const pagedPayments = useMemo(() => paginateSlice(tPayments, page, pageSize), [tPayments, page, pageSize]);

  const handleRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordPayment({
      tenantId,
      customerId: custId,
      amount: Number(amount),
      paymentMode: mode,
      paymentDate: new Date().toISOString().slice(0, 10),
      referenceNumber: refNo || undefined,
      bankName: mode === 'cheque' ? bankName || undefined : undefined,
      remarks: remarks || undefined,
      ...(mode === 'cheque'
        ? {
            chequeNumber: refNo || undefined,
            chequeDate,
            chequeBranch: chequeBranch || undefined,
            chequeStatus,
          }
        : {}),
      idempotencyKey: `pay_${Date.now()}`,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Payment ${res.payment?.receipt_number} recorded (FIFO allocated)`);
    setAmount('');
    setRefNo('');
    setBankName('');
    setChequeBranch('');
    setChequeStatus('in_hand');
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Payment Management</h1>
          <p className="text-xs text-[#64748B]">Record receipts, auto-settle oldest invoices, and handle reversals</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/app/cheques">
            <Button size="sm" variant="outline">
              <FileCheck className="w-3.5 h-3.5" /> Cheque Tracking
            </Button>
          </Link>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="w-3.5 h-3.5" /> Record Payment
          </Button>
        </div>
      </div>

      {/* Mobile Data Cards */}
      <div className="md:hidden space-y-3">
        {pagedPayments.map((p) => {
          const cust = customers.find((c) => c.id === p.customer_id)!;
          return (
            <MobileDataCard
              key={p.id}
              title={cust?.business_name ?? 'Customer'}
              subtitle={`${p.receipt_number} • ${formatDateIN(p.payment_date)}`}
              badge={<MobileStatusBadge status={p.status} />}
              amount={formatINR(p.amount)}
              fields={[
                { label: 'Mode', value: p.payment_mode.replace('_', ' ').toUpperCase() },
                { label: 'Reference', value: p.reference_number || '—' },
              ]}
              actions={
                <>
                  <Button size="sm" variant="outline" className="flex-1 h-9" onClick={() => downloadPaymentReceiptPDF({ payment: p, tenant, customer: cust })}>
                    <FileDown className="w-3.5 h-3.5" /> Receipt PDF
                  </Button>
                  {p.status === 'posted' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-9 text-[#DC2626] border-red-200 hover:bg-red-50"
                      onClick={() => {
                        const r = reversePayment(tenantId, p.id, 'Cheque / UTR bounced');
                        if (r.ok) toast.info(`Payment ${p.receipt_number} reversed on ledger`);
                      }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reverse
                    </Button>
                  )}
                </>
              }
            />
          );
        })}
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Receipt #</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Mode / Ref</th>
                <th className="px-4 py-3 font-semibold text-right">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedPayments.map((p) => {
                const cust = customers.find((c) => c.id === p.customer_id)!;
                return (
                  <tr key={p.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium">{p.receipt_number}</td>
                    <td className="px-4 py-3">{formatDateIN(p.payment_date)}</td>
                    <td className="px-4 py-3 font-medium">{cust?.business_name}</td>
                    <td className="px-4 py-3 uppercase">{p.payment_mode} <span className="text-[#64748B]">{p.reference_number}</span></td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-[#15803D]">{formatINR(p.amount)}</td>
                    <td className="px-4 py-3"><Badge variant={p.status === 'posted' ? 'success' : 'danger'}>{p.status}</Badge></td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Button size="sm" variant="outline" onClick={() => downloadPaymentReceiptPDF({ payment: p, tenant, customer: cust })}>
                        <FileDown className="w-3.5 h-3.5" /> Receipt
                      </Button>
                      {p.status === 'posted' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            const r = reversePayment(tenantId, p.id, 'Cheque / UTR bounced');
                            if (r.ok) toast.info(`Payment ${p.receipt_number} reversed on ledger`);
                          }}
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#DC2626]" />
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={tPayments.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Record Customer Payment">
        <form onSubmit={handleRecord} className="space-y-3">
          <div>
            <Label>Customer</Label>
            <Select value={custId} onChange={(e) => setCustId(e.target.value)}>
              {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Amount (₹)</Label><Input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            <div>
              <Label>Payment Mode</Label>
              <Select value={mode} onChange={(e) => setMode(e.target.value as Payment['payment_mode'])}>
                <option value="upi">UPI</option>
                <option value="neft">NEFT</option>
                <option value="rtgs">RTGS</option>
                <option value="imps">IMPS</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="cheque">Cheque</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>{mode === 'cheque' ? 'Cheque Number *' : 'Reference / UTR Number'}</Label>
            <Input
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
              placeholder={mode === 'cheque' ? 'e.g. 004512' : 'UTR123456789'}
              required={mode === 'cheque'}
            />
          </div>
          {mode === 'cheque' && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 space-y-2.5">
              <p className="text-[11px] font-semibold text-[#15803D]">Cheque &amp; PDC Details (Tracked in Cheque Register)</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label>Cheque Date</Label>
                  <Input type="date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} />
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={chequeStatus} onChange={(e) => setChequeStatus(e.target.value as NonNullable<Payment['cheque_status']>)}>
                    <option value="in_hand">In Hand</option>
                    <option value="deposited">Deposited</option>
                    <option value="cleared">Cleared</option>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <Label>Bank Name</Label>
                  <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="HDFC Bank" />
                </div>
                <div>
                  <Label>Branch</Label>
                  <Input value={chequeBranch} onChange={(e) => setChequeBranch(e.target.value)} placeholder="Noida Sec 18" />
                </div>
              </div>
            </div>
          )}
          <div><Label>Remarks</Label><Input value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Post Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

