import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowUpRight, Lock } from 'lucide-react';
import { Badge, Button, Modal } from '@/components/ui/primitives';
import { formatINR } from '@/utils/formatters';
import type { MetricLimitSummary } from '@/utils/planLimits';

export function PlanLimitBanner({
  summary,
  currentPlanName,
}: {
  summary: MetricLimitSummary;
  currentPlanName: string;
}) {
  const navigate = useNavigate();

  if (summary.status === 'ok') return null;

  const isReached = summary.status === 'reached';
  const rec = summary.recommendedPlan;

  return (
    <div
      className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
        isReached
          ? 'bg-red-50 border-red-200 text-red-900'
          : 'bg-amber-50 border-amber-200 text-amber-900'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        {isReached ? (
          <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
        )}
        <div className="min-w-0">
          <p className="font-semibold">
            {isReached
              ? `${summary.label} limit reached (${summary.used} / ${summary.limit})`
              : `Approaching ${summary.label} limit (${summary.used} / ${summary.limit} used · ${summary.pct}%)`}
          </p>
          <p className={isReached ? 'text-red-800/90 mt-0.5' : 'text-amber-800/90 mt-0.5'}>
            Your <strong>{currentPlanName}</strong> plan allows up to <strong>{summary.limit}</strong>{' '}
            {summary.label.toLowerCase()}.{' '}
            {rec && summary.recommendedLimit ? (
              <>
                Upgrade to <strong>{rec.name}</strong> for up to{' '}
                <strong>{summary.recommendedLimit.toLocaleString('en-IN')}</strong> {summary.label.toLowerCase()}.
              </>
            ) : (
              <>Contact support for a custom Enterprise limit.</>
            )}
          </p>
        </div>
      </div>
      <Button
        size="sm"
        onClick={() => navigate(rec ? '/app/subscription' : '/support')}
        className={isReached ? 'bg-[#DC2626] hover:bg-red-700 text-white shrink-0' : 'shrink-0'}
        variant={isReached ? 'primary' : 'outline'}
      >
        {rec ? `Upgrade to ${rec.name}` : 'Contact Support'}
        <ArrowUpRight className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

export function PlanLimitModal({
  open,
  onClose,
  summary,
  currentPlanName,
  actionLabel,
}: {
  open: boolean;
  onClose: () => void;
  summary: MetricLimitSummary;
  currentPlanName: string;
  actionLabel: string;
}) {
  const navigate = useNavigate();
  const rec = summary.recommendedPlan;

  return (
    <Modal open={open} onClose={onClose} title={`${summary.label} Limit Reached`}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900">
          <Lock className="w-5 h-5 shrink-0 text-[#DC2626] mt-0.5" />
          <div>
            <p className="font-semibold">
              You&apos;ve reached your {currentPlanName} plan limit for {summary.label.toLowerCase()}.
            </p>
            <p className="mt-1 text-red-800/90">
              Upgrade your plan to continue trying to <strong>{actionLabel}</strong> without interruption.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#475569]">Current Usage ({currentPlanName})</span>
            <span className="font-bold tabular-nums text-[#0F172A]">
              {summary.used.toLocaleString('en-IN')} / {summary.limit.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
            <div className="h-full rounded-full bg-[#DC2626]" style={{ width: '100%' }} />
          </div>
        </div>

        {rec && summary.recommendedLimit ? (
          <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="success">Recommended Upgrade</Badge>
              <span className="font-bold text-[#047857] tabular-nums">
                {formatINR(rec.monthly_price)}/mo
              </span>
            </div>
            <p className="text-sm font-bold text-[#0F172A]">{rec.name} Plan</p>
            <p className="text-[#065F46]">
              Increases your {summary.label.toLowerCase()} limit from{' '}
              <strong>{summary.limit.toLocaleString('en-IN')}</strong> to{' '}
              <strong>{summary.recommendedLimit.toLocaleString('en-IN')}</strong>.
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#475569]">
            You are already on our highest plan. Contact support to unlock a custom Enterprise limit.
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              onClose();
              navigate(rec ? '/app/subscription' : '/support');
            }}
            className="bg-[#047857] hover:bg-[#065F46]"
          >
            {rec ? `Upgrade to ${rec.name}` : 'Contact Support'}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
