import React, { useEffect, useMemo } from 'react';
import { Check, CheckCircle2, Copy, MapPin, X } from 'lucide-react';
import { Badge, Button, Input, Label } from '@/components/ui/primitives';
import { CustomerSite, Order, SupplierCustomer } from '@/types/database';
import { formatDateIN, formatINR, formatQty } from '@/utils/formatters';
import { cn } from '@/utils/cn';
import { OrderStatusBadge } from './OrderStatusBadge';

export type ItemDecisionState = Record<string, { status: 'approved' | 'rejected'; reason: string }>;

interface OrderDetailsDrawerProps {
  order: Order | null;
  customer?: SupplierCustomer;
  site?: CustomerSite;
  canApprove: boolean;
  itemDecisions: ItemDecisionState;
  overallReason: string;
  onChangeItemDecision: (itemId: string, next: { status: 'approved' | 'rejected'; reason: string }) => void;
  onSetAllDecisions: (status: 'approved' | 'rejected') => void;
  onChangeOverallReason: (reason: string) => void;
  onCopyId: (orderNumber: string) => void;
  onSaveDecision: () => void;
  onClose: () => void;
}

const SOURCE_LABELS: Record<Order['source'], string> = {
  customer_portal: 'Buyer Portal',
  supplier_admin: 'Placed by Supplier',
  sales_employee: 'Sales Team',
  purchase_manager: 'Purchase Manager',
};

