import React, { useMemo, useState } from 'react';
import { Check, MessageSquareWarning, ShieldCheck, X } from 'lucide-react';
import { Badge, Button, Card, Input, Label, Modal } from '@/components/ui/primitives';
import { MobileDataCard, MobileStatusBadge } from '@/components/mobile';
import { useAppStore } from '@/services/engine';
import { Issue } from '@/types/database';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { toast } from 'sonner';

export function ComplaintsPage() {
  const { session, issues, customers, approveComplaint, rejectComplaint } = useAppStore();
  const tenantId = session?.activeTenantId ?? 'ten-fresh-basket';

  const tIssues = issues.filter((i) => i.tenant_id === tenantId);
  const [activeIssue, setActiveIssue] = useState<Issue | null>(null);
  const [qtyMap, setQtyMap] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState('');

  const openReview = (iss: Issue) => {
    const m: Record<string, string> = {};
    iss.items.forEach((it) => {
      m[it.id] = String(it.claimed_qty);
    });
    setQtyMap(m);
    setRemarks('Approved for credit adjustment');
    setActiveIssue(iss);
  };

  const reviewTotals = useMemo(() => {
    if (!activeIssue) return { sub: 0, tax: 0, total: 0, cgst: 0, sgst: 0, igst: 0 };
    let sub = 0;
    let tax = 0;
    for (const it of activeIssue.items) {
      const q = Math.max(0, Number(qtyMap[it.id]) || 0);
      const ls = Math.round(q * it.unit_rate * 100) / 100;
      const lt = Math.round(ls * (it.gst_rate_pct / 100) * 100) / 100;
      sub = Math.round((sub + ls) * 100) / 100;
      tax = Math.round((tax + lt) * 100) / 100;
    }
    const isInter = Boolean(activeIssue.is_inter_state);
    const cgst = isInter ? 0 : Math.round((tax / 2) * 100) / 100;
    const sgst = isInter ? 0 : Math.round((tax - cgst) * 100) / 100;
    const igst = isInter ? tax : 0;
    return { sub, tax, cgst, sgst, igst, total: Math.round((sub + tax) * 100) / 100 };
  }, [activeIssue, qtyMap]);

  const handleApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIssue) return;
    const res = approveComplaint({
      tenantId,
      issueId: activeIssue.id,
      approvedItems: activeIssue.items.map((it) => ({ item_id: it.id, approved_qty: Number(qtyMap[it.id]) || 0 })),
      remarks,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(`Complaint approved & Credit Note ${res.creditNote?.credit_note_number} posted to ledger!`);
    setActiveIssue(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Customer Complaints &amp; Claims</h1>
        <p className="text-xs text-[#64748B]">Review order-linked issues and standalone Sec 34 supplier claims; approval auto-posts a GST Credit Note</p>
      </div>

      {/* Mobile Complaint Cards */}
      <div className="md:hidden space-y-3">
        {tIssues.map((iss) => {
          const cust = customers.find((c) => c.id === iss.customer_id);
          const isStandalone = iss.issue_type === 'standalone' || !iss.order_id;
          return (
            <MobileDataCard
              key={iss.id}
              title={cust?.business_name ?? 'Customer'}
              subtitle={`${iss.issue_number} • ${isStandalone ? (iss.reference_invoice_number ? `Inv ${iss.reference_invoice_number}` : 'Standalone Sec 34') : iss.order_number}`}
              badge={<MobileStatusBadge status={iss.status} />}
              amount={formatINR(iss.approved_credit_amount || iss.claimed_total_amount || 0)}
              amountLabel={iss.approved_credit_amount > 0 ? 'Credit' : 'Claimed'}
              fields={[
                { label: 'Type', value: isStandalone ? 'Standalone (Sec 34)' : iss.category.replace(/_/g, ' ') },
                { label: 'Date', value: formatDateIN(iss.created_at) },
              ]}
              actions={
                ['open', 'under_review', 'information_required'].includes(iss.status) ? (
                  <Button size="sm" className="w-full h-9" onClick={() => openReview(iss)}>
                    <MessageSquareWarning className="w-3.5 h-3.5" /> Review Complaint
                  </Button>
                ) : undefined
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
                <th className="px-4 py-3 font-semibold">Issue #</th>
                <th className="px-4 py-3 font-semibold">Customer &amp; Reference</th>
                <th className="px-4 py-3 font-semibold">Type / Reason</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold text-right">Claim / Credit</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tIssues.map((iss) => {
                const cust = customers.find((c) => c.id === iss.customer_id);
                const isStandalone = iss.issue_type === 'standalone' || !iss.order_id;
                return (
                  <tr key={iss.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium">{iss.issue_number}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{cust?.business_name}</span>
                      <span className="block text-[10px] text-[#64748B]">
                        {isStandalone
                          ? iss.reference_invoice_number
                            ? `Ref Inv: ${iss.reference_invoice_number}`
                            : 'Standalone Claim (No Order)'
                          : `Order: ${iss.order_number ?? '—'}`}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <Badge variant={isStandalone ? 'info' : 'neutral'} className="w-fit text-[9px]">
                          {isStandalone ? 'Standalone Sec 34' : 'Order-Linked'}
                        </Badge>
                        <span className="capitalize text-[11px] text-[#475569]">
                          {(iss.accounting_reason_code ?? iss.category).replace(/_/g, ' ')}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">{formatDateIN(iss.created_at)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatINR(iss.approved_credit_amount || iss.claimed_total_amount || 0)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={iss.status === 'approved' ? 'success' : iss.status === 'partially_approved' ? 'info' : iss.status === 'rejected' ? 'danger' : 'warning'}>
                        {iss.status.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {['open', 'under_review', 'information_required'].includes(iss.status) ? (
                        <Button size="sm" onClick={() => openReview(iss)}>
                          <MessageSquareWarning className="w-3.5 h-3.5" /> Review
                        </Button>
                      ) : (
                        <span className="text-[#64748B]">Closed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={Boolean(activeIssue)} onClose={() => setActiveIssue(null)} title={`Review Complaint — ${activeIssue?.issue_number}`} maxWidth="max-w-2xl">
        {activeIssue && (
          <form onSubmit={handleApprove} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs">
              <div>
                <p className="font-semibold text-[#0F172A]">
                  {customers.find((c) => c.id === activeIssue.customer_id)?.business_name}
                </p>
                <p className="text-[11px] text-[#64748B]">
                  {activeIssue.issue_type === 'standalone' || !activeIssue.order_id
                    ? `Standalone Sec 34 Claim${activeIssue.reference_invoice_number ? ` • Ref Inv: ${activeIssue.reference_invoice_number}` : ''}`
                    : `Order: ${activeIssue.order_number ?? '—'}`}
                  {activeIssue.reference_invoice_date ? ` (${formatDateIN(activeIssue.reference_invoice_date)})` : ''}
                </p>
              </div>
              {activeIssue.accounting_reason_code && (
                <Badge variant="info" className="text-[10px]">
                  {activeIssue.accounting_reason_code.replace(/_/g, ' ')}
                </Badge>
              )}
            </div>

            <p className="text-xs text-[#475569] bg-white p-3 rounded-lg border border-[#E2E8F0]">{activeIssue.description}</p>
            {activeIssue.evidence_urls.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {activeIssue.evidence_urls.map((u, i) => (
                  <img key={i} src={u} alt="Evidence" className="w-20 h-20 object-cover rounded-lg border border-[#E2E8F0]" />
                ))}
              </div>
            )}
            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">Product / Description</th>
                    <th className="px-3 py-2 text-right">Claimed</th>
                    <th className="px-3 py-2 text-right">Approve Qty</th>
                    <th className="px-3 py-2 text-right">Rate</th>
                    <th className="px-3 py-2 text-right">GST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {activeIssue.items.map((it) => (
                    <tr key={it.id}>
                      <td className="px-3 py-2">
                        <p className="font-medium text-[#0F172A]">{it.product_name}</p>
                        {it.hsn_sac_code && <p className="text-[10px] text-[#64748B]">HSN/SAC: {it.hsn_sac_code}</p>}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatQty(it.claimed_qty)} {it.unit_code ?? ''}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max={it.claimed_qty}
                          value={qtyMap[it.id] ?? '0'}
                          onChange={(e) => setQtyMap({ ...qtyMap, [it.id]: e.target.value })}
                          className="w-20 h-7 px-2 text-right border border-[#E2E8F0] rounded text-xs"
                        />
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatINR(it.unit_rate)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{it.gst_rate_pct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-[#14532D] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                <span>
                  Taxable: <strong>{formatINR(reviewTotals.sub)}</strong>
                  {activeIssue.is_inter_state
                    ? ` • IGST: ${formatINR(reviewTotals.igst)}`
                    : ` • CGST: ${formatINR(reviewTotals.cgst)} • SGST: ${formatINR(reviewTotals.sgst)}`}
                </span>
              </div>
              <div className="font-bold text-[#15803D] text-sm tabular-nums">
                Credit Note: {formatINR(reviewTotals.total)}
              </div>
            </div>

            <div><Label>Supplier Remarks</Label><Input value={remarks} onChange={(e) => setRemarks(e.target.value)} required /></div>
            <div className="flex justify-between pt-3 border-t border-[#E2E8F0]">
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  rejectComplaint(tenantId, activeIssue.id, remarks || 'Rejected after inspection');
                  toast.info('Complaint rejected');
                  setActiveIssue(null);
                }}
              >
                <X className="w-3.5 h-3.5" /> Reject
              </Button>
              <Button type="submit" disabled={reviewTotals.total <= 0}>
                <Check className="w-3.5 h-3.5" /> Approve &amp; Issue Credit Note
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

