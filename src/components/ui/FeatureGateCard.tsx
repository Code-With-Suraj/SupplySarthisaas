import { Lock, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, Button } from '@/components/ui/primitives';
import { FEATURE_UPGRADE_INFO } from '@/utils/planFeatures';
import type { PlanFeatureKey } from '@/types/database';

export function FeatureGateCard({
  featureKey,
  title,
  benefit,
  availablePlans,
}: {
  featureKey: PlanFeatureKey;
  title?: string;
  benefit?: string;
  availablePlans?: string;
}) {
  const meta = FEATURE_UPGRADE_INFO[featureKey];
  const displayTitle = title ?? meta?.title ?? 'Premium Feature';
  const displayBenefit =
    benefit ?? meta?.benefit ?? 'Upgrade your plan to unlock this business module.';
  const displayPlans = availablePlans ?? meta?.availablePlans ?? 'Growth and Business';

  return (
    <Card className="p-8 sm:p-10 text-center max-w-2xl mx-auto border-emerald-200 bg-gradient-to-b from-white to-emerald-50/30">
      <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#15803D] mb-4">
        <Lock className="w-6 h-6" />
      </div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D]">
        {displayPlans === 'enabled' ? 'Disabled for your current plan' : `Available with ${displayPlans} plans`}
      </p>
      <h2 className="mt-2 text-xl sm:text-2xl font-bold text-[#0F172A]">{displayTitle}</h2>
      <p className="mt-3 text-sm text-[#475569] leading-relaxed max-w-lg mx-auto">{displayBenefit}</p>
      <p className="mt-2 text-xs text-[#64748B]">
        Existing historical records and statutory documents remain safely preserved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link to="/app/subscription">
          <Button size="lg">
            Upgrade Plan <ArrowUpRight className="w-4 h-4" />
          </Button>
        </Link>
        <Link to="/pricing">
          <Button variant="outline" size="lg">
            Compare Plans
          </Button>
        </Link>
      </div>
    </Card>
  );
}