export function OrderDetailsDrawer({
  order,
  customer,
  site,
  canApprove,
  itemDecisions,
  overallReason,
  onChangeItemDecision,
  onSetAllDecisions,
  onChangeOverallReason,
  onCopyId,
  onSaveDecision,
  onClose,
}: OrderDetailsDrawerProps) {
  useEffect(() => {
    if (!order) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [order, onClose]);

  const reviewPreview = useMemo(() => {
    if (!order) return { approvedCount: 0, rejectedCount: 0, approvedTotal: 0, rejectedTotal: 0 };
    let approvedCount = 0;
    let rejectedCount = 0;
    let approvedTotal = 0;
    let rejectedTotal = 0;
    for (const it of order.items) {
      const st = itemDecisions[it.id]?.status ?? 'approved';
      if (st === 'rejected') {
        rejectedCount += 1;
        rejectedTotal += it.line_total;
      } else {
        approvedCount += 1;
        approvedTotal += it.line_total;
      }
    }
    return { approvedCount, rejectedCount, approvedTotal, rejectedTotal };
  }, [order, itemDecisions]);

  if (!order) return null;

  const isPending = order.status === 'pending';
  const showReviewControls = isPending && canApprove;

  const timelineSteps = [
    { key: 'placed', label: 'Placed', done: true },
    {
      key: 'review',
      label: order.status === 'rejected' ? 'Rejected' : order.status === 'cancelled' ? 'Cancelled' : 'Accepted',
      done: ['accepted', 'processing', 'partially_delivered', 'delivered', 'closed'].includes(order.status),
      active: order.status === 'pending',
      danger: order.status === 'rejected' || order.status === 'cancelled',
    },
    {
      key: 'delivery',
      label: order.status === 'partially_delivered' ? 'Partial Delivery' : 'Delivered',
      done: ['delivered', 'closed'].includes(order.status),
      active: ['accepted', 'processing', 'partially_delivered'].includes(order.status),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Order details ${order.order_number}`}>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#101828]/40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel (full-screen on mobile, right drawer on desktop) */}
      <div className="relative w-full md:max-w-2xl h-full bg-white shadow-[0_12px_40px_rgba(16,24,40,0.18)] flex flex-col z-10">
        {/* Sticky Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E4E7EC] flex items-center justify-between gap-3 shrink-0 bg-white pt-safe">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-base sm:text-lg font-semibold text-[#101828] truncate">
                {order.order_number}
              </h2>
              <button
                type="button"
                onClick={() => onCopyId(order.order_number)}
                className="p-1 rounded-md text-[#667085] hover:bg-[#F2F4F7] hover:text-[#101828]"
                aria-label="Copy order ID"
                title="Copy order ID"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-xs text-[#667085] mt-0.5">
              Ordered on {formatDateIN(order.order_date)} · {SOURCE_LABELS[order.source] ?? order.source}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#475467] hover:bg-[#F2F4F7] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
          {/* Lifecycle Timeline */}
          <div className="flex items-center justify-between gap-2 px-1">
            {timelineSteps.map((step, idx) => (
              <React.Fragment key={step.key}>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={cn(
                      'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold border',
                      step.danger
                        ? 'bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]'
                        : step.done
                          ? 'bg-[#167A45] text-white border-[#167A45]'
                          : step.active
                            ? 'bg-[#FFFAEB] text-[#B54708] border-[#FEDF89]'
                            : 'bg-[#F2F4F7] text-[#667085] border-[#E4E7EC]'
                    )}
                  >
                    {step.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                  </span>
                  <span
                    className={cn(
                      'text-xs font-medium',
                      step.danger
                        ? 'text-[#B42318]'
                        : step.done || step.active
                          ? 'text-[#101828]'
                          : 'text-[#667085]'
                    )}
                  >
                    {step.label}
                  </span>
                </div>
                {idx < timelineSteps.length - 1 && (
                  <div className={cn('h-0.5 flex-1 rounded-full', step.done ? 'bg-[#167A45]' : 'bg-[#E4E7EC]')} />
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E4E7EC] bg-[#F7F9FB] p-3.5 text-xs">
            <div>
              <p className="text-[11px] font-medium text-[#667085]">Customer</p>
              <p className="mt-0.5 font-semibold text-[#101828]">{customer?.business_name ?? '—'}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-[#667085]">Delivery Date</p>
              <p className="mt-0.5 font-semibold text-[#101828]">{formatDateIN(order.delivery_date)}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-[11px] font-medium text-[#667085]">Delivery Site</p>
              <p className="mt-0.5 font-semibold text-[#101828] inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#167A45] shrink-0" />
                {site?.site_name ?? '—'}
              </p>
              {site?.address && <p className="text-[11px] text-[#667085] mt-0.5">{site.address}</p>}
            </div>
          </div>

          {/* Remarks / Rejection Reason */}
          {order.remarks && (
            <div className="rounded-xl border border-[#FEDF89] bg-[#FFFAEB] px-3.5 py-2.5 text-xs text-[#93370D]">
              <strong className="font-semibold">Customer Remarks:</strong> {order.remarks}
            </div>
          )}

          {order.rejection_reason && (
            <div className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2.5 text-xs text-[#B42318]">
              <strong className="font-semibold">Decision Note:</strong> {order.rejection_reason}
            </div>
          )}

          {/* Ordered Items Section */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#101828]">
                Ordered Items ({order.items.length})
              </h3>
              {showReviewControls && (
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => onSetAllDecisions('approved')}>
                    <Check className="w-3.5 h-3.5 text-[#067647]" /> Approve All
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => onSetAllDecisions('rejected')}>
                    <X className="w-3.5 h-3.5 text-[#B42318]" /> Reject All
                  </Button>
                </div>
              )}
            </div>

            {/* Responsive Structured List (zero horizontal overflow on mobile!) */}
            <div className="divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white overflow-hidden">
              {order.items.map((it) => {
                const decision = itemDecisions[it.id] ?? { status: 'approved', reason: '' };
                const isRejected = decision.status === 'rejected';
                return (
                  <div
                    key={it.id}
                    className={cn('p-3.5 space-y-2.5 transition-colors', isRejected && showReviewControls && 'bg-[#FEF3F2]/50')}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p
                          className={cn(
                            'text-sm font-semibold text-[#101828]',
                            isRejected && showReviewControls && 'line-through text-[#667085]'
                          )}
                        >
                          {it.product_name_snapshot}
                        </p>
                        <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                          {formatQty(it.ordered_qty)} {it.unit_code} × {formatINR(it.unit_rate)} · GST {it.gst_rate_pct}%
                          {it.rate_source !== 'default' && (
                            <span className="ml-1.5 inline-flex items-center rounded-full bg-[#ECFDF3] text-[#067647] border border-[#ABEFC6] px-1.5 py-0.2 text-[10px] font-medium capitalize">
                              {it.rate_source} rate
                            </span>
                          )}
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-[#101828] tabular-nums shrink-0">
                        {formatINR(it.line_total)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {showReviewControls ? (
                        <div className="inline-flex rounded-lg border border-[#E4E7EC] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => onChangeItemDecision(it.id, { status: 'approved', reason: '' })}
                            className={cn(
                              'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold transition-colors',
                              !isRejected ? 'bg-[#167A45] text-white' : 'bg-white text-[#475467] hover:bg-[#ECFDF3]'
                            )}
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeItemDecision(it.id, { status: 'rejected', reason: decision.reason })}
                            className={cn(
                              'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold transition-colors',
                              isRejected ? 'bg-[#B42318] text-white' : 'bg-white text-[#475467] hover:bg-[#FEF3F2]'
                            )}
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <Badge variant={it.approval_status === 'rejected' ? 'danger' : 'success'}>
                          {it.approval_status ?? 'approved'}
                        </Badge>
                      )}
                      {it.delivered_qty > 0 && (
                        <span className="text-[11px] font-medium text-[#067647] tabular-nums">
                          Delivered: {formatQty(it.delivered_qty)} {it.unit_code}
                        </span>
                      )}
                    </div>

                    {showReviewControls && isRejected && (
                      <Input
                        value={decision.reason}
                        onChange={(e) => onChangeItemDecision(it.id, { status: 'rejected', reason: e.target.value })}
                        placeholder={`Reason for rejecting ${it.product_name_snapshot} (e.g. out of stock)`}
                        className="h-9 text-xs bg-white"
                      />
                    )}
                    {!showReviewControls && it.rejection_reason && (
                      <p className="text-[11px] text-[#B42318]">Reason: {it.rejection_reason}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Financial Breakdown */}
          <div className="rounded-xl border border-[#E4E7EC] bg-[#F7F9FB] p-4 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#475467]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium">{formatINR(order.subtotal_amount)}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-[#475467]">
                <span>Discount ({order.discount_pct}%)</span>
                <span className="tabular-nums font-medium text-[#067647]">-{formatINR(order.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#475467]">
              <span>Applicable GST</span>
              <span className="tabular-nums font-medium">{formatINR(order.tax_amount)}</span>
            </div>
            <div className="flex justify-between pt-2.5 mt-1 border-t border-[#E4E7EC] text-sm font-semibold text-[#101828]">
              <span>Order Total</span>
              <span className="tabular-nums text-[#167A45] text-base">{formatINR(order.total_amount)}</span>
            </div>
          </div>

          {showReviewControls && (
            <div>
              <Label className="mb-1.5 block">Overall Remark (optional)</Label>
              <Input
                value={overallReason}
                onChange={(e) => onChangeOverallReason(e.target.value)}
                placeholder="Optional note for customer..."
              />
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-[#E4E7EC] bg-white flex flex-wrap items-center justify-between gap-3 shrink-0 pb-safe">
          <div className="flex items-center gap-4 text-xs">
            {showReviewControls ? (
              <>
                <div>
                  <span className="text-[#667085] block text-[11px]">Approved ({reviewPreview.approvedCount})</span>
                  <span className="font-semibold text-[#067647] tabular-nums">{formatINR(reviewPreview.approvedTotal)}</span>
                </div>
                {reviewPreview.rejectedCount > 0 && (
                  <div>
                    <span className="text-[#667085] block text-[11px]">Rejected ({reviewPreview.rejectedCount})</span>
                    <span className="font-semibold text-[#B42318] tabular-nums">-{formatINR(reviewPreview.rejectedTotal)}</span>
                  </div>
                )}
              </>
            ) : (
              <div>
                <span className="text-[#667085] block text-[11px]">Order Total</span>
                <span className="font-semibold text-[#101828] tabular-nums text-sm">{formatINR(order.total_amount)}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            {showReviewControls && (
              <Button
                type="button"
                variant={reviewPreview.approvedCount === 0 ? 'danger' : 'primary'}
                onClick={onSaveDecision}
              >
                {reviewPreview.approvedCount === 0
                  ? 'Reject Entire Order'
                  : reviewPreview.rejectedCount > 0
                    ? `Approve ${reviewPreview.approvedCount} Item(s)`
                    : 'Approve Full Order'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
