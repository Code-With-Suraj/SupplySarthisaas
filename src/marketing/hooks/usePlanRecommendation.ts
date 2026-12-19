import { useMemo, useState } from 'react';
import { INITIAL_PLANS } from '@/services/seedData';
import { recommendSupplySarthiPlan, type PlanRecommendationResult } from '../utils/demoCalculations';

export function usePlanRecommendation() {
  const [customersInput, setCustomersInput] = useState('40');
  const [ordersInput, setOrdersInput] = useState('450');
  const [staffInput, setStaffInput] = useState('2');
  const [requiresSiteWisePricing, setRequiresSiteWisePricing] = useState(true);
  const [requiresInventoryControl, setRequiresInventoryControl] = useState(false);

  const paidPlans = useMemo(
    () => INITIAL_PLANS.filter((p) => p.code !== 'trial' && p.is_active),
    []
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
      }),
    [paidPlans, customers, monthlyOrders, staffSeats, requiresSiteWisePricing, requiresInventoryControl]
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
    recommendation,
    paidPlans,
  };
}

