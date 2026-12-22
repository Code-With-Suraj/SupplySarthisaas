import { useMemo, useState } from 'react';
import { useAppStore } from '@/services/engine';
import { recommendSupplySarthiPlan, type PlanRecommendationResult } from '../utils/demoCalculations';

export function usePlanRecommendation() {
  const plans = useAppStore((s) => s.plans);
  const [customersInput, setCustomersInput] = useState('40');
  const [ordersInput, setOrdersInput] = useState('450');
  const [staffInput, setStaffInput] = useState('2');
  const [requiresSiteWisePricing, setRequiresSiteWisePricing] = useState(true);
  const [requiresInventoryControl, setRequiresInventoryControl] = useState(false);
  const [requiresProcurement, setRequiresProcurement] = useState(false);
  const [requiresTallyExport, setRequiresTallyExport] = useState(false);
  const [requiresAdvancedAnalytics, setRequiresAdvancedAnalytics] = useState(false);

  const paidPlans = useMemo(
    () => plans.filter((p) => p.code !== 'trial' && p.is_active),
    [plans]
  );

  const customers = customersInput.trim() === '' ? NaN : Number(customersInput);
  const monthlyOrders = ordersInput.trim() === '' ? NaN : Number(ordersInput);
  const staffSeats = staffInput.trim() === '' ? NaN : Number(staffInput);

  const recommendation: PlanRecommendationResult = useMemo(
    () =>
      recommendSupplySarthiPlan(paidPlans, {
        customers,
        monthlyOrders,
        staffSeats,
        requiresSiteWisePricing,
        requiresInventoryControl,
        requiresProcurement,
        requiresTallyExport,
        requiresAdvancedAnalytics,
      }),
    [
      paidPlans,
      customers,
      monthlyOrders,
      staffSeats,
      requiresSiteWisePricing,
      requiresInventoryControl,
      requiresProcurement,
      requiresTallyExport,
      requiresAdvancedAnalytics,
    ]
  );

  return {
    customersInput,
    setCustomersInput,
    ordersInput,
    setOrdersInput,
    staffInput,
    setStaffInput,
    requiresSiteWisePricing,
    setRequiresSiteWisePricing,
    requiresInventoryControl,
    setRequiresInventoryControl,
    requiresProcurement,
    setRequiresProcurement,
    requiresTallyExport,
    setRequiresTallyExport,
    requiresAdvancedAnalytics,
    setRequiresAdvancedAnalytics,
    recommendation,
    paidPlans,
  };
}

