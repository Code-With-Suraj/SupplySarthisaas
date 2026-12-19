import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';

export function PlanUpgradeGate({
  featureName,
  description,
  requiredPlans = 'Growth & Business',
  currentPlanCode,
}: {
  featureName: string;
  description: string;
  requiredPlans?: string;
  currentPlanCode?: string;
}) {
  const navigate = useNavigate();
  return (
    <div className="max-w-xl mx-auto py-12">
      <Card className="p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6 text-[#D97706]" />
        </div>
        <div className="space-y-1.5">
          <Badge variant="warning">{requiredPlans} Feature</Badge>
          <h1 className="text-xl font-bold text-[#0F172A]">{featureName}</h1>
          <p className="text-sm text-[#64748B]">{description}</p>
          {currentPlanCode && (
            <p className="text-xs text-[#94A3B8]">
              Your current plan: <strong className="uppercase text-[#475569]">{currentPlanCode}</strong>
            </p>
          )}
        </div>
        <div className="pt-2 flex flex-wrap justify-center gap-2">
          <Button onClick={() => navigate('/app/subscription')}>Upgrade Plan</Button>
          <Button variant="outline" onClick={() => navigate('/app')}>
            Back to Dashboard
          </Button>
        </div>
      </Card>
    </div>
  );
}

