import { round2 } from '@/utils/formatters';

export interface ROICalculatorInput {
  dailyCustomers: number;
  workingDaysPerMonth: number;
  dailyManualMinutes: number;
  dailyMinutesSaved: number;
  monthlyBillingHours: number;
  monthlyBillingHoursSaved: number;
  hourlyStaffCost: number;
  monthlyAvoidableBillingLosses: number;
  billingLossReductionPct: number;
  monthlyPlanPrice: number;
  yearlyPlanPrice: number;
  billingCycle: 'monthly' | 'yearly';
}

export interface ROICalculatorResult {
  isValid: boolean;
  validationErrors: string[];
  monthlyAdminHoursSaved: number;
  totalHoursSaved: number;
  estimatedTimeValue: number;
  estimatedBillingLossReduction: number;
  estimatedMonthlyBenefit: number;
  monthlySubscriptionCost: number;
  estimatedNetMonthlyBenefit: number;
  estimatedAnnualNetBenefit: number;
  estimatedRoiPct: number;
  breakEvenHours: number | null;
  outcome: 'positive' | 'breakeven' | 'negative' | 'invalid';
}

/**
 * Pure, honest ROI calculator for SupplySarthi.
 * - Never forces a positive outcome.
 * - Prevents double-counting or saving more time than entered manual time.
 * - Handles zero, boundary, and negative ROI results transparently.
 */
export function calculateSupplySarthiROI(input: ROICalculatorInput): ROICalculatorResult {
  const errors: string[] = [];

  const checkNonNeg = (val: number, label: string) => {
    if (!Number.isFinite(val) || val < 0) {
      errors.push(`${label} must be 0 or greater.`);
    }
  };

  checkNonNeg(input.dailyCustomers, 'Daily customers');
  checkNonNeg(input.workingDaysPerMonth, 'Working days per month');
  checkNonNeg(input.dailyManualMinutes, 'Daily manual admin time');
  checkNonNeg(input.dailyMinutesSaved, 'Estimated daily minutes saved');
  checkNonNeg(input.monthlyBillingHours, 'Monthly billing & reconciliation hours');
  checkNonNeg(input.monthlyBillingHoursSaved, 'Estimated monthly billing hours saved');
  checkNonNeg(input.hourlyStaffCost, 'Estimated staff cost per hour');
  checkNonNeg(input.monthlyAvoidableBillingLosses, 'Monthly avoidable billing losses');
  checkNonNeg(input.billingLossReductionPct, 'Expected billing loss reduction %');
  checkNonNeg(input.monthlyPlanPrice, 'Monthly plan price');
  checkNonNeg(input.yearlyPlanPrice, 'Yearly plan price');

  if (Number.isFinite(input.workingDaysPerMonth) && input.workingDaysPerMonth > 31) {
    errors.push('Working days per month cannot exceed 31.');
  }
  if (
    Number.isFinite(input.dailyMinutesSaved) &&
    Number.isFinite(input.dailyManualMinutes) &&
    input.dailyMinutesSaved > input.dailyManualMinutes
  ) {
    errors.push('Estimated daily minutes saved cannot exceed daily manual admin time.');
  }
  if (
    Number.isFinite(input.monthlyBillingHoursSaved) &&
    Number.isFinite(input.monthlyBillingHours) &&
    input.monthlyBillingHoursSaved > input.monthlyBillingHours
  ) {
    errors.push('Estimated monthly billing hours saved cannot exceed monthly billing hours.');
  }
  if (Number.isFinite(input.billingLossReductionPct) && input.billingLossReductionPct > 100) {
    errors.push('Expected billing loss reduction % cannot exceed 100%.');
  }

  if (errors.length > 0) {
    return {
      isValid: false,
      validationErrors: errors,
      monthlyAdminHoursSaved: 0,
      totalHoursSaved: 0,
      estimatedTimeValue: 0,
      estimatedBillingLossReduction: 0,
      estimatedMonthlyBenefit: 0,
      monthlySubscriptionCost: 0,
      estimatedNetMonthlyBenefit: 0,
      estimatedAnnualNetBenefit: 0,
      estimatedRoiPct: 0,
      breakEvenHours: null,
      outcome: 'invalid',
    };
  }

  const monthlyAdminHoursSaved = round2((input.dailyMinutesSaved * input.workingDaysPerMonth) / 60);
  const totalHoursSaved = round2(monthlyAdminHoursSaved + input.monthlyBillingHoursSaved);
  const estimatedTimeValue = round2(totalHoursSaved * input.hourlyStaffCost);
  const estimatedBillingLossReduction = round2(
    (input.monthlyAvoidableBillingLosses * input.billingLossReductionPct) / 100
  );
  const estimatedMonthlyBenefit = round2(estimatedTimeValue + estimatedBillingLossReduction);

  const monthlySubscriptionCost = round2(
    input.billingCycle === 'yearly' ? input.yearlyPlanPrice / 12 : input.monthlyPlanPrice
  );
  const estimatedNetMonthlyBenefit = round2(estimatedMonthlyBenefit - monthlySubscriptionCost);
  const estimatedAnnualNetBenefit = round2(estimatedNetMonthlyBenefit * 12);
  const estimatedRoiPct =
    monthlySubscriptionCost > 0
      ? round2((estimatedNetMonthlyBenefit / monthlySubscriptionCost) * 100)
      : 0;
  const breakEvenHours =
    input.hourlyStaffCost > 0 ? round2(monthlySubscriptionCost / input.hourlyStaffCost) : null;

  const outcome: ROICalculatorResult['outcome'] =
    estimatedNetMonthlyBenefit > 0
      ? 'positive'
      : estimatedNetMonthlyBenefit < 0
        ? 'negative'
        : 'breakeven';

  return {
    isValid: true,
    validationErrors: [],
    monthlyAdminHoursSaved,
    totalHoursSaved,
    estimatedTimeValue,
    estimatedBillingLossReduction,
    estimatedMonthlyBenefit,
    monthlySubscriptionCost,
    estimatedNetMonthlyBenefit,
    estimatedAnnualNetBenefit,
    estimatedRoiPct,
    breakEvenHours,
    outcome,
  };
}

