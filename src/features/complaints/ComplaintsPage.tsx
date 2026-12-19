import React, { useState } from 'react';
import { Check, MessageSquareWarning, X } from 'lucide-react';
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
    toast.success(`Complaint approved & Credit Note ${res.creditNote?.credit_note_number} posted!`);
    setActiveIssue(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F172A]">Customer Complaints</h1>
        <p className="text-xs text-[#64748B]">Review evidence, approve eligible quantities, and issue atomic credit notes</p>
      </div>

      {/* Mobile Complaint Cards */}
      <div className="md:hidden space-y-3">
        {tIssues.map((iss) => {
          const cust = customers.find((c) => c.id === iss.customer_id);
          return (
            <MobileDataCard
              key={iss.id}
              title={cust?.business_name ?? 'Customer'}
              subtitle={`${iss.issue_number} • ${iss.order_number}`}
              badge={<MobileStatusBadge status={iss.status} />}
              amount={formatINR(iss.approved_credit_amount)}
              amountLabel="Credit"
              fields={[
                { label: 'Category', value: iss.category.replace('_', ' ') },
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
                <th className="px-4 py-3 font-semibold">Customer & Order</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold text-right">Approved Credit</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {tIssues.map((iss) => {
                const cust = customers.find((c) => c.id === iss.customer_id);
                return (
                  <tr key={iss.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 font-mono font-medium">{iss.issue_number}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium">{cust?.business_name}</span>
                      <span className="block text-[10px] text-[#64748B]">{iss.order_number}</span>
                    </td>
                    <td className="px-4 py-3 capitalize">{iss.category.replace('_', ' ')}</td>
                    <td className="px-4 py-3">{formatDateIN(iss.created_at)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(iss.approved_credit_amount)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={iss.status === 'approved' ? 'success' : iss.status === 'rejected' ? 'danger' : 'warning'}>
                        {iss.status}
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

      <Modal open={Boolean(activeIssue)} onClose={() => setActiveIssue(null)} title={`Review Complaint — ${activeIssue?.issue_number}`} maxWidth="max-w-xl">
        {activeIssue && (
          <form onSubmit={handleApprove} className="space-y-4">
            <p className="text-xs text-[#475569] bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">{activeIssue.description}</p>
            {activeIssue.evidence_urls.length > 0 && (
              <div className="flex gap-2">
                {activeIssue.evidence_urls.map((u, i) => (
                  <img key={i} src={u} alt="Evidence" className="w-20 h-20 object-cover rounded-lg border border-[#E2E8F0]" />
                ))}
              </div>
            )}
            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr><th className="px-3 py-2">Product</th><th className="px-3 py-2 text-right">Claimed</th><th className="px-3 py-2 text-right">Approve Qty</th><th className="px-3 py-2 text-right">Rate</th></tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {activeIssue.items.map((it) => (
                    <tr key={it.id}>
                      <td className="px-3 py-2 font-medium">{it.product_name}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatQty(it.claimed_qty)}</td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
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
              <Button type="submit"><Check className="w-3.5 h-3.5" /> Approve & Issue Credit Note</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

