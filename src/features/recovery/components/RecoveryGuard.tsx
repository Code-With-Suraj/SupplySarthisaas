import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { PlanUpgradeGate } from '@/components/ui/PlanUpgradeGate';
import { useRecoveryData } from '@/features/recovery/useRecoveryData';
import { RecoveryPermission } from '@/types/recovery';

export function RecoveryGuard({
  requiredFeature = 'smartPaymentRecovery',
  requiredPermission,
  children,
}: {
  requiredFeature?: 'smartPaymentRecovery' | 'automatedPaymentReminders' | 'recoveryReportExports';
  requiredPermission?: RecoveryPermission;
  children: React.ReactNode;
}) {
  const { access, plan, subscription, hasPermission } = useRecoveryData();
  const evaluation = access[requiredFeature];

  if (!evaluation.allowed) {
    const labelMap = {
      smartPaymentRecovery: 'Smart Payment Recovery',
      automatedPaymentReminders: 'Automated Payment Reminders',
      recoveryReportExports: 'Recovery Report Exports',
    };
    return (
      <PlanUpgradeGate
        featureName={labelMap[requiredFeature]}
        description={evaluation.reason}
        requiredPlans="Growth & Business"
        currentPlanCode={subscription?.plan_code ?? plan?.code}
      />
    );
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <Card className="p-8 text-center max-w-lg mx-auto my-8">
        <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto mb-2" />
        <h2 className="text-base font-bold text-[#0F172A]">Permission Required</h2>
        <p className="text-xs text-[#64748B] mt-1">
          Your staff role does not have the <strong>{requiredPermission.replace(/_/g, ' ')}</strong> permission.
          Ask your Supplier Owner to grant access in Staff Management.
        </p>
      </Card>
    );
  }

  return <>{children}</>;
}
