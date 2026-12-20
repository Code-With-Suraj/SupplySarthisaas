import { Subscription } from '@/types/database';

export type SubscriptionAccessState =
  | 'active'
  | 'expiring_soon'
  | 'expired'
  | 'suspended';

export interface SubscriptionEvaluation {
  state: SubscriptionAccessState;
  isBlocked: boolean;
  isExpiringSoon: boolean;
  daysRemaining: number | null;
  expiryDate: string | null;
  reason: 'suspended' | 'cancelled' | 'expired' | 'past_due' | null;
  headline: string;
  description: string;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function toUtcDayStart(dateLike: string | Date): number {
  const d = typeof dateLike === 'string' ? new Date(dateLike) : dateLike;
  if (Number.isNaN(d.getTime())) return Number.NaN;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Evaluates a tenant subscription for:
 * - Supplier portal lock screen (`expired` / `suspended` / `cancelled`)
 * - Customer portal maintenance screen ("Some Technical Work in progress")
 * - Modern "Expiring Soon" warning banner (within 7 days of trial/period end)
 */
export function evaluateSubscription(
  sub?: Subscription | null,
  warningWindowDays = 7,
  now: Date = new Date()
): SubscriptionEvaluation {
  if (!sub) {
    return {
      state: 'active',
      isBlocked: false,
      isExpiringSoon: false,
      daysRemaining: null,
      expiryDate: null,
      reason: null,
      headline: 'Active',
      description: '',
    };
  }

  if (sub.status === 'suspended') {
    return {
      state: 'suspended',
      isBlocked: true,
      isExpiringSoon: false,
      daysRemaining: 0,
      expiryDate: sub.current_period_end || sub.trial_ends_at || null,
      reason: 'suspended',
      headline: 'Account Suspended',
      description:
        'Your supplier portal access has been temporarily suspended. Please renew or activate a subscription plan to restore operations immediately.',
    };
  }

  if (sub.status === 'cancelled') {
    return {
      state: 'expired',
      isBlocked: true,
      isExpiringSoon: false,
      daysRemaining: 0,
      expiryDate: sub.current_period_end || sub.trial_ends_at || null,
      reason: 'cancelled',
      headline: 'Subscription Cancelled',
      description:
        'Your subscription has been cancelled and portal operations are paused. Subscribe to a plan anytime to continue managing orders, deliveries, and billing.',
    };
  }

  const expiryDate =
    sub.status === 'trial'
      ? sub.trial_ends_at || sub.current_period_end || null
      : sub.current_period_end || sub.trial_ends_at || null;

  let daysRemaining: number | null = null;
  if (expiryDate) {
    const endMs = toUtcDayStart(expiryDate);
    const todayMs = toUtcDayStart(now);
    if (!Number.isNaN(endMs) && !Number.isNaN(todayMs)) {
      daysRemaining = Math.ceil((endMs - todayMs) / MS_PER_DAY);
    }
  }

  if (sub.status === 'expired' || (daysRemaining !== null && daysRemaining < 0)) {
    return {
      state: 'expired',
      isBlocked: true,
      isExpiringSoon: false,
      daysRemaining: daysRemaining !== null ? Math.max(0, daysRemaining) : 0,
      expiryDate,
      reason: 'expired',
      headline: sub.plan_code === 'trial' ? 'Free Trial Expired' : 'Subscription Expired',
      description:
        'Your subscription period has ended and portal operations are paused. Your data is safe—please subscribe or renew your plan to resume immediately.',
    };
  }

  if (
    sub.status === 'past_due' ||
    (daysRemaining !== null && daysRemaining <= warningWindowDays)
  ) {
    const label =
      sub.status === 'trial' || sub.plan_code === 'trial' ? 'free trial' : 'subscription';
    const dayText =
      daysRemaining === null
        ? 'soon'
        : daysRemaining === 0
        ? 'today'
        : daysRemaining === 1
        ? 'tomorrow'
        : `in ${daysRemaining} days`;

    return {
      state: 'expiring_soon',
      isBlocked: false,
      isExpiringSoon: true,
      daysRemaining,
      expiryDate,
      reason: sub.status === 'past_due' ? 'past_due' : null,
      headline:
        daysRemaining !== null && daysRemaining <= 0
          ? `Your ${label} expires today`
          : `Your ${label} expires ${dayText}`,
      description:
        'Renew or upgrade now to avoid any interruption to orders, deliveries, GST billing, and customer portal access.',
    };
  }

  return {
    state: 'active',
    isBlocked: false,
    isExpiringSoon: false,
    daysRemaining,
    expiryDate,
    reason: null,
    headline: 'Active',
    description: '',
  };
}

