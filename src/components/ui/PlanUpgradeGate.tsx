import { useNavigate } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { Subscription } from '@/types/database';
import { evaluateSubscription } from '@/utils/subscriptionStatus';

export function PlanUpgradeGate({
  featureName,
  description,
  requiredPlans = 'Growth & Business',
  currentPlanCode,
  subscription,
}: {
  featureName: string;
  description: string;
  requiredPlans?: string;
  currentPlanCode?: string;
  subscription?: Subscription | null;
}) {
  const navigate = useNavigate();
  const subEval = evaluateSubscription(subscription, 7);
  const isBlocked = Boolean(subscription && subEval.isBlocked);

  return (
    <div className="max-w-xl mx-auto py-12">
      <Card className="p-8 text-center space-y-4">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto border ${
            isBlocked ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'
          }`}
        >
          {isBlocked ? (
            <ShieldAlert className="w-6 h-6 text-[#DC2626]" />
          ) : (
            <Lock className="w-6 h-6 text-[#D97706]" />
          )}
        </div>
        <div className="space-y-1.5">
          <Badge variant={isBlocked ? 'danger' : 'warning'}>
            {isBlocked ? subEval.headline : `${requiredPlans} Feature`}
          </Badge>
          <h1 className="text-xl font-bold text-[#0F172A]">{featureName}</h1>
          <p className="text-sm text-[#64748B]">
            {isBlocked
              ? `${subEval.description} Your saved settings and data are safely preserved and will restore automatically once reactivated.`
              : description}
          </p>
          {currentPlanCode && (
            <p className="text-xs text-[#94A3B8]">
              Your current plan:{' '}
              <strong className="uppercase text-[#475569]">{currentPlanCode}</strong>
              {subscription?.status ? ` (${subscription.status.replace('_', ' ')})` : ''}
            </p>
          )}
        </div>
        <div className="pt-2 flex flex-wrap justify-center gap-2">
          <Button onClick={() => navigate('/app/subscription')}>
            {isBlocked ? 'Renew / Reactivate Plan' : 'Upgrade Plan'}
          </Button>
          <Button variant="outline" onClick={() => navigate('/app')}>
            Back to Dashboard
          </Button>
        </div>
      </Card>
    </div>
  );
}

