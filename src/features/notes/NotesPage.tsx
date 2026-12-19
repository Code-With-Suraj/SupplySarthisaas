import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { MobileDataCard } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { formatDateIN, formatINR } from '@/utils/formatters';
import { toast } from 'sonner';

export function NotesPage() {
  const { session, customers, creditNotes, debitNotes, createCreditNote, createDebitNote, deleteNote } = useAppStore();

  const handleDeleteNote = async (type: 'credit' | 'debit', id: string, number: string) => {
    if (!window.confirm(`Delete ${type === 'credit' ? 'Credit Note' : 'Debit Note'} ${number}? Its ledger entry will also be removed.`)) {
      return;
    }
    const res = await deleteNote(tenantId, type, id);
    if (res.ok) {
      toast.success(`Deleted ${number}`);
    } else {
      toast.error(res.error ?? 'Could not delete note.');
    }
  };
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const tCustomers = customers.filter((c) => c.tenant_id === tenantId);
  const [openType, setOpenType] = useState<'credit' | 'debit' | null>(null);
  const [custId, setCustId] = useState(tCustomers[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('price_difference');
  const [remarks, setRemarks] = useState('');

  const tCredit = creditNotes.filter((c) => c.tenant_id === tenantId);
  const tDebit = debitNotes.filter((d) => d.tenant_id === tenantId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (openType === 'credit') {
      const cn = createCreditNote(tenantId, custId, Number(amount), reason, remarks);
      toast.success(`Credit Note ${cn.credit_note_number} posted to ledger`);
    } else if (openType === 'debit') {
      const dn = createDebitNote(tenantId, custId, Number(amount), reason, remarks);
      toast.success(`Debit Note ${dn.debit_note_number} posted to ledger`);
    }
    setAmount('');
    setRemarks('');
    setOpenType(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Credit Notes & Debit Notes</h1>
          <p className="text-xs text-[#64748B]">Credit notes reduce receivables; Debit notes increase receivables</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => { setReason('freight_adjustment'); setOpenType('debit'); }}>
            <Plus className="w-3.5 h-3.5" /> New Debit Note
          </Button>
          <Button size="sm" onClick={() => { setReason('damaged_goods'); setOpenType('credit'); }}>
            <Plus className="w-3.5 h-3.5" /> New Credit Note
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card className="overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] font-semibold text-sm">Credit Notes ({tCredit.length})</div>
          <div className="md:hidden p-3 space-y-2.5 bg-[#F8FAFC]">
            {tCredit.map((cn) => (
              <MobileDataCard
                key={cn.id}
                title={customers.find((c) => c.id === cn.customer_id)?.business_name ?? 'Customer'}
                subtitle={`${cn.credit_note_number} • ${formatDateIN(cn.note_date)}`}
                amount={formatINR(cn.total_amount)}
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full h-9 text-[#DC2626] border-red-200 hover:bg-red-50"
                    onClick={() => void handleDeleteNote('credit', cn.id, cn.credit_note_number)}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </Button>
                }
              />
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr><th className="px-4 py-2.5">CN #</th><th className="px-4 py-2.5">Customer</th><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5 text-right">Amount</th><th className="px-4 py-2.5 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {tCredit.map((cn) => (
                  <tr key={cn.id}>
                    <td className="px-4 py-2.5 font-mono">{cn.credit_note_number}</td>
                    <td className="px-4 py-2.5">{customers.find((c) => c.id === cn.customer_id)?.business_name}</td>
                    <td className="px-4 py-2.5">{formatDateIN(cn.note_date)}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-[#16A34A] tabular-nums">{formatINR(cn.total_amount)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        aria-label={`Delete credit note ${cn.credit_note_number}`}
                        onClick={() => void handleDeleteNote('credit', cn.id, cn.credit_note_number)}
                        className="inline-flex items-center p-1.5 rounded text-[#DC2626] hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] font-semibold text-sm">Debit Notes ({tDebit.length})</div>
          <div className="md:hidden p-3 space-y-2.5 bg-[#F8FAFC]">
            {tDebit.map((dn) => (
              <MobileDataCard
                key={dn.id}
                title={customers.find((c) => c.id === dn.customer_id)?.business_name ?? 'Customer'}
                subtitle={`${dn.debit_note_number} • ${formatDateIN(dn.note_date)}`}
                amount={formatINR(dn.total_amount)}
                badge={<Badge variant="warning">Posted</Badge>}
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full h-9 text-[#DC2626] border-red-200 hover:bg-red-50"
                    onClick={() => void handleDeleteNote('debit', dn.id, dn.debit_note_number)}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </Button>
                }
              />
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr><th className="px-4 py-2.5">DN #</th><th className="px-4 py-2.5">Customer</th><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5 text-right">Amount</th><th className="px-4 py-2.5 text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {tDebit.map((dn) => (
                  <tr key={dn.id}>
                    <td className="px-4 py-2.5 font-mono">{dn.debit_note_number}</td>
                    <td className="px-4 py-2.5">{customers.find((c) => c.id === dn.customer_id)?.business_name}</td>
                    <td className="px-4 py-2.5">{formatDateIN(dn.note_date)}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-[#D97706] tabular-nums">{formatINR(dn.total_amount)} <Badge variant="warning" className="ml-1">Posted</Badge></td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        aria-label={`Delete debit note ${dn.debit_note_number}`}
                        onClick={() => void handleDeleteNote('debit', dn.id, dn.debit_note_number)}
                        className="inline-flex items-center p-1.5 rounded text-[#DC2626] hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Modal open={Boolean(openType)} onClose={() => setOpenType(null)} title={openType === 'credit' ? 'Create Credit Note' : 'Create Debit Note'}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label>Customer</Label>
            <Select value={custId} onChange={(e) => setCustId(e.target.value)}>
              {tCustomers.map((c) => <option key={c.id} value={c.id}>{c.business_name}</option>)}
            </Select>
          </div>
          <div><Label>Amount (₹)</Label><Input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
          <div><Label>Reason</Label><Input required value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          <div><Label>Remarks</Label><Input value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setOpenType(null)}>Cancel</Button>
            <Button type="submit">Post Note</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

